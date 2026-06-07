// ============================================================
// 小红书 AI 爆款教练 — Rule Engine V1
// 纯规则评分，不依赖 AI
// ============================================================

// ============================================================
// 类型
// ============================================================

export interface RuleInput {
  title: string;
  coverText: string;
  content: string;
}

export interface RuleOutput {
  /** 标题评分 0-40 */
  titleScore: number;
  /** 内容评分 0-30 */
  contentScore: number;
  /** 封面评分 0-30 */
  coverScore: number;
  /** 总分 0-100 */
  totalScore: number;
  /** 每条规则的评分明细 */
  details: RuleDetail[];
}

export interface RuleDetail {
  /** 所属维度 */
  dimension: "title" | "content" | "cover";
  /** 规则名称 */
  rule: string;
  /** 本条得分 */
  score: number;
  /** 本条满分 */
  maxScore: number;
  /** 是否命中 */
  passed: boolean;
  /** 评分原因 */
  reason: string;
}

// ============================================================
// 规则定义
// ============================================================

interface Rule {
  dimension: RuleDetail["dimension"];
  name: string;
  maxScore: number;
  check: (input: RuleInput) => boolean;
  passReason: string;
  failReason: string;
}

const RULES: Rule[] = [
  // ================================================================
  // 标题规则 (满分 50)
  // ================================================================

  {
    dimension: "title",
    name: "包含数字",
    maxScore: 8,
    check: ({ title }) => hasNumber(title),
    passReason: "标题包含具体数字，增强点击欲望（如「3个方法」「省下500块」）",
    failReason: "标题缺少数字，建议加入具体数字增强冲击力（如「3个方法」「5分钟」）",
  },
  {
    dimension: "title",
    name: "包含目标人群",
    maxScore: 7,
    check: ({ title }) => hasAudience(title),
    passReason: "标题精准锁定了目标人群，让特定读者产生「这跟我有关」的感觉",
    failReason: "标题未锁定目标人群，建议加入人群标签（如「职场新人」「油皮党」「考研党」）",
  },
  {
    dimension: "title",
    name: "包含结果承诺",
    maxScore: 7,
    check: ({ title }) => hasResultPromise(title),
    passReason: "标题暗示了看完能获得的收益，激发读者点击欲望",
    failReason: "标题缺少结果承诺，读者看不出看完能得到什么，建议加入收益暗示",
  },
  {
    dimension: "title",
    name: "标题长度合理",
    maxScore: 6,
    check: ({ title }) => {
      const len = title.replace(/\s/g, "").length;
      return len >= 8 && len <= 28;
    },
    passReason: "标题长度适中（8-28 字），适合小红书信息流展示",
    failReason: "标题长度不理想，建议控制在 8-28 字之间，信息流中展示效果最佳",
  },
  {
    dimension: "title",
    name: "包含AI工具名",
    maxScore: 8,
    check: ({ title }) => hasToolName(title),
    passReason: "标题包含具体 AI 工具名，精准触达工具目标用户，搜索流量大",
    failReason: "标题未提及具体工具名，AI 赛道建议直接点名 Claude/ChatGPT/Cursor 等增加搜索曝光",
  },
  {
    dimension: "title",
    name: "包含对比表达",
    maxScore: 7,
    check: ({ title }) => hasComparison(title),
    passReason: "标题包含对比/替代表达（抛弃/改用/VS），自带冲突感和讨论度",
    failReason: "标题缺少对比冲突，工具对比类标题点击率通常高于普通教程类",
  },
  {
    dimension: "title",
    name: "包含冲突表达",
    maxScore: 7,
    check: ({ title }) => hasConflict(title),
    passReason: "标题包含冲突/后悔/真相表达（后悔/千万别/踩坑），激发好奇心",
    failReason: "标题缺少情绪冲突，加入「后悔/千万别/真相」等词能大幅提升打开率",
  },

  // ================================================================
  // 正文规则 (满分 25)
  // ================================================================

  {
    dimension: "content",
    name: "包含开头钩子",
    maxScore: 9,
    check: ({ content }) => hasOpeningHook(content),
    passReason: "正文前 3 行包含了钩子元素（痛点/惊喜/悬念），能有效留住读者",
    failReason: "正文开头缺少钩子，前 3 行决定了读者是否继续看下去，建议加入\n  - 痛点切入：「谁懂啊……每次化妆都卡粉……」\n  - 惊喜开头：「真的！这个方法太绝了……」\n  - 悬念提问：「为什么别人的妆容能持妆 12 小时？」",
  },
  {
    dimension: "content",
    name: "包含结构化内容",
    maxScore: 8,
    check: ({ content }) => hasStructure(content),
    passReason: "正文有清晰的结构（分段 / emoji 分隔 / 编号列表），阅读体验好",
    failReason: "正文结构不够清晰，建议\n  - 每 2-3 行用空行分段\n  - 用 emoji 或数字编号做视觉分隔\n  - 用「第一步」「第二步」等引导词",
  },
  {
    dimension: "content",
    name: "包含结果表达",
    maxScore: 8,
    check: ({ content }) => hasResultExpression(content),
    passReason: "正文包含具体结果或效果描述，增加了内容的可信度和收藏价值",
    failReason: "正文缺少具体结果表达，建议用数字或对比强化说服力\n  - 「坚持了 30 天后…」\n  - 「从 XX 变成了 YY」\n  - 「实测省下了 500 块」",
  },

  // ================================================================
  // 封面规则 (满分 25)
  // ================================================================

  {
    dimension: "cover",
    name: "包含数字",
    maxScore: 8,
    check: ({ coverText }) => hasNumber(coverText),
    passReason: "封面文案包含数字，在信息流中更容易吸引眼球",
    failReason: "封面文案缺少数字，加入具体数字能让封面更有说服力",
  },
  {
    dimension: "cover",
    name: "包含结果",
    maxScore: 9,
    check: ({ coverText }) => hasResultPromise(coverText),
    passReason: "封面文案暗示了结果或收益，激发点击欲望",
    failReason: "封面文案缺少结果暗示，建议用一句话讲清「看完能得到什么」",
  },
  {
    dimension: "cover",
    name: "包含人群",
    maxScore: 8,
    check: ({ coverText }) => hasAudience(coverText),
    passReason: "封面文案指向了特定人群，增加目标读者的代入感",
    failReason: "封面文案未锁定人群，精准指向特定人群能大幅提升点击率",
  },
];

// ============================================================
// 主函数
// ============================================================

export function evaluate(input: RuleInput): RuleOutput {
  const details: RuleDetail[] = RULES.map((rule) => {
    const passed = rule.check(input);
    return {
      dimension: rule.dimension,
      rule: rule.name,
      score: passed ? rule.maxScore : 0,
      maxScore: rule.maxScore,
      passed,
      reason: passed ? rule.passReason : rule.failReason,
    };
  });

  const titleScore = sumScore(details, "title");
  const contentScore = sumScore(details, "content");
  const coverScore = sumScore(details, "cover");
  const totalScore = titleScore + contentScore + coverScore;

  return {
    titleScore,
    contentScore,
    coverScore,
    totalScore,
    details,
  };
}

// ============================================================
// 检测函数
// ============================================================

/** 检测标题是否包含 AI 工具名 */
function hasToolName(text: string): boolean {
  if (!text) return false;
  return /Claude|ChatGPT|Cursor|Gemini|Perplexity|Copilot|Midjourney|DALL-E|Stable Diffusion|Notion AI/i.test(text);
}

/** 检测标题是否包含对比/替代表达 */
function hasComparison(text: string): boolean {
  if (!text) return false;
  return /放弃|改用|换成|替代|取代|抛弃|卸载|换到|迁移|转投|vs\.?|VS\.?|对比|哪一个|哪个好|选择/gi.test(text);
}

/** 检测标题是否包含冲突/情绪表达 */
function hasConflict(text: string): boolean {
  if (!text) return false;
  return /后悔|千万别|真相|踩坑|别再用|不要再|竟然|居然|没想到|被骗了|白花钱|浪费|坑|劝退|拔草/gi.test(text);
}

/** 检测文本是否包含数字（包括中文数字词） */
function hasNumber(text: string): boolean {
  if (!text) return false;
  // 阿拉伯数字
  if (/\d+/.test(text)) return true;
  // 中文数字词
  return /[一二三四五六七八九十百千万亿]|[0-9]|个|招|步|天|周|月|年|块|元|次|款|件|张|条/.test(
    text.replace(/[，。！？、；：""（）【】《》\s]/g, "")
  );
}

/** 检测是否包含目标人群关键词 */
function hasAudience(text: string): boolean {
  if (!text) return false;
  const patterns = [
    /职场|上班族|打工人|实习生|新人|小白|新手/,
    /学生|考研|考公|留学生|大学生|高考/,
    /宝妈|妈妈|宝宝|带娃|育儿|新手妈妈/,
    /油皮|干皮|混油|敏感肌|痘痘肌|痘肌/,
    /小个子|微胖|梨形|苹果型|H型/,
    /女生|男生|女孩|男孩|姐妹|兄弟/,
    /减脂|减肥|增肌|健身|瑜伽/,
    /手残|懒人|社恐|i人|e人|INFJ|INTJ/,
    /租房|独居|北漂|沪漂|深漂/,
  ];
  return patterns.some((p) => p.test(text));
}

/** 检测是否包含结果承诺 */
function hasResultPromise(text: string): boolean {
  if (!text) return false;
  const patterns = [
    /学会|掌握|搞定|解决|不再|告别|拯救|逆袭/,
    /帮你|让你|带你|教你|告诉|分享/,
    /见效|效果|变化|改变|提升|改善|优化/,
    /必备|必看|必学|必收藏|干货|攻略|指南/,
    /省下|省了|赚了|多赚|白嫖|免费/,
    /亲测|实测|验证|证明|告诉你/,
  ];
  return patterns.some((p) => p.test(text));
}

/** 检测正文开头是否有钩子 */
function hasOpeningHook(text: string): boolean {
  if (!text) return false;
  const firstLines = text.split(/\n/).slice(0, 3).join(" ");
  const patterns = [
    /真的[！!]/,
    /终于/,
    /原来/,
    /没想到/,
    /天哪|天呐/,
    /绝了|太绝了/,
    /谁懂/,
    /分享一个/,
    /告诉大家/,
    /我发现/,
    /为什么会/,
    /怎么[这那]/,
    /为什么/,
    /凭什么/,
    /你敢信/,
    /救命/,
    /求求/,
    /答应我/,
    /忍不住/,
    /后悔/,
    /早知道/,
  ];
  return patterns.some((p) => p.test(firstLines));
}

/** 检测正文是否有结构化内容 */
function hasStructure(text: string): boolean {
  if (!text) return false;
  let score = 0;
  // 有 emoji 分隔
  if (/[\p{Emoji_Presentation}\p{Extended_Pictographic}]/u.test(text)) score++;
  // 有编号（① 1. 1、 第一）
  if (/[①②③④⑤]|\d[.、)]|第[一二三四五六七八九十]|[一二三四五六七八九十]、/.test(text))
    score++;
  // 有空行分段（至少 2 个空行）
  if ((text.match(/\n\s*\n/g) || []).length >= 2) score++;
  // 有步骤词
  if (/步骤|Step|STEP|首先|然后|最后|接着/.test(text)) score++;
  // 段落数 >= 3
  const paragraphs = text.split(/\n\s*\n/).filter((p) => p.trim().length > 10);
  if (paragraphs.length >= 3) score++;

  return score >= 2;
}

/** 检测正文是否包含具体结果表达 */
function hasResultExpression(text: string): boolean {
  if (!text) return false;
  const patterns = [
    /\d+\s*(天|周|月|年|次|遍|个|块|元|斤|cm|kg|小时|分钟)/,
    /从.*到|之前.*之后|before.*after/i,
    /效果|结果|变化|对比|差距/,
    /省[下了]|多[赚省]|涨了|降了|提升了|改善了/,
    /数据|数字|百分之|百分比/,
    /前后|Before.*After/,
    /坚持了|打卡了|完成了/,
  ];
  return patterns.some((p) => p.test(text));
}

// ============================================================
// 工具函数
// ============================================================

function sumScore(details: RuleDetail[], dimension: RuleDetail["dimension"]): number {
  return details
    .filter((d) => d.dimension === dimension)
    .reduce((sum, d) => sum + d.score, 0);
}
