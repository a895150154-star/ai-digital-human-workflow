export type CaptionCue = {from: number; to: number; text: string; hideIfTitle?: boolean};

export const CAPTIONS: CaptionCue[][] = [
  [
    {from: 8, to: 160, text: '一张 RTX 5090，真能在本地接近 Opus 4.6 吗？', hideIfTitle: true},
  ],
  [
    {from: 6, to: 90, text: '还真有可能。至少在部分任务上是这样。', hideIfTitle: true},
  ],
  [
    {from: 8, to: 88, text: '阿里开源了 Qwen3.8-27B，只有 270 亿参数。'},
    {from: 90, to: 280, text: '文字、图片、视频，也支持深度思考。'},
  ],
  [
    {from: 8, to: 140, text: '原生 26 万 Token，最高可以扩到 100 万。'},
    {from: 142, to: 290, text: '协议是 Apache 2.0，个人和企业都能用。'},
  ],
  [
    {from: 6, to: 78, text: '大家更关心的，还是它到底有多强。', hideIfTitle: true},
  ],
  [
    {from: 10, to: 210, text: '官方 SWE-bench Pro：61.7 分。'},
    {from: 212, to: 360, text: 'Claude Opus 4.6 此前公布：53.4 分。'},
    {from: 370, to: 430, text: '单看数字，确实很猛。', hideIfTitle: true},
  ],
  [
    {from: 8, to: 120, text: '先别急着说千问超过了 Claude。', hideIfTitle: true},
    {from: 122, to: 280, text: '两边测试环境和数据版本并不相同。'},
  ],
  [
    {from: 8, to: 150, text: '知识推理和长程任务上，Claude 依然更强。'},
    {from: 152, to: 350, text: '编程、办公、电脑操作和多模态，已经开始接近。'},
  ],
  [
    {from: 8, to: 90, text: '更关键的是，它能在消费级显卡上运行。'},
    {from: 92, to: 280, text: '4-bit 量化后，32GB 的 5090 具备本地运行条件。'},
    {from: 282, to: 460, text: '原始高精度还是装不下，别理解成满血。'},
  ],
  [
    {from: 8, to: 150, text: '这并不是把 Claude Opus 4.6 塞进一张 5090。', hideIfTitle: true},
  ],
  [
    {from: 8, to: 200, text: '一部分旗舰能力，现在可以搬回自己的电脑。'},
    {from: 210, to: 360, text: '比排行榜多出来的那几分，更值得关注。'},
  ],
  [
    {from: 8, to: 120, text: '我是野菜人，下期视频见。拜了个拜。', hideIfTitle: true},
  ],
];
