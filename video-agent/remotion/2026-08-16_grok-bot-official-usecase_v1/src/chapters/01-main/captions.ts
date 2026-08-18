export type CaptionCue = {
  from: number;
  to: number;
  text: string;
  hideIfTitle?: boolean;
};

export const CAPTIONS: CaptionCue[][] = [
  [
    {from: 8, to: 92, text: '官网第一页，不是改代码', hideIfTitle: true},
    {from: 96, to: 210, text: '是销售、招聘、对账、复现缺陷'},
  ],
  [
    {from: 6, to: 150, text: '一单活，要跨好几个工具做完'},
    {from: 154, to: 310, text: '先把结果准备好给你看'},
    {from: 314, to: 500, text: '发送、改预算、改生产，先别动'},
  ],
  [
    {from: 8, to: 150, text: '销售写跟进，草稿等你批'},
    {from: 154, to: 280, text: '运营办入职，处理发票'},
    {from: 284, to: 430, text: '工程复现缺陷，再交给下一只'},
    {from: 434, to: 540, text: '总管拆任务，你不当传话筒'},
  ],
  [
    {from: 8, to: 120, text: '这和代码 Agent 不是一类东西'},
    {from: 124, to: 280, text: '代码 Agent 的主场是仓库'},
    {from: 284, to: 430, text: 'Grok Bot 被放在真工具前面'},
    {from: 434, to: 690, text: '工程接到复现和步骤包，不是看完仓库'},
  ],
  [
    {from: 8, to: 160, text: '多窗口协作，最容易看出差别'},
    {from: 164, to: 300, text: '一个做游戏，两个去玩'},
    {from: 304, to: 520, text: '谁先活过十五秒谁赢，必须真玩'},
  ],
  [
    {from: 6, to: 110, text: '三块屏幕同时亮', hideIfTitle: true},
    {from: 114, to: 230, text: '一块改关卡，两块各自开打'},
    {from: 234, to: 330, text: '我没有再发第二条指令'},
  ],
  [
    {from: 6, to: 140, text: '游戏只为看见交接，不是官方场景', hideIfTitle: true},
    {from: 144, to: 260, text: '官网要的是一队人把一单活做完', hideIfTitle: true},
    {from: 264, to: 355, text: '改代码，继续用代码 Agent', hideIfTitle: true},
  ],
  [
    {from: 6, to: 160, text: '我是野菜人，下期视频见。拜了个拜。', hideIfTitle: true},
  ],
];
