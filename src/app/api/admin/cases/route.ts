// ============================================================
// 小红书 AI 爆款教练 — 案例录入 API
// POST /api/admin/cases — AI 分析 + 保存
// ============================================================
export const runtime = 'edge';
import { NextResponse } from "next/server";
import casesData from "@/data/cases.json";
import type { CaseItem } from "@/lib/case-library";

const DEEPSEEK_URL = "https://api.deepseek.com/v1/chat/completions";

// ============================================================
// AI 分析 Prompt
// ============================================================

const ANALYZE_PROMPT = `你是小红书爆款案例分析引擎。给你一个爆款标题，你需要分析它的爆款原因并输出结构化 JSON。

## 输出格式（严格执行）

只输出一个纯 JSON 对象：

{
  "tool": "Claude",
  "category": "工具对比",
  "hookType": "冲突感",
  "factors": ["冲突感", "数字强化", "结果承诺"],
  "summary": "一句话描述这个笔记的内容和爆款原因（50字以内）",
  "referenceReason": "从内容创作角度解释为什么这个选题能爆（30字以内）"
}

## 字段说明
- tool: 涉及的 AI 工具，取值 Claude | ChatGPT | Cursor | Gemini | Perplexity，如果都不匹配就取最相关的
- category: 内容类型，取值 工具教程 | 工具对比 | 工具测评 | AI学习 | AI效率 | 工作流
- hookType: 标题钩子类型，取值 数字 | 结果承诺 | 冲突感 | 人群锁定
- factors: 爆款因子数组，取值 数字强化 | 结果承诺 | 冲突感 | 人群锁定 | 开头钩子 | 结构化内容 | 结果表达（选 2-4 个最相关的）
- summary: 案例摘要，包含内容方向和爆款原因
- referenceReason: 为什么推荐参考这个案例，从内容策略角度说明

只输出 JSON，不要任何额外文字。`;

// ============================================================
// POST — AI 分析标题
// ============================================================

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { title, action } = body as { title?: string; action?: "analyze" | "save" };

    if (!title?.trim()) {
      return NextResponse.json({ success: false, error: "标题不能为空" }, { status: 400 });
    }

    // ---- 分析模式：调用 AI 生成元数据 ----
    if (action === "analyze" || !action) {
      const metadata = await analyzeCase(title.trim());
      return NextResponse.json({ success: true, data: metadata });
    }

    // ---- 保存模式：Vercel 只读文件系统，暂不可用 ----
    if (action === "save") {
      return NextResponse.json(
        { success: false, error: "Vercel 部署环境下暂不支持保存。请本地运行 npm run dev 后使用。", code: "READONLY_FS" },
        { status: 503 }
      );
    }

    return NextResponse.json({ success: false, error: "无效的 action" }, { status: 400 });
  } catch (error) {
    console.error("[admin/cases]", error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : "操作失败" },
      { status: 500 }
    );
  }
}

// ============================================================
// GET — 读取案例列表
// ============================================================

export async function GET() {
  return NextResponse.json({ success: true, data: casesData });
}

// ============================================================
// 工具函数
// ============================================================

async function analyzeCase(title: string): Promise<Record<string, unknown>> {
  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) throw new Error("DEEPSEEK_API_KEY 未配置");

  const res = await fetch(DEEPSEEK_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model: "deepseek-chat",
      messages: [
        { role: "system", content: ANALYZE_PROMPT },
        { role: "user", content: `请分析这个爆款标题：${title}` },
      ],
      temperature: 0.3,
      max_tokens: 500,
    }),
  });

  if (!res.ok) throw new Error(`DeepSeek API 错误: ${res.status}`);

  const data = await res.json();
  const text = data.choices?.[0]?.message?.content ?? "";
  return parseAIJson(text);
}

function parseAIJson(raw: string): Record<string, unknown> {
  // 尝试直接解析
  try { return JSON.parse(raw); } catch { /* continue */ }
  // 提取 ```json ... ```
  const m = raw.match(/```(?:json)?\s*\n?([\s\S]*?)\n?```/);
  if (m) return JSON.parse(m[1]);
  // 提取 {...}
  const start = raw.indexOf("{"), end = raw.lastIndexOf("}");
  if (start !== -1 && end > start) return JSON.parse(raw.slice(start, end + 1));
  throw new Error(`无法解析 AI 响应: ${raw.slice(0, 200)}`);
}

