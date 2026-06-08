// ============================================================
// 小红书 AI 爆款教练 — 内容分析 API
// 规则引擎评分 + AI 优化 + 规则引擎重评改写内容
// POST /api/analyze
// ============================================================
export const runtime = 'edge';
import { NextResponse } from "next/server";
import { evaluate } from "@/lib/rule-engine";
import { analyzeContent, mergeResults } from "@/lib/deepseek";
import { getSimilarCases } from "@/lib/case-library";
import type { AnalyzeOutput } from "@/lib/deepseek";

export async function POST(request: Request) {
  try {
    // ---- 1. 解析 ----
    let body: { title?: string; coverText?: string; content?: string };
    try {
      body = await request.json();
    } catch {
      return errorResponse("请求体格式错误，需要 JSON", 400);
    }

    const { title = "", coverText = "", content = "" } = body;

    // ---- 2. 校验 ----
    if (!title.trim() && !content.trim()) {
      return errorResponse("标题和正文至少需要填写一项", 400);
    }
    if (title.length > 200 || coverText.length > 200 || content.length > 5000) {
      return errorResponse("输入内容超过字数限制", 400);
    }

    // ---- 3. 规则引擎：优化前评分 ----
    const ruleOutput = evaluate({
      title: title.trim(),
      coverText: coverText.trim(),
      content: content.trim(),
    });

    // ---- 4. AI：诊断 + 改写（不评分）----
    const aiOutput = await analyzeContent({
      title: title.trim(),
      coverText: coverText.trim(),
      content: content.trim(),
      ruleOutput,
    });

    // ---- 5. 规则引擎：对 AI 改写内容重新评分（真实优化后分数）----
    const optimizedRuleOutput = evaluate({
      title: aiOutput.titleRewrite || title.trim(),
      coverText: aiOutput.coverRewrite || coverText.trim(),
      content: aiOutput.contentRewrite || content.trim(),
    });

    // ---- 6. 相似案例匹配 ----
    const similarCases = getSimilarCases({
      title: title.trim(),
      content: content.trim(),
      ruleOutput,
    });

    // ---- 7. 合并 ----
    const result: AnalyzeOutput = mergeResults(ruleOutput, aiOutput, optimizedRuleOutput, similarCases);

    return NextResponse.json({ success: true, data: result });
  } catch (error) {
    console.error("[analyze] 分析失败:", error);

    const message = error instanceof Error ? error.message : "分析服务异常";

    if (message.includes("环境变量") || message.includes("API_KEY")) {
      return errorResponse(message, 500, "CONFIG_ERROR");
    }
    if (message.includes("解析 AI 响应")) {
      return errorResponse("AI 服务返回了非预期的结果，请稍后重试", 502, "PARSE_ERROR");
    }
    if (message.includes("网络") || message.includes("fetch")) {
      return errorResponse("网络连接异常，请检查网络后重试", 502, "NETWORK_ERROR");
    }

    return errorResponse(message, 500, "UNKNOWN_ERROR");
  }
}

function errorResponse(message: string, status: number, code?: string) {
  return NextResponse.json({ success: false, error: message, code }, { status });
}
