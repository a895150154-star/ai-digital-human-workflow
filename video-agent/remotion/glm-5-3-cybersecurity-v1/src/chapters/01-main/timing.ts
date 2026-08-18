export const FPS = 30;
export const WIDTH = 1920;
export const HEIGHT = 1080;
export const DURATION_SECONDS = 158.886688;
export const TOTAL_FRAMES = Math.ceil(DURATION_SECONDS * FPS);

export type SegmentTiming = {id: string; start: number; end: number; duration: number};

export const segmentTimings: SegmentTiming[] = [
  {id: 'segment-01', start: 0, end: 15.23229, duration: 15.23229},
  {id: 'segment-02', start: 15.41229, end: 24.700272, duration: 9.287982},
  {id: 'segment-03', start: 24.880272, end: 31.05678, duration: 6.176508},
  {id: 'segment-04', start: 31.23678, end: 47.630068, duration: 16.393288},
  {id: 'segment-05', start: 47.810068, end: 61.463401, duration: 13.653333},
  {id: 'segment-06', start: 61.643401, end: 78.823923, duration: 17.180522},
  {id: 'segment-07', start: 79.003923, end: 87.455986, duration: 8.452063},
  {id: 'segment-08', start: 87.635986, end: 96.459569, duration: 8.823583},
  {id: 'segment-09', start: 96.639569, end: 107.506508, duration: 10.866939},
  {id: 'segment-10', start: 107.686508, end: 122.2222, duration: 14.535692},
  {id: 'segment-11', start: 122.4022, end: 130.482744, duration: 8.080544},
  {id: 'segment-12', start: 130.662744, end: 141.529683, duration: 10.866939},
  {id: 'segment-13', start: 141.709683, end: 155.270137, duration: 13.560454},
  {id: 'segment-14', start: 155.450137, end: 158.886688, duration: 3.436553},
];

export const sceneTimings = [
  {id: 'hook', start: 0, end: 7.04},
  {id: 'codeRelease', start: 7.04, end: 24.880272},
  {id: 'question', start: 24.880272, end: 31.05678},
  {id: 'postTraining', start: 31.05678, end: 47.810068},
  {id: 'longTasks', start: 47.810068, end: 61.643401},
  {id: 'overlap', start: 61.643401, end: 79.003923},
  {id: 'cyberGym', start: 79.003923, end: 96.639569},
  {id: 'exploitGym', start: 96.639569, end: 107.686508},
  {id: 'caveat', start: 107.686508, end: 122.4022},
  {id: 'limit', start: 122.4022, end: 130.662744},
  {id: 'dualUse', start: 130.662744, end: 141.709683},
  {id: 'conclusion', start: 141.709683, end: 155.450137},
  {id: 'signoff', start: 155.450137, end: 158.886688},
] as const;

export const avatarTimings = [
  {id: 'avatar-01', start: 0, end: 7.04, role: 'hook'},
  {id: 'avatar-02', start: 24.880272, end: 31.05678, role: 'key-transition'},
  {id: 'avatar-03', start: 53.850068, end: 61.463401, role: 'mechanism-bridge'},
  {id: 'avatar-04', start: 107.686508, end: 114.126508, role: 'honest-caveat'},
  {id: 'avatar-05', start: 134.182744, end: 141.529683, role: 'dual-use'},
  {id: 'avatar-06', start: 141.709683, end: 149.709683, role: 'key-judgment'},
] as const;

export const captions = [
  {start: 0, end: 4.52, text: '国产大模型 GLM-5.3\n又又又又更新了'},
  {start: 5.04, end: 9.8, text: '这一回，编程能力更强\n本来不算意外'},
  {start: 9.8, end: 15.23229, text: '它越来越会写代码\n找漏洞的能力也跟着上来了'},
  {start: 15.41229, end: 19.89229, text: '模型已经发布\n开源权重却还要再等两周'},
  {start: 20.57229, end: 24.700272, text: '先完成安全评估\n和模型加固'},
  {start: 24.880272, end: 28.440272, text: '编程模型为什么会顺带学会\n网络攻防？'},
  {start: 29.420272, end: 31.05678, text: '这要从它的训练方式说起'},
  {start: 31.23678, end: 36.2, text: '基座模型没有变化\n提升来自后训练 Scaling'},
  {start: 36.2, end: 41.6, text: '学完基础知识以后\n再放进大量真实任务'},
  {start: 41.6, end: 47.630068, text: '不断尝试、获得反馈\n学会独立解决问题'},
  {start: 47.810068, end: 51.950068, text: '更多类型、时间更长的\n任务环境'},
  {start: 51.950068, end: 56.830068, text: '阅读项目、使用终端\n排查错误'},
  {start: 56.830068, end: 61.463401, text: '再把任务完整做完\n这些动作与安全高度重合'},
  {start: 61.643401, end: 67.5, text: '开发者读代码、运行程序\n是为了找 Bug'},
  {start: 67.5, end: 72.6, text: '安全人员做同样的事\n可能是在找漏洞'},
  {start: 72.6, end: 78.823923, text: '漏洞：可被攻击者利用的\n程序缺口'},
  {start: 79.003923, end: 87.455986, text: 'CyberGym\n84.5% vs 77.2%'},
  {start: 87.635986, end: 92, text: '一场漏洞复现考试'},
  {start: 92, end: 96.459569, text: '给代码和漏洞信息\n看能不能真正复现'},
  {start: 96.639569, end: 103.96, text: 'ExploitGym｜两小时\n105 项 vs 29 项'},
  {start: 103.96, end: 107.506508, text: '提升确实很明显'},
  {start: 107.686508, end: 109.646508, text: '不过，这里也要冷静一点'},
  {start: 110.206508, end: 114.126508, text: '这些是专门安全环境中的\n评测结果'},
  {start: 114.126508, end: 116.926508, text: '还要结合后续公开测试'},
  {start: 116.926508, end: 122.2222, text: '不代表普通聊天窗口\n就是「一键黑客」'},
  {start: 122.4022, end: 126, text: '更复杂、更完整的\n漏洞利用任务'},
  {start: 126, end: 130.482744, text: '与最强闭源模型\n仍然存在差距'},
  {start: 130.662744, end: 134.182744, text: '真正值得关注的是\n这种能力有两面性'},
  {start: 134.182744, end: 136.662744, text: '可以寻找攻击入口'},
  {start: 136.662744, end: 141.529683, text: '也能提前找到漏洞\n并完成修复'},
  {start: 141.709683, end: 146.569683, text: '评价编程模型\n不能只看会不会写代码'},
  {start: 146.829683, end: 151.1, text: '还要看它能不能\n判断使用者意图'},
  {start: 151.1, end: 155.270137, text: '安全机制能否跟上\n能力增长的速度'},
  {start: 155.450137, end: 158.886688, text: '我是野菜人，下期视频见\n拜了个拜'},
] as const;

export const secondsToFrames = (seconds: number) => Math.round(seconds * FPS);
