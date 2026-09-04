#!/usr/bin/env python3
"""
render.py —— brief.json → 多比例视频封面 PNG（pop-out 技法）。

默认层次（下→上）：当期主题背景 → 真实排版标题 → 全亮的真实数字人抠图。
兼容 source-photo 模式：暗化原图 → 文字 → 同源整幅抠图人物原位对齐。

用法:
    python3 src/render.py examples/codex/brief.json output/
"""
import sys, json, base64, html, io, mimetypes, os, re, shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
def template_path(brief):   # 按 brief.template 选模板：popout(默认) / ui
    return ROOT / "assets" / f"template-{brief.get('template', 'popout')}.html"

RATIOS = {
    "16x9": (1920, 1080),   # B站 / YouTube
    "4x3":  (1440, 1080),   # 横版紧凑
    "3x4":  (1080, 1440),   # 抖音 / 视频号 竖封面
}
# 每比例的取景焦点（object-position）：原图是竖图，横版要往上取保住头部
FOCUS = {"16x9": "50% 30%", "4x3": "50% 30%", "3x4": "50% 50%"}
PERSON_HEIGHT = {"16x9": "108%", "4x3": "92%", "3x4": "66%"}
SCALE = 1


def browser_executable():
    """优先复用已安装的本机浏览器，避免 Playwright 版本更新后立即下载。"""
    configured = os.environ.get("PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH")
    if configured and Path(configured).is_file():
        return configured

    for command in ("chromium", "chromium-browser", "google-chrome", "google-chrome-stable"):
        resolved = shutil.which(command)
        if resolved:
            return resolved

    for candidate in (
        "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
        "/Applications/Chromium.app/Contents/MacOS/Chromium",
        "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
    ):
        if Path(candidate).is_file():
            return candidate
    return None


def data_uri(path: Path) -> str:
    mime = mimetypes.guess_type(str(path))[0] or "image/png"
    return f"data:{mime};base64," + base64.b64encode(path.read_bytes()).decode()


def cutout_data_uri(path: Path, trim_alpha: bool) -> str:
    """主题背景模式裁掉透明空白，让同一人物抠图可独立摆放。"""
    if not trim_alpha:
        return data_uri(path)
    try:
        from PIL import Image
        image = Image.open(path).convert("RGBA")
        bbox = image.getchannel("A").getbbox()
        if not bbox:
            return data_uri(path)
        image = image.crop(bbox)
        buf = io.BytesIO()
        image.save(buf, format="PNG")
        return "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode()
    except Exception as exc:
        print(f"⚠️  无法按透明边界裁人物，改用原图: {exc}")
        return data_uri(path)


def _resolve(p: str) -> Path:
    return Path(p) if Path(p).is_absolute() else (ROOT / p)


def ratio_value(value, ratio: str, default=None):
    if isinstance(value, dict):
        return value.get(ratio, value.get("default", default))
    return default if value is None else value


def css_length(value, fallback: str) -> str:
    value = str(value if value is not None else fallback).strip()
    if re.fullmatch(r"-?\d+(?:\.\d+)?(?:%|px|cqw|cqh)", value):
        return value
    print(f"⚠️  非法 CSS 长度 {value!r}，改用 {fallback}")
    return fallback


def cmenu_html(menu) -> str:
    """paper 模板 iOS 右键菜单浮层（嵌进首个高亮里，钉在选区上方）。menu = 字符串列表。"""
    if not menu:
        return ""
    items = "".join(f'<span class="ci">{html.escape(str(x))}</span>' for x in menu)
    return f'<div class="cmenu">{items}</div>'


def title_html(title: str, sel: bool = False, menu_html: str = "") -> str:
    """换行用 \\n（作者断行不被自动回流打散）；关键词高亮用 [方括号]。
    sel=True（paper 模板）时关键词包成 iOS 文本选中（黄底 + 两端手柄）；
    menu_html 注入首个高亮内部，使右键菜单紧贴选区上方。"""
    first_hi = [True]

    def wrap(kw):
        kw = html.escape(kw)
        if not sel:
            return f'<span class="hi">{kw}</span>'
        menu = menu_html if first_hi[0] else ""
        first_hi[0] = False
        return (f'<span class="hi">{menu}<span class="grip s"></span>{kw}'
                f'<span class="grip e"></span></span>')

    lines = []
    for raw in title.split("\n"):
        out, i = [], 0
        while i < len(raw):
            if raw[i] == "[":
                j = raw.find("]", i)
                if j != -1:
                    out.append(wrap(raw[i+1:j]))
                    i = j + 1
                    continue
            out.append(html.escape(raw[i]))
            i += 1
        lines.append(f'<span class="tline">{"".join(out)}</span>')
    return "".join(lines)


def component_html(comp) -> str:
    """可选开发主题钩子组件。详见 references/components.md"""
    if not comp:
        return ""
    t = comp.get("type")
    if t == "terminal":
        rows = "\n".join(html.escape(l) for l in comp.get("lines", []))
        return (f'<div class="hook terminal"><div class="bar">'
                f'<span class="dot r"></span><span class="dot y"></span><span class="dot g"></span>'
                f'&nbsp;{html.escape(comp.get("title","zsh"))}</div><div class="body">{rows}</div></div>')
    if t == "github":
        return (f'<div class="hook github"><div class="bar"><span class="dot g"></span>&nbsp;GITHUB</div>'
                f'<div class="body">{html.escape(comp.get("repo","user/repo"))}\n'
                f'{html.escape(comp.get("desc",""))}\n★ {html.escape(str(comp.get("stars","")))}</div></div>')
    return ""


def kicker_html(t):   return f'<div class="kicker">{html.escape(t)}</div>' if t else ""
def subtitle_html(t): return f'<div class="subtitle">{html.escape(t)}</div>' if t else ""


def ui_kicker_html(t):  # template-ui 顶部小标签
    return f'<div class="cmd-kicker">{html.escape(t)}</div>' if t else ""


def ui_list_html(brief):  # template-ui 结果行：results 列表，缺省用 subtitle 当一行选中
    rows = brief.get("results")
    if not rows:
        sub = brief.get("subtitle")
        rows = [{"label": sub, "icon": "✦", "sel": True}] if sub else []
    out = ""
    for r in rows:
        if isinstance(r, str):
            r = {"label": r}
        cls = "cmd-row sel" if r.get("sel") else "cmd-row"
        ic = f'<span class="ic">{html.escape(r.get("icon","›"))}</span>'
        out += f'<div class="{cls}">{ic}{html.escape(str(r.get("label","")))}</div>'
    return f'<div class="cmd-list">{out}</div>' if out else ""


def build_html(brief: dict, ratio: str):
    tpl = template_path(brief).read_text(encoding="utf-8")
    background_mode = brief.get("background_mode", "source-photo")
    if background_mode not in ("topic", "source-photo"):
        print(f"⚠️  未知 background_mode={background_mode!r}，改用 topic")
        background_mode = "topic"

    # 顶层人物：主题背景模式裁透明空白后独立摆放；旧模式保持整幅同源对齐。
    person_html = ""
    person = ratio_value(brief.get("person_image"), ratio)
    if person:
        p = _resolve(person)
        if p.exists():
            if background_mode == "topic":
                default_anchor = "center" if ratio == "3x4" else brief.get("person_side", "right")
                anchor = str(ratio_value(brief.get("person_anchor"), ratio, default_anchor))
                if anchor not in ("left", "center", "right"):
                    print(f"⚠️  未知 person_anchor={anchor!r}，改用 {default_anchor}")
                    anchor = default_anchor
                height = css_length(ratio_value(brief.get("person_scale"), ratio), PERSON_HEIGHT[ratio])
                bottom = css_length(ratio_value(brief.get("person_bottom"), ratio), "0%")
                person_html = (
                    f'<img class="person topic-person anchor-{anchor}" '
                    f'src="{cutout_data_uri(p, trim_alpha=True)}" '
                    f'style="height:{height};bottom:{bottom};--person-height:{height}">'
                )
            else:
                person_html = f'<img class="person" src="{data_uri(p)}" style="object-position:{{{{FOCUS}}}}">'
        else:
            print(f"⚠️  人物图不存在: {p}（先跑 src/cutout.py）")

    # 底层背景可按比例传路径。无则退化为渐变背景。
    photo = ratio_value(brief.get("photo"), ratio)
    src_wide = ""
    if photo and _resolve(photo).exists():
        bgphoto_html = f'<img class="bg-photo" src="{data_uri(_resolve(photo))}" style="object-position:{{{{FOCUS}}}}">'
        no_photo = ""
        if background_mode == "source-photo":
            # 旧模式横图做 3:4 时使用“上字下图带”。主题背景应按比例单独生成并全铺。
            try:
                from PIL import Image
                w0, h0 = Image.open(_resolve(photo)).size
                if w0 / h0 >= 1.2:
                    src_wide = " src-wide"
            except Exception:
                pass
    else:
        bgphoto_html = '<div class="bg-grad"></div>'
        no_photo = " no-photo"

    tmpl = brief.get("template", "popout")
    menu_html = cmenu_html(brief.get("menu")) if tmpl == "paper" else ""
    repl = {
        "{{KICKER_HTML}}":   kicker_html(brief.get("kicker", "")),
        "{{TITLE_HTML}}":    title_html(brief.get("title", "未命名标题"),
                                        sel=(tmpl == "paper"), menu_html=menu_html),
        "{{SUBTITLE_HTML}}": subtitle_html(brief.get("subtitle", "")),
        "{{COMPONENT_HTML}}": component_html(brief.get("component")),
        "{{UI_KICKER_HTML}}": ui_kicker_html(brief.get("kicker", "")),
        "{{UI_LIST_HTML}}":  ui_list_html(brief),
        "{{PERSON_HTML}}":   person_html,
        "{{BGPHOTO_HTML}}":  bgphoto_html,
        # 默认不显示署名；只有 brief 明确提供 brand_name 时才渲染。
        "{{BRAND_NAME}}":    html.escape(str(brief.get("brand_name") or "")),
    }
    side = "person-left" if brief.get("person_side") == "left" else "person-right"
    side += no_photo + src_wide
    if background_mode == "topic":
        side += " topic-bg"
    if brief.get("person_grade") == "mono":
        side += " grade-mono"
    for k, v in repl.items():
        tpl = tpl.replace(k, v)
    return tpl, side


def main():
    if len(sys.argv) < 2:
        print("用法: python3 src/render.py <brief.json> [output_dir]"); sys.exit(1)
    brief = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    out_dir = Path(sys.argv[2]) if len(sys.argv) > 2 else (ROOT / "output")
    out_dir.mkdir(parents=True, exist_ok=True)

    name = brief.get("name", "cover")
    focus_override = brief.get("focus")   # str(统一) 或 dict(按比例)

    from playwright.sync_api import sync_playwright
    with sync_playwright() as pw:
        executable = browser_executable()
        browser = pw.chromium.launch(executable_path=executable) if executable else pw.chromium.launch()
        for r in brief.get("ratios", list(RATIOS.keys())):
            if r not in RATIOS:
                print(f"⚠️  跳过未知比例 {r}"); continue
            w, h = RATIOS[r]
            if isinstance(focus_override, str):
                focus = focus_override
            elif isinstance(focus_override, dict):
                focus = focus_override.get(r, FOCUS[r])
            else:
                focus = FOCUS[r]
            base_html, side = build_html(brief, r)
            page = browser.new_page(viewport={"width": w, "height": h}, device_scale_factor=SCALE)
            page.set_content(base_html.replace("{{BODY_CLASS}}", f"{side} ratio-{r}")
                                      .replace("{{FOCUS}}", focus),
                             wait_until="networkidle")
            page.wait_for_timeout(120)
            out = out_dir / f"{name}-{r}.png"
            page.screenshot(path=str(out))
            page.close()
            print(f"✅ {out}  ({w*SCALE}×{h*SCALE})")
        browser.close()


if __name__ == "__main__":
    main()
