// ============================================================
// 小红书 AI 爆款教练 — 选题分析 API
// POST /api/analyze/topic
// ============================================================
export const runtime = 'edge';
import { NextResponse } from "next/server";
import { analyzeTopic } from "@/lib/deepseek";
import type { TopicAnalyzeOutput } from "@/lib/deepseek";

export async function POST(request: Request) {
  try {
    // ---- 1. 解析请求体 ----
    let body: { idea?: string };
    try {
      body = await request.json();
    } catch {
      return errorResponse("请求体格式错误，需要 JSON", 400);
    }

    const { idea = "" } = body;

    // ---- 2. 参数校验 ----
    if (!idea.trim()) {
      return errorResponse("请输入选题想法", 400);
    }

    if (idea.length > 500) {
      return errorResponse("选题描述过长，请控制在 500 字以内", 400);
    }

    // ---- 3. 调用选题分析 ----
    const result: TopicAnalyzeOutput = await analyzeTopic({ idea: idea.trim() });

    // ---- 4. 返回结果 ----
    return NextResponse.json({ success: true, data: result });
  } catch (error) {
    console.error("[analyze/topic] 分析失败:", error);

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
  return NextResponse.json(
    { success: false, error: message, code },
    { status }
  );
}
