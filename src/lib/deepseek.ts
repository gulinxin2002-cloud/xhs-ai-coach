// ============================================================
// 小红书 AI 爆款教练 — DeepSeek API 客户端
// 规则评分 + AI 诊断优化
// ============================================================

import "server-only";
import type { RuleOutput, RuleDetail } from "@/lib/rule-engine";

// ============================================================
// 类型定义
// ============================================================

export interface AnalyzeInput {
  title: string;
  coverText: string;
  content: string;
  /** 规则引擎的评分结果 */
  ruleOutput: RuleOutput;
}

/** AI 只输出文本字段，不输出分数 */
export interface AIOutput {
  diagnosis: string[];
  titleSuggestions: string[];
  coverSuggestions: string[];
  contentSuggestions: string[];
  titleRewrite: string;
  coverRewrite: string;
  contentRewrite: string;
  reasoning: string;
}

/** 优化后重新评分的结果 */
export interface OptimizedScore {
  score: number;
  titleScore: number;
  contentScore: number;
  coverScore: number;
  level: "low" | "medium" | "high";
}

/** 最终合并后的分析结果 */
export interface AnalyzeOutput {
  score: number;
  titleScore: number;
  contentScore: number;
  coverScore: number;
  level: "low" | "medium" | "high";
  /** 优化后真实评分（规则引擎重算） */
  optimizedScore: number;
  optimizedTitleScore: number;
  optimizedContentScore: number;
  optimizedCoverScore: number;
  optimizedLevel: "low" | "medium" | "high";
  diagnosis: string[];
  titleSuggestions: string[];
  coverSuggestions: string[];
  contentSuggestions: string[];
  titleRewrite: string;
  coverRewrite: string;
  contentRewrite: string;
  reasoning: string;
  /** 每条规则的评分详情（优化前） */
  ruleDetails: RuleDetail[];
  /** 优化后重新评估的规则详情 */
  optimizedRuleDetails: RuleDetail[];
  /** 相似爆款案例 */
  similarCases: import("@/lib/case-library").CaseItem[];
}

// ============================================================
// AI Prompt（仅负责诊断和优化，不评分）
// ============================================================

const SYSTEM_PROMPT = `你是小红书内容优化引擎。你的任务是对用户输入的内容进行诊断和优化改写。

## 重要：评分已经由规则引擎完成

你收到的输入中会包含规则引擎已经打好的分数和每条规则的通过/失败状态。
你的任务不是重新打分，而是：
1. 根据「未通过」的规则，进行问题诊断
2. 针对未通过的规则，给出具体的优化建议
3. 基于诊断结果，生成可直接发布的优化版本

## 问题诊断要求

- 诊断必须基于未通过的规则，不要凭空编造
- 每条诊断指出具体的问题和影响
- 格式：「规则名未通过 —— 具体表现 + 为什么影响爆款概率」
- diagnosis 恰好 3 条

## 优化建议要求

- 建议必须针对诊断中提出的问题
- 每条建议要具体可执行，包含操作示例
- titleSuggestions 恰好 3 条，针对标题
- coverSuggestions 恰好 3 条，针对封面
- contentSuggestions 恰好 3 条，针对正文

## 改写要求

### titleRewrite
- 基于原标题优化，保留核心主题
- 18 字以内
- 补齐未通过规则要求的内容（数字/人群/结果承诺）
- 加入 1 个 emoji，像真人写的

### coverRewrite
- 15 字以内
- 一句话讲清核心卖点或结果
- 不加 emoji

### contentRewrite
- 前 2 行必须是强钩子
- 正文结构：钩子 → 痛点共鸣 → 方法步骤 → 个人经验 → 结果展示 → 互动引导
- 每段 ≤ 3 行，段间空行分隔，适量 emoji
- 至少 1 处数字表达，末尾有互动引导
- 200-500 字，真实接地气

## 输出格式（严格执行）

只输出一个纯 JSON 对象，不要 markdown 代码块。

{
  "diagnosis": ["问题1", "问题2", "问题3"],
  "titleSuggestions": ["标题建议1", "标题建议2", "标题建议3"],
  "coverSuggestions": ["封面建议1", "封面建议2", "封面建议3"],
  "contentSuggestions": ["正文建议1", "正文建议2", "正文建议3"],
  "titleRewrite": "优化后的标题",
  "coverRewrite": "优化后的封面文案",
  "contentRewrite": "优化后的完整正文",
  "reasoning": "一句话总结核心问题"
}

## 约束

- 诊断必须基于未通过的规则
- 不输出聊天用语
- 不输出「作为一个AI」「希望有帮助」等废话`;

// ============================================================
// DeepSeek API 调用
// ============================================================

const DEEPSEEK_BASE_URL = "https://api.deepseek.com/v1";

export async function analyzeContent(input: AnalyzeInput): Promise<AIOutput> {
  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) {
    throw new Error("DEEPSEEK_API_KEY 环境变量未设置，请在 .env.local 中配置");
  }

  const userMessage = buildUserMessage(input);

  let responseText: string;
  try {
    const response = await fetch(`${DEEPSEEK_BASE_URL}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "deepseek-chat",
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: userMessage },
        ],
        temperature: 0.4,
        max_tokens: 2000,
      }),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      throw new Error(
        `DeepSeek API 返回错误 (${response.status}): ${errorBody.slice(0, 300)}`
      );
    }

    const data = await response.json();
    responseText = data.choices?.[0]?.message?.content ?? "";

    if (!responseText) {
      throw new Error("DeepSeek API 返回了空内容");
    }
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("DeepSeek")) {
      throw error;
    }
    throw new Error(
      `调用 DeepSeek API 失败: ${error instanceof Error ? error.message : "网络异常"}`
    );
  }

  return parseResponse(responseText);
}

// ============================================================
// 构建用户消息（包含规则引擎结果）
// ============================================================

function buildUserMessage(input: AnalyzeInput): string {
  const { ruleOutput, title, coverText, content } = input;
  const failed = ruleOutput.details.filter((d) => !d.passed);

  const failedList =
    failed.length === 0
      ? "全部通过 ✓"
      : failed
          .map(
            (d) =>
              `- ❌ [${d.dimension === "title" ? "标题" : d.dimension === "content" ? "正文" : "封面"}] ${d.rule}：${d.reason}`
          )
          .join("\n");

  const detailRows = ruleOutput.details
    .map(
      (d) =>
        `| ${d.dimension === "title" ? "标题" : d.dimension === "content" ? "正文" : "封面"} | ${d.rule} | ${d.passed ? "✅ 通过" : "❌ 未通过"} | ${d.score}/${d.maxScore} |`
    )
    .join("\n");

  return `## 规则引擎评分结果

总分：${ruleOutput.totalScore}/100
标题：${ruleOutput.titleScore}/40
正文：${ruleOutput.contentScore}/30
封面：${ruleOutput.coverScore}/30

### 未通过的规则
${failedList}

### 全部规则明细
| 维度 | 规则 | 状态 | 得分 |
|------|------|------|------|
${detailRows}

## 用户原始内容

【标题】
${title || "（未填写）"}

【封面文案】
${coverText || "（未填写）"}

【正文】
${content || "（未填写）"}

请基于规则引擎的评分结果，诊断未通过规则对应的问题，并给出优化建议和改写版本。`;
}

// ============================================================
// JSON 解析 + 容错
// ============================================================

function parseResponse(raw: string): AIOutput {
  const attempts: (() => AIOutput)[] = [
    () => JSON.parse(raw) as AIOutput,
    () => {
      const match = raw.match(/```(?:json)?\s*\n?([\s\S]*?)\n?```/);
      if (match) return JSON.parse(match[1]) as AIOutput;
      throw new Error("未找到 JSON 代码块");
    },
    () => {
      const start = raw.indexOf("{");
      const end = raw.lastIndexOf("}");
      if (start !== -1 && end > start) {
        return JSON.parse(raw.slice(start, end + 1)) as AIOutput;
      }
      throw new Error("未找到 JSON 对象");
    },
  ];

  for (const attempt of attempts) {
    try {
      const result = attempt();
      return validateAndFill(result);
    } catch {
      // continue
    }
  }

  throw new Error(`解析 AI 响应失败。原始响应:\n${raw.slice(0, 500)}`);
}

// ============================================================
// 校验 + 补全
// ============================================================

function validateAndFill(obj: AIOutput): AIOutput {
  return {
    diagnosis: ensureArray(obj.diagnosis, 3, "该维度存在优化空间"),
    titleSuggestions: ensureArray(obj.titleSuggestions, 3, "建议优化标题"),
    coverSuggestions: ensureArray(obj.coverSuggestions, 3, "建议优化封面"),
    contentSuggestions: ensureArray(obj.contentSuggestions, 3, "建议优化正文"),
    titleRewrite:
      typeof obj.titleRewrite === "string" && obj.titleRewrite.trim()
        ? obj.titleRewrite.trim()
        : "",
    coverRewrite:
      typeof obj.coverRewrite === "string" && obj.coverRewrite.trim()
        ? obj.coverRewrite.trim()
        : "",
    contentRewrite:
      typeof obj.contentRewrite === "string" && obj.contentRewrite.trim().length > 20
        ? obj.contentRewrite.trim()
        : "",
    reasoning:
      typeof obj.reasoning === "string" && obj.reasoning.trim()
        ? obj.reasoning.trim()
        : "请查看诊断详情进行优化",
  };
}

// ============================================================
// 工具函数
// ============================================================

function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  const num = Number(value);
  if (isNaN(num)) return fallback;
  return Math.max(min, Math.min(max, Math.round(num)));
}

function ensureArray(value: unknown, expectedCount: number, fallback: string): string[] {
  if (!Array.isArray(value) || value.length === 0) {
    return Array(expectedCount).fill(fallback);
  }
  const strings = value
    .filter((v): v is string => typeof v === "string" && v.trim().length > 0)
    .map((v) => v.trim());

  while (strings.length < expectedCount) {
    strings.push(fallback);
  }

  return strings.slice(0, Math.max(expectedCount, strings.length));
}

// ============================================================
// 合并函数：原始分数 + AI 文本 + 优化后重算分数
// ============================================================

export function mergeResults(
  ruleOutput: RuleOutput,
  aiOutput: AIOutput,
  optimizedRuleOutput: RuleOutput,
  similarCases: AnalyzeOutput["similarCases"] = []
): AnalyzeOutput {
  const level: AnalyzeOutput["level"] =
    ruleOutput.totalScore >= 80 ? "high" : ruleOutput.totalScore >= 50 ? "medium" : "low";

  const optimizedLevel: AnalyzeOutput["optimizedLevel"] =
    optimizedRuleOutput.totalScore >= 80
      ? "high"
      : optimizedRuleOutput.totalScore >= 50
        ? "medium"
        : "low";

  return {
    // 优化前分数（规则引擎）
    score: ruleOutput.totalScore,
    titleScore: ruleOutput.titleScore,
    contentScore: ruleOutput.contentScore,
    coverScore: ruleOutput.coverScore,
    level,
    // 优化后分数（规则引擎对改写内容重新评分）
    optimizedScore: optimizedRuleOutput.totalScore,
    optimizedTitleScore: optimizedRuleOutput.titleScore,
    optimizedContentScore: optimizedRuleOutput.contentScore,
    optimizedCoverScore: optimizedRuleOutput.coverScore,
    optimizedLevel,
    // AI 文本字段
    diagnosis: aiOutput.diagnosis,
    titleSuggestions: aiOutput.titleSuggestions,
    coverSuggestions: aiOutput.coverSuggestions,
    contentSuggestions: aiOutput.contentSuggestions,
    titleRewrite: aiOutput.titleRewrite,
    coverRewrite: aiOutput.coverRewrite,
    contentRewrite: aiOutput.contentRewrite,
    reasoning: aiOutput.reasoning,
    // 规则明细（优化前 + 优化后）
    ruleDetails: ruleOutput.details,
    optimizedRuleDetails: optimizedRuleOutput.details,
    // 相似案例
    similarCases,
  };
}

// ============================================================
// 选题分析模式（纯 AI，不经过规则引擎）
// ============================================================

export interface TopicAnalyzeInput {
  idea: string;
}

export interface TopicAnalyzeOutput {
  potential: number;
  recommendation: "强烈推荐" | "可以尝试" | "不建议";
  reasons: string[];
  rewriteDirections: string[];
  titleTemplates: string[];
}

const TOPIC_SYSTEM_PROMPT = `你是小红书选题分析引擎。你不是聊天助手，你是一台冷冰冰的选题评估机器。

## 任务

用户输入一个选题想法（可能只有一句话），你需要评估这个选题在小红书平台上是否有爆款潜力。

## 评估维度

### 1. 选题热度（30%）
- 这个选题在小红书上的搜索需求大吗？
- 最近是否有相关热点？
- 是否属于长青话题（美妆、穿搭、职场、情感等）？

### 2. 目标人群规模（25%）
- 选题覆盖的人群有多广？
- 是垂类小众还是泛人群？
- 垂类小众选题只要人群精准，潜力反而更高

### 3. 冲突感/好奇心（25%）
- 选题本身是否自带悬念或认知冲突？
- 是否有"反常识""颠覆认知"的元素？
- 是否能引发"真的吗？""怎么做到的？"的点击欲望？

### 4. 可执行性（20%）
- 是否容易产出具体内容？
- 是否能结合个人经验增加真实感？
- 选题是否太宽泛导致难以聚焦？

## 输出格式（严格执行）

只输出一个纯 JSON 对象。不要 markdown 代码块。

{
  "potential": 75,
  "recommendation": "强烈推荐",
  "reasons": ["爆点原因1", "爆点原因2", "爆点原因3"],
  "rewriteDirections": ["改写方向1", "改写方向2", "改写方向3"],
  "titleTemplates": ["模板1", "模板2", "模板3", "模板4", "模板5"]
}

## 约束

- potential 必须 0-100，大多数选题在 40-75 之间
- recommendation 只有三个取值："强烈推荐"（potential >= 75）、"可以尝试"（potential 50-74）、"不建议"（potential < 50）
- reasons 必须恰好 3 条
- rewriteDirections 必须恰好 3 条
- titleTemplates 必须恰好 5 条，至少 3 条包含数字
- 不输出聊天用语`;

export async function analyzeTopic(
  input: TopicAnalyzeInput
): Promise<TopicAnalyzeOutput> {
  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) {
    throw new Error("DEEPSEEK_API_KEY 环境变量未设置，请在 .env.local 中配置");
  }

  let responseText: string;
  try {
    const response = await fetch(`${DEEPSEEK_BASE_URL}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "deepseek-chat",
        messages: [
          { role: "system", content: TOPIC_SYSTEM_PROMPT },
          { role: "user", content: `请分析以下选题的爆款潜力：\n\n${input.idea}` },
        ],
        temperature: 0.3,
        max_tokens: 2000,
      }),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      throw new Error(
        `DeepSeek API 返回错误 (${response.status}): ${errorBody.slice(0, 300)}`
      );
    }

    const data = await response.json();
    responseText = data.choices?.[0]?.message?.content ?? "";

    if (!responseText) {
      throw new Error("DeepSeek API 返回了空内容");
    }
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("DeepSeek")) {
      throw error;
    }
    throw new Error(
      `调用 DeepSeek API 失败: ${error instanceof Error ? error.message : "网络异常"}`
    );
  }

  return parseTopicResponse(responseText);
}

function parseTopicResponse(raw: string): TopicAnalyzeOutput {
  const attempts: (() => TopicAnalyzeOutput)[] = [
    () => JSON.parse(raw) as TopicAnalyzeOutput,
    () => {
      const match = raw.match(/```(?:json)?\s*\n?([\s\S]*?)\n?```/);
      if (match) return JSON.parse(match[1]) as TopicAnalyzeOutput;
      throw new Error("未找到 JSON 代码块");
    },
    () => {
      const start = raw.indexOf("{");
      const end = raw.lastIndexOf("}");
      if (start !== -1 && end > start) {
        return JSON.parse(raw.slice(start, end + 1)) as TopicAnalyzeOutput;
      }
      throw new Error("未找到 JSON 对象");
    },
  ];

  for (const attempt of attempts) {
    try {
      const result = attempt();
      return validateTopicOutput(result);
    } catch {
      // continue
    }
  }

  throw new Error(`解析 AI 响应失败。原始响应:\n${raw.slice(0, 500)}`);
}

function validateTopicOutput(obj: TopicAnalyzeOutput): TopicAnalyzeOutput {
  const potential = clampNumber(obj.potential, 0, 100, 60);

  let recommendation: TopicAnalyzeOutput["recommendation"];
  if (
    obj.recommendation === "强烈推荐" ||
    obj.recommendation === "可以尝试" ||
    obj.recommendation === "不建议"
  ) {
    recommendation = obj.recommendation;
  } else {
    recommendation =
      potential >= 75 ? "强烈推荐" : potential >= 50 ? "可以尝试" : "不建议";
  }

  return {
    potential,
    recommendation,
    reasons: ensureArray(obj.reasons, 3, "该选题有优化空间"),
    rewriteDirections: ensureArray(obj.rewriteDirections, 3, "换个角度切入"),
    titleTemplates: ensureArray(obj.titleTemplates, 5, "点击查看这个逆天操作"),
  };
}
