export const FPS = 30;
export const WIDTH = 1920;
export const HEIGHT = 1080;
export const TOTAL_FRAMES = 3414;

export const SCENES = {
  hook: {from: 0, duration: 281},
  explain: {from: 281, duration: 264},
  plugins: {from: 545, duration: 425},
  modes: {from: 970, duration: 528},
  compare: {from: 1498, duration: 604},
  lineage: {from: 2102, duration: 574},
  caveat: {from: 2676, duration: 388},
  outro: {from: 3064, duration: 350},
} as const;

export type CaptionCue = {from: number; to: number; text: string};

export const CAPTIONS: CaptionCue[] = [
  {from: 0, to: 92, text: 'DeepSeek Harness 开源了'},
  {from: 92, to: 181, text: '我看完的感觉是'},
  {from: 181, to: 281, text: '它不像要替代 Claude Code\n更像 Agent 的组装底座'},
  {from: 281, to: 373, text: 'Harness 就是模型外面的执行系统'},
  {from: 373, to: 457, text: '模型负责思考，它负责执行'},
  {from: 457, to: 545, text: '读文件、敲命令、调用工具\n再根据结果继续往下做'},
  {from: 545, to: 627, text: '核心叫“一切皆插件”'},
  {from: 627, to: 772, text: '模型、工具、会话、沙箱\n甚至执行循环，都能替换重组'},
  {from: 772, to: 914, text: 'Cordis 负责管理插件状态'},
  {from: 914, to: 970, text: '装得上，也卸得干净'},
  {from: 970, to: 1076, text: '它一共提供四种模式'},
  {from: 1076, to: 1220, text: '最值得看的是 PTC 和创造模式'},
  {from: 1220, to: 1361, text: 'PTC：先写代码\n再用代码组织多次工具调用'},
  {from: 1361, to: 1498, text: '创造模式：运行过程中\n还能组合新的插件'},
  {from: 1498, to: 1588, text: '这就是它和 Codex、Claude Code\n最主要的区别'},
  {from: 1588, to: 1742, text: '它们同样支持 Skills、MCP\nHooks 和子 Agent'},
  {from: 1742, to: 1869, text: '但首先是成熟的 Coding Agent'},
  {from: 1869, to: 2007, text: 'DeepSeek Harness\n把内部部件也开放出来'},
  {from: 2007, to: 2102, text: '自由度更高，使用门槛也更高'},
  {from: 2102, to: 2289, text: '设计思路更接近 Pi Agent\n仓库也接入了 pi-ai'},
  {from: 2289, to: 2408, text: '但 pi-ai 只是模型适配层\n不能说明它是 Pi 的换皮'},
  {from: 2408, to: 2569, text: '和 Kimi 的相似\n更多是在产品功能上'},
  {from: 2569, to: 2676, text: 'Kimi 更偏开箱即用\nHarness 更偏自己造 Agent'},
  {from: 2676, to: 2857, text: '它还是 v0.1 开发者预览\n后续可能出现不兼容更新'},
  {from: 2857, to: 3064, text: '普通用户不用急着换\n想研究或自建 Agent，可以关注'},
  {from: 3064, to: 3198, text: 'DeepSeek 公开的\n是它组装 Agent 的方法'},
  {from: 3198, to: 3317, text: '想体验，评论区留个“梁子”'},
  {from: 3317, to: 3414, text: '我是野菜人\n下期视频见，拜了个拜'},
];
