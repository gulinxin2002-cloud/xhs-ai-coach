// ============================================================
// 小红书 AI 爆款教练 — 案例匹配库
// ============================================================

import cases from "@/data/cases.json";
import type { RuleOutput } from "@/lib/rule-engine";

// ============================================================
// 类型
// ============================================================

export interface CaseItem {
  id: string;
  title: string;
  tool: string;
  category: string;
  hookType: string;
  factors: string[];
  likesRange: string;
  summary: string;
  referenceReason: string;
}

export interface MatchInput {
  title: string;
  content: string;
  ruleOutput: RuleOutput;
}

// ============================================================
// 工具关键词映射
// ============================================================

const TOOL_KEYWORDS: Record<string, string> = {
  claude: "Claude",
  chatgpt: "ChatGPT",
  "gpt-": "ChatGPT",
  gpt: "ChatGPT",
  cursor: "Cursor",
  gemini: "Gemini",
  perplexity: "Perplexity",
};

// ============================================================
// 类别关键词映射
// ============================================================

const CATEGORY_PATTERNS: Record<string, RegExp[]> = {
  "工具教程": [
    /教程|怎么用|如何使用|入门|新手|guide|步骤|操作|手把手/,
  ],
  "工具对比": [
    /对比|vs|比较|哪一个|哪个好|选择|差别|区别|差距/,
  ],
  "工具测评": [
    /测评|实测|测试|评测|体验|试用|review|到底|真的/,
  ],
  AI学习: [
    /学习|学英语|学编程|备考|考试|读书|笔记法|学习方法/,
  ],
  AI效率: [/效率|节省|提速|加速|自动化|省时|提升/],
  工作流: [/工作流|流程|系统|组合|搭配|搭建|自动化/],
};

// ============================================================
// 从用户输入识别工具
// ============================================================

function detectTool(title: string, content: string): string | null {
  const text = `${title} ${content}`.toLowerCase();
  for (const [keyword, tool] of Object.entries(TOOL_KEYWORDS)) {
    if (text.includes(keyword)) return tool;
  }
  return null;
}

// ============================================================
// 从用户输入识别类别
// ============================================================

function detectCategories(title: string, content: string): string[] {
  const text = `${title} ${content}`;
  const matched: string[] = [];
  for (const [category, patterns] of Object.entries(CATEGORY_PATTERNS)) {
    if (patterns.some((p) => p.test(text))) {
      matched.push(category);
    }
  }
  return matched;
}

// ============================================================
// 从规则引擎结果提取通过的因子
// ============================================================

function passedFactors(ruleOutput: RuleOutput): string[] {
  const factorMap: Record<string, string> = {
    "包含数字": "数字强化",
    "包含目标人群": "人群锁定",
    "包含结果承诺": "结果承诺",
    "标题长度合理": "标题长度合理",
    "包含AI工具名": "工具名",
    "包含对比表达": "对比表达",
    "包含冲突表达": "冲突表达",
    "包含开头钩子": "开头钩子",
    "包含结构化内容": "结构化内容",
    "包含结果表达": "结果表达",
  };
  return ruleOutput.details
    .filter((d) => d.passed)
    .map((d) => factorMap[d.rule])
    .filter(Boolean);
}

// ============================================================
// 主匹配函数
// ============================================================

export function getSimilarCases(
  input: MatchInput,
  topN: number = 3
): CaseItem[] {
  const { title, content, ruleOutput } = input;

  // 1. 识别工具
  const detectedTool = detectTool(title, content);

  // 2. 识别类别
  const detectedCategories = detectCategories(title, content);

  // 3. 提取通过的因子
  const userFactors = passedFactors(ruleOutput);

  // 4. 打分
  const scored = (cases as CaseItem[]).map((c) => {
    let score = 0;
    const reasons: string[] = [];

    // 工具匹配（最高权重）
    if (detectedTool && c.tool === detectedTool) {
      score += 30;
      reasons.push(`tool:${c.tool}`);
    } else if (!detectedTool) {
      score += 5; // 未识别工具时给基础分
    }

    // 类别匹配
    for (const cat of detectedCategories) {
      if (c.category === cat) {
        score += 15;
        reasons.push(`category:${cat}`);
      }
    }

    // 因子匹配
    for (const factor of userFactors) {
      if (c.factors.includes(factor)) {
        score += 8;
        reasons.push(`factor:${factor}`);
      }
    }

    return { case: c, score, reasons };
  });

  // 5. 排序取 Top N，分数 > 0 才推荐
  return scored
    .filter((s) => s.score > 5)
    .sort((a, b) => b.score - a.score)
    .slice(0, topN)
    .map((s) => s.case);
}
