"use client";

import { useState, useRef } from "react";
import html2canvas from "html2canvas";
import { ShareCard } from "@/components/ShareCard";
import type { ShareCardData } from "@/components/ShareCard";

// ============================================================
// 类型 & 数据映射
// ============================================================

interface RuleDetail {
  dimension: "title" | "content" | "cover";
  rule: string;
  score: number;
  maxScore: number;
  passed: boolean;
  reason: string;
}

interface CaseItem {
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

interface AnalysisResult {
  score: number;
  titleScore: number;
  contentScore: number;
  coverScore: number;
  optimizedScore: number;
  optimizedTitleScore: number;
  optimizedContentScore: number;
  optimizedCoverScore: number;
  optimizedLevel: string;
  level: string;
  levelColor: string;
  problems: { icon: string; text: string }[];
  titleTips: string[];
  coverTips: string[];
  titleRewrite: string;
  coverRewrite: string;
  contentRewrite: string;
  reasoning: string;
  ruleDetails: RuleDetail[];
  optimizedRuleDetails: RuleDetail[];
  similarCases: CaseItem[];
}

/** 将 DeepSeek API 返回的 level 映射为中文 + 颜色 */
function mapLevel(level: string): { label: string; color: string } {
  switch (level) {
    case "high":
      return { label: "高潜力", color: "green" };
    case "medium":
      return { label: "中潜力", color: "amber" };
    case "low":
      return { label: "低潜力", color: "red" };
    default:
      return { label: "中潜力", color: "amber" };
  }
}

/** 给每条诊断自动分配 icon */
const DIAGNOSIS_ICONS = ["⚠️", "🔢", "📉", "💡", "🔍", "📌"];

function mapDiagnosis(items: string[]): { icon: string; text: string }[] {
  return items.map((text, i) => ({
    icon: DIAGNOSIS_ICONS[i % DIAGNOSIS_ICONS.length],
    text,
  }));
}

// ============================================================
// 优化逻辑子组件
// ============================================================

function OptimizationBlock({
  label,
  original,
  rewritten,
  details,
}: {
  label: string;
  original: string;
  rewritten: string;
  details: RuleDetail[];
}) {
  const failed = details.filter((d) => !d.passed);
  const passed = details.filter((d) => d.passed);

  if (!original && failed.length === 0) return null;

  return (
    <div className="rounded-xl border border-zinc-100 bg-zinc-50/50 p-5 dark:border-zinc-800 dark:bg-zinc-800/20">
      <h4 className="mb-4 text-xs font-semibold uppercase tracking-wider text-zinc-500">
        {label}
      </h4>

      {/* 原标题 */}
      <div className="mb-3">
        <p className="text-[11px] font-medium text-zinc-400">原标题</p>
        <p className="mt-0.5 text-sm text-zinc-600 line-through decoration-zinc-300 dark:text-zinc-500">
          {original || "（未填写）"}
        </p>
      </div>

      {/* 问题 */}
      {failed.length > 0 && (
        <div className="mb-3">
          <p className="text-[11px] font-medium text-red-500">❌ 问题</p>
          <ul className="mt-1 space-y-0.5">
            {failed.map((d) => (
              <li key={d.rule} className="flex items-center gap-2 text-sm text-red-600 dark:text-red-400">
                <span className="text-[10px]">•</span>
                未通过「{d.rule}」
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* 优化策略 */}
      {failed.length > 0 && (
        <div className="mb-3">
          <p className="text-[11px] font-medium text-emerald-600">✅ 优化策略</p>
          <ul className="mt-1 space-y-0.5">
            {failed.map((d) => (
              <li key={d.rule} className="flex items-center gap-2 text-sm text-emerald-700 dark:text-emerald-400">
                <span className="text-[10px]">•</span>
                增加{d.rule}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* 已通过 */}
      {passed.length > 0 && (
        <div className="mb-3">
          <p className="text-[11px] font-medium text-zinc-400">✅ 已通过</p>
          <ul className="mt-1 space-y-0.5">
            {passed.map((d) => (
              <li key={d.rule} className="flex items-center gap-2 text-sm text-zinc-500">
                <span className="text-[10px]">•</span>
                {d.rule}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* 优化后 */}
      {rewritten && (
        <div>
          <p className="text-[11px] font-medium text-zinc-500">🎯 优化后</p>
          <p className="mt-0.5 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            {rewritten}
          </p>
        </div>
      )}
    </div>
  );
}

// ============================================================
// Accordion 折叠面板
// ============================================================

function AccordionSection({
  step,
  title,
  defaultOpen = false,
  children,
}: {
  step: string;
  title: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-zinc-100 last:border-b-0 dark:border-zinc-800">
      <button
        onClick={() => setOpen(!open)}
        className="flex w-full items-center gap-4 px-6 py-4 text-left transition-colors hover:bg-zinc-50/50 dark:hover:bg-zinc-800/20"
      >
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-zinc-100 text-[11px] font-bold text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
          {step}
        </span>
        <span className="flex-1 text-sm font-semibold text-zinc-800 dark:text-zinc-200">
          {title}
        </span>
        <svg
          className={`h-4 w-4 shrink-0 text-zinc-400 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth="2"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
        </svg>
      </button>
      {open && <div className="px-6 pb-5">{children}</div>}
    </div>
  );
}

// ============================================================
// 首页组件
// ============================================================

type AnalysisMode = "content" | "topic";

interface TopicResult {
  potential: number;
  recommendation: string;
  reasons: string[];
  rewriteDirections: string[];
  titleTemplates: string[];
}

export default function Home() {
  const [mode, setMode] = useState<AnalysisMode>("content");
  const [title, setTitle] = useState("");
  const [coverText, setCoverText] = useState("");
  const [content, setContent] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [topicResult, setTopicResult] = useState<TopicResult | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [isGeneratingCard, setIsGeneratingCard] = useState(false);
  const [cardType, setCardType] = useState<"compare" | "diagnosis" | "ranking">("compare");
  const shareCardRef = useRef<HTMLDivElement>(null);

  const shareCardData: ShareCardData | null = result
    ? {
        originalTitle: title,
        optimizedTitle: result.titleRewrite || title,
        beforeScore: result.score,
        afterScore: result.optimizedScore,
        beforeLevel: result.level,
        afterLevel: result.optimizedLevel === "high" ? "高潜力" : result.optimizedLevel === "medium" ? "中潜力" : "低潜力",
        improvedFactors: result.optimizedRuleDetails
          .filter((d, i) => d.passed && !(result.ruleDetails[i]?.passed))
          .map((d) => d.rule),
        summary: result.reasoning,
      }
    : null;

  async function generateShareCard() {
    if (!shareCardRef.current || !result) return;
    setIsGeneratingCard(true);
    try {
      const wrapper = shareCardRef.current;
      // 找到内层卡片 div (750×1000 那个)
      const card = wrapper.firstElementChild as HTMLElement;
      wrapper.style.opacity = "1";
      wrapper.style.zIndex = "9999";
      wrapper.style.pointerEvents = "auto";
      await new Promise((r) => requestAnimationFrame(r));
      await new Promise((r) => setTimeout(r, 200)); // 给字体渲染留时间
      const canvas = await html2canvas(card, {
        scale: 2,
        backgroundColor: "#ffffff",
        logging: false,
      });
      wrapper.style.opacity = "0";
      wrapper.style.zIndex = "-1";
      wrapper.style.pointerEvents = "none";
      const link = document.createElement("a");
      link.download = `xhs-coach-对比卡-${result.score}→${result.optimizedScore}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    } catch {
      // fallback
    } finally {
      setIsGeneratingCard(false);
    }
  }

  // ============================================================
  // 分析历史（localStorage）
  // ============================================================

  interface HistoryItem {
    id: string;
    mode: AnalysisMode;
    title: string;
    score: number;
    summary: string;
    time: string;
  }

  const [history, setHistory] = useState<HistoryItem[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      return JSON.parse(localStorage.getItem("xhs_history") || "[]");
    } catch {
      return [];
    }
  });

  function saveToHistory(item: Omit<HistoryItem, "id" | "time">) {
    const entry: HistoryItem = {
      ...item,
      id: Date.now().toString(36),
      time: new Date().toLocaleString("zh-CN", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }),
    };
    const updated = [entry, ...history].slice(0, 10);
    setHistory(updated);
    localStorage.setItem("xhs_history", JSON.stringify(updated));
  }

  function clearHistory() {
    setHistory([]);
    localStorage.removeItem("xhs_history");
  }

  function loadFromHistory(item: HistoryItem) {
    setMode(item.mode);
    setTitle(item.title);
    setCoverText("");
    setContent("");
    setResult(null);
    setTopicResult(null);
    setError(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // 切换模式时清空结果
  function switchMode(m: AnalysisMode) {
    setMode(m);
    setResult(null);
    setTopicResult(null);
    setError(null);
  }

  const EXAMPLE_DATA = {
    title: "用了3个月Cursor后，我放弃了用了5年的VS Code",
    coverText: "Cursor vs VS Code 真实对比",
    content: "真的！用过Cursor之后再也回不去了……\n\n作为一个写了5年前端的老码农，之前一直觉得VS Code就是天花板了。\n\n直到同事逼我试了Cursor 👇\n\n① 用自然语言描述需求，AI直接生成完整代码\n② Tab键一路补全，写代码像在聊天\n③ Ctrl+K 一键重构，改bug比写bug还快\n\n用了3个月后的真实数据：\n开发效率提升了至少2倍\n每天少写40%的代码量\nbug率反而下降了\n\n如果你还在犹豫要不要换，别犹豫了！\n评论区说说你现在用什么编辑器～",
  };

  function fillExample() {
    setMode("content");
    setTitle(EXAMPLE_DATA.title);
    setCoverText(EXAMPLE_DATA.coverText);
    setContent(EXAMPLE_DATA.content);
    setResult(null);
    setTopicResult(null);
    setError(null);
  }

  async function handleAnalyze() {
    if (!title.trim() || !content.trim()) return;

    setIsAnalyzing(true);
    setResult(null);
    setTopicResult(null);
    setError(null);

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          coverText: coverText.trim(),
          content: content.trim(),
        }),
      });

      const json = await response.json();

      if (!response.ok || !json.success) {
        throw new Error(json.error ?? `请求失败 (${response.status})`);
      }

      const data = json.data;
      const { label, color } = mapLevel(data.level);

      setResult({
        score: data.score,
        titleScore: data.titleScore ?? 0,
        contentScore: data.contentScore ?? 0,
        coverScore: data.coverScore ?? 0,
        optimizedScore: data.optimizedScore ?? 0,
        optimizedTitleScore: data.optimizedTitleScore ?? 0,
        optimizedContentScore: data.optimizedContentScore ?? 0,
        optimizedCoverScore: data.optimizedCoverScore ?? 0,
        optimizedLevel: data.optimizedLevel ?? "medium",
        level: label,
        levelColor: color,
        problems: mapDiagnosis(data.diagnosis),
        titleTips: data.titleSuggestions,
        coverTips: data.coverSuggestions,
        titleRewrite: data.titleRewrite ?? "",
        coverRewrite: data.coverRewrite ?? "",
        contentRewrite: data.contentRewrite ?? "",
        reasoning: data.reasoning ?? "",
        ruleDetails: data.ruleDetails ?? [],
        optimizedRuleDetails: data.optimizedRuleDetails ?? [],
        similarCases: data.similarCases ?? [],
      });

      saveToHistory({
        mode: "content",
        title: title.trim(),
        score: data.score,
        summary: data.reasoning ?? "",
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "分析失败，请稍后重试"
      );
    } finally {
      setIsAnalyzing(false);
      setTimeout(() => {
        resultRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }, 150);
    }
  }

  async function handleTopicAnalyze() {
    if (!title.trim()) return;

    setIsAnalyzing(true);
    setResult(null);
    setTopicResult(null);
    setError(null);

    try {
      const response = await fetch("/api/analyze/topic", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idea: title.trim() }),
      });

      const json = await response.json();

      if (!response.ok || !json.success) {
        throw new Error(json.error ?? `请求失败 (${response.status})`);
      }

      setTopicResult(json.data);

      saveToHistory({
        mode: "topic",
        title: title.trim(),
        score: json.data.potential,
        summary: json.data.recommendation,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "分析失败，请稍后重试");
    } finally {
      setIsAnalyzing(false);
      setTimeout(() => {
        resultRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }, 150);
    }
  }

  function handleReset() {
    setTitle("");
    setCoverText("");
    setContent("");
    setResult(null);
    setTopicResult(null);
    setError(null);
  }

  const canAnalyze = title.trim().length > 0 && (mode === "topic" || content.trim().length > 0);

  return (
    <div className="relative flex min-h-screen flex-col items-center bg-zinc-50 dark:bg-zinc-950">
      {/* ================================================================
          装饰背景
          ================================================================ */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-32 -top-32 h-96 w-96 rounded-full bg-red-100/50 blur-3xl dark:bg-red-900/10" />
        <div className="absolute -right-32 bottom-0 h-80 w-80 rounded-full bg-rose-50 blur-3xl dark:bg-rose-900/10" />
      </div>

      {/* ================================================================
          顶部导航
          ================================================================ */}
      <header className="sticky top-0 z-20 flex h-16 w-full items-center justify-between border-b border-zinc-200/60 bg-white/80 backdrop-blur-sm px-6 dark:border-zinc-800/60 dark:bg-zinc-950/80">
        <div className="flex items-center gap-2.5">
          <span className="text-2xl">🔥</span>
          <span className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
            AI 小红书爆款教练
          </span>
        </div>
        <button
          onClick={() => document.getElementById("tool")?.scrollIntoView({ behavior: "smooth" })}
          className="rounded-lg bg-red-500 px-4 py-2 text-xs font-semibold text-white hover:bg-red-600 transition-colors"
        >
          立即体验
        </button>
      </header>

      {/* ================================================================
          Landing Page
          ================================================================ */}
      {!result && !topicResult && (
        <div className="relative z-10 w-full">
          {/* ================================================================
              Hero
              ================================================================ */}
          <section className="relative flex flex-col items-center px-4 pb-20 pt-20 sm:pt-32">
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              <div className="absolute -left-32 -top-32 h-96 w-96 rounded-full bg-red-100/50 blur-3xl dark:bg-red-900/10" />
              <div className="absolute -right-32 bottom-0 h-80 w-80 rounded-full bg-rose-50 blur-3xl dark:bg-rose-900/10" />
            </div>

            <div className="relative z-10 text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-medium text-red-600 dark:border-red-800 dark:bg-red-950/30 dark:text-red-400">
                🚀 AI Tool · 内容创作
              </span>

              <h1 className="mt-6 text-5xl font-extrabold tracking-tight text-zinc-900 sm:text-6xl dark:text-zinc-50">
                AI工具博主
                <span className="block text-red-500">爆款教练</span>
              </h1>
              <p className="mx-auto mt-5 max-w-lg text-base leading-relaxed text-zinc-500 sm:text-lg dark:text-zinc-400">
                上传你的小红书内容，3 分钟获得爆款诊断、优化建议和完整改稿。
              </p>

              <div className="mt-8 flex items-center justify-center gap-3">
                <button
                  onClick={() => document.getElementById("tool")?.scrollIntoView({ behavior: "smooth" })}
                  className="rounded-xl bg-red-500 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-red-200 transition-all hover:bg-red-600 hover:shadow-xl hover:shadow-red-200 dark:shadow-none"
                >
                  🚀 立即体验
                </button>
                <button
                  onClick={() => {
                    fillExample();
                    setTimeout(() => document.getElementById("tool")?.scrollIntoView({ behavior: "smooth" }), 150);
                  }}
                  className="rounded-xl border border-zinc-300 bg-white px-6 py-3 text-sm font-semibold text-zinc-700 transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
                >
                  👀 查看示例
                </button>
              </div>

              <p className="mt-4 text-xs text-zinc-400">免费使用 · 无需注册 · AI 驱动</p>
            </div>
          </section>

          {/* ================================================================
              产品价值
              ================================================================ */}
          <section className="border-t border-zinc-100 px-4 py-20 dark:border-zinc-800">
            <div className="mx-auto max-w-4xl">
              <h2 className="mb-12 text-center text-2xl font-bold text-zinc-900 sm:text-3xl dark:text-zinc-50">
                为什么 AI 博主都在用？
              </h2>
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {[
                  { icon: "📊", title: "爆款率预测", desc: "10 条规则引擎 + AI 诊断，精准预测内容爆款潜力" },
                  { icon: "🔍", title: "AI 教练诊断", desc: "针对性指出 3 个核心问题，告诉你为什么没爆" },
                  { icon: "✨", title: "标题优化", desc: "基于规则 + AI 双重优化，标题点击率提升 50%+" },
                  { icon: "📝", title: "内容改写", desc: "一键生成可直接发布的小红书完整正文" },
                  { icon: "📖", title: "相似爆款案例", desc: "50+ AI 赛道爆款案例库，看看别人为什么能爆" },
                ].map((f) => (
                  <div
                    key={f.title}
                    className="rounded-2xl border border-zinc-200 bg-white p-6 transition-shadow hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900"
                  >
                    <div className="mb-3 text-2xl">{f.icon}</div>
                    <h3 className="mb-1.5 text-sm font-bold text-zinc-800 dark:text-zinc-200">{f.title}</h3>
                    <p className="text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">{f.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* ================================================================
              使用流程
              ================================================================ */}
          <section className="border-t border-zinc-100 bg-zinc-50/50 px-4 py-20 dark:border-zinc-800 dark:bg-zinc-900/30">
            <div className="mx-auto max-w-3xl">
              <h2 className="mb-12 text-center text-2xl font-bold text-zinc-900 sm:text-3xl dark:text-zinc-50">
                3 分钟完成内容升级
              </h2>
              <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start sm:gap-0">
                {[
                  { step: "1", title: "上传内容", desc: "粘贴标题、封面和正文" },
                  { step: "2", title: "AI 分析", desc: "规则引擎 + AI 双引擎诊断" },
                  { step: "3", title: "查看建议", desc: "获得诊断、优化建议和案例参考" },
                  { step: "4", title: "一键改稿", desc: "复制优化版本直接发布" },
                ].map((s, i) => (
                  <div key={s.step} className="flex flex-1 flex-col items-center text-center">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-500 text-lg font-bold text-white shadow-sm shadow-red-200">
                      {s.step}
                    </div>
                    <h3 className="mt-4 text-sm font-bold text-zinc-800 dark:text-zinc-200">{s.title}</h3>
                    <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">{s.desc}</p>
                    {i < 3 && (
                      <div className="my-3 h-6 w-px bg-zinc-300 dark:bg-zinc-700 sm:absolute sm:mt-6 sm:h-px sm:w-[calc(25%-3rem)] sm:translate-x-[calc(50%+1.5rem)]" />
                    )}
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* ================================================================
              真实案例展示
              ================================================================ */}
          <section className="border-t border-zinc-100 px-4 py-20 dark:border-zinc-800">
            <div className="mx-auto max-w-4xl">
              <h2 className="mb-4 text-center text-2xl font-bold text-zinc-900 sm:text-3xl dark:text-zinc-50">
                真实优化案例
              </h2>
              <p className="mb-12 text-center text-sm text-zinc-500 dark:text-zinc-400">
                以下是 AI 博主使用本工具优化的真实案例
              </p>
              <div className="grid gap-6 sm:grid-cols-3">
                {[
                  { before: "AI副业分享", after: "普通人30天用AI赚到5000元", score: "52→78", delta: "+26" },
                  { before: "ChatGPT使用教程", after: "ChatGPT这5个隐藏功能，让效率翻3倍", score: "48→82", delta: "+34" },
                  { before: "为什么不用Cursor了", after: "用了3个月Cursor，我卸载了VS Code", score: "55→85", delta: "+30" },
                ].map((c) => (
                  <div
                    key={c.before}
                    className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900"
                  >
                    <div className="mb-4 flex items-center justify-between">
                      <span className="text-xs font-semibold text-zinc-400">优化案例</span>
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400">
                        {c.delta}分
                      </span>
                    </div>
                    <div className="mb-3">
                      <p className="mb-1 text-[10px] font-semibold uppercase text-zinc-400">优化前</p>
                      <p className="text-sm text-zinc-400 line-through decoration-zinc-300">{c.before}</p>
                    </div>
                    <div>
                      <p className="mb-1 text-[10px] font-semibold uppercase text-emerald-600">优化后</p>
                      <p className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">{c.after}</p>
                    </div>
                    <div className="mt-4 flex items-center gap-2 text-xs text-zinc-500">
                      <span>评分</span>
                      <span className="font-bold text-zinc-700 dark:text-zinc-300">{c.score}</span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-10 text-center">
                <button
                  onClick={() => document.getElementById("tool")?.scrollIntoView({ behavior: "smooth" })}
                  className="rounded-xl bg-red-500 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-red-200 transition-all hover:bg-red-600 dark:shadow-none"
                >
                  🚀 免费分析你的内容
                </button>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* ================================================================
          工具区（分析表单 + 结果）
          ================================================================ */}
      <main id="tool" className="relative z-10 flex w-full flex-1 flex-col items-center px-4 py-12 sm:py-20">
        {/* ---- 标题 ---- */}
        <div className="mb-6 text-center">
          <h1 className="text-4xl font-extrabold tracking-tight text-zinc-900 sm:text-5xl dark:text-zinc-50">
            AI 小红书爆款教练
          </h1>
          <p className="mt-3 text-base text-zinc-500 sm:text-lg dark:text-zinc-400">
            {mode === "content" ? "上传内容，预测你的笔记爆款潜力" : "输入选题想法，评估爆款潜力"}
          </p>
        </div>

        {/* ---- 模式切换 + 示例填充 ---- */}
        <div className="mb-6 flex items-center gap-3">
          <div className="inline-flex rounded-xl bg-zinc-100 p-1 dark:bg-zinc-800">
            {(["content", "topic"] as const).map((m) => (
              <button
                key={m}
                onClick={() => switchMode(m)}
                className={`rounded-lg px-5 py-2 text-sm font-semibold transition-all ${
                  mode === m
                    ? "bg-white text-zinc-900 shadow-sm dark:bg-zinc-700 dark:text-zinc-50"
                    : "text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-300"
                }`}
              >
                {m === "content" ? "📄 内容优化" : "💡 选题分析"}
              </button>
            ))}
          </div>
          <button
            onClick={fillExample}
            className="inline-flex items-center gap-1.5 rounded-xl border border-dashed border-zinc-300 px-4 py-2 text-xs font-medium text-zinc-500 transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-600 dark:border-zinc-700 dark:text-zinc-400 dark:hover:border-red-800 dark:hover:bg-red-950/20 dark:hover:text-red-400"
          >
            <span>✨</span>
            试试示例
          </button>
        </div>

        {/* ---- 表单卡片 ---- */}
        <div className="w-full max-w-2xl rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8 dark:border-zinc-800 dark:bg-zinc-900">
          {/* 标题 / 选题输入 */}
          <div className="mb-5">
            <label className="mb-2 block text-sm font-semibold text-zinc-700 dark:text-zinc-300">
              {mode === "content" ? "📌 笔记标题" : "💡 选题想法"}
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                mode === "content"
                  ? "帮你的笔记起一个吸引人的标题..."
                  : "输入你的选题想法，比如：普通人如何用AI月入过万..."
              }
              maxLength={mode === "content" ? 40 : 200}
              className="w-full rounded-xl border border-zinc-300 bg-white px-4 py-3 text-sm text-zinc-900 outline-none transition-all placeholder:text-zinc-400 focus:border-red-400 focus:ring-2 focus:ring-red-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-red-500 dark:focus:ring-red-900/30"
            />
            <p className="mt-1.5 text-right text-xs text-zinc-400">
              {title.length}/{mode === "content" ? 40 : 200}
            </p>
          </div>

          {mode === "content" && (
            <>

          {/* 封面文案 */}
          <div className="mb-5">
            <label className="mb-2 block text-sm font-semibold text-zinc-700 dark:text-zinc-300">
              🎨 封面文案
            </label>
            <input
              type="text"
              value={coverText}
              onChange={(e) => setCoverText(e.target.value)}
              placeholder="封面上的文字，一句话抓住眼球..."
              maxLength={30}
              className="w-full rounded-xl border border-zinc-300 bg-white px-4 py-3 text-sm text-zinc-900 outline-none transition-all placeholder:text-zinc-400 focus:border-red-400 focus:ring-2 focus:ring-red-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-red-500 dark:focus:ring-red-900/30"
            />
            <p className="mt-1.5 text-right text-xs text-zinc-400">
              {coverText.length}/30
            </p>
          </div>

          {/* 正文 */}
          <div className="mb-6">
            <label className="mb-2 block text-sm font-semibold text-zinc-700 dark:text-zinc-300">
              ✍️ 笔记正文
            </label>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="在这里粘贴或撰写你的小红书笔记正文..."
              rows={6}
              maxLength={1000}
              className="w-full resize-none rounded-xl border border-zinc-300 bg-white px-4 py-3 text-sm leading-relaxed text-zinc-900 outline-none transition-all placeholder:text-zinc-400 focus:border-red-400 focus:ring-2 focus:ring-red-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-red-500 dark:focus:ring-red-900/30"
            />
            <p className="mt-1.5 text-right text-xs text-zinc-400">
              {content.length}/1000
            </p>
          </div>

          </>
          )}

          {/* 按钮区 */}
          <div className="flex gap-3">
            <button
              onClick={mode === "content" ? handleAnalyze : handleTopicAnalyze}
              disabled={!canAnalyze || isAnalyzing}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-red-500 to-rose-500 px-6 py-3.5 text-sm font-semibold text-white shadow-sm shadow-red-200 transition-all hover:from-red-600 hover:to-rose-600 hover:shadow-md hover:shadow-red-200 disabled:cursor-not-allowed disabled:opacity-50 dark:shadow-none"
            >
              {isAnalyzing ? (
                <>
                  <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  {mode === "content" ? "分析中..." : "评估中..."}
                </>
              ) : (
                <>{mode === "content" ? "🚀 立即分析" : "🔍 分析选题潜力"}</>
              )}
            </button>
            {(result || topicResult) && (
              <button
                onClick={handleReset}
                className="rounded-xl border border-zinc-300 px-5 py-3.5 text-sm font-medium text-zinc-600 transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800"
              >
                重新分析
              </button>
            )}
          </div>

          <p className="mt-4 text-center text-xs text-zinc-400">
            分析结果由 AI 生成，仅供参考
          </p>
        </div>

        {/* ---- 最近分析记录 ---- */}
        {history.length > 0 && !result && !topicResult && (
          <div className="mt-6 w-full max-w-2xl animate-[fadeIn_0.3s_ease-out]">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-semibold uppercase tracking-widest text-zinc-400">
                📋 最近分析记录
              </h3>
              <button
                onClick={clearHistory}
                className="text-[11px] text-zinc-400 hover:text-red-500 transition-colors"
              >
                清空记录
              </button>
            </div>
            <div className="space-y-2">
              {history.slice(0, 5).map((item) => (
                <button
                  key={item.id}
                  onClick={() => loadFromHistory(item)}
                  className="flex w-full items-center gap-3 rounded-xl border border-zinc-200 bg-white px-4 py-3 text-left transition-colors hover:border-zinc-300 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700 dark:hover:bg-zinc-800/50"
                >
                  <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                    item.score >= 80
                      ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400"
                      : item.score >= 50
                        ? "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
                        : "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                  }`}>
                    {item.score}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-zinc-700 dark:text-zinc-300">
                      {item.title}
                    </p>
                    <p className="truncate text-xs text-zinc-400">{item.summary}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-[11px] text-zinc-400">{item.time}</p>
                    <p className="text-[10px] text-zinc-400">
                      {item.mode === "content" ? "内容优化" : "选题分析"}
                    </p>
                  </div>
                </button>
              ))}
            </div>
            {history.length > 5 && (
              <p className="mt-2 text-center text-[11px] text-zinc-400">
                仅显示最近 5 条，共 {history.length} 条记录
              </p>
            )}
          </div>
        )}

        {/* ---- 错误提示 ---- */}
        {error && (
          <div className="mt-6 w-full max-w-2xl animate-[fadeIn_0.3s_ease-out] rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-900/30 dark:bg-red-950/20">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 text-sm">❌</span>
              <div className="flex-1">
                <p className="text-sm font-medium text-red-800 dark:text-red-300">
                  分析失败
                </p>
                <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                  {error}
                </p>
              </div>
              <button
                onClick={() => setError(null)}
                className="shrink-0 text-red-400 hover:text-red-600 dark:hover:text-red-300"
              >
                ✕
              </button>
            </div>
          </div>
        )}

        {/* ================================================================
            选题分析结果区
            ================================================================ */}
        {topicResult && (
          <div
            ref={resultRef}
            className="mt-8 w-full max-w-2xl animate-[fadeIn_0.5s_ease-out] space-y-4"
          >
            {/* 卡片：选题评分 */}
            <div className="rounded-2xl border border-zinc-200 bg-white p-6 sm:p-8 dark:border-zinc-800 dark:bg-zinc-900">
              <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-between">
                <div className="flex flex-col items-center sm:items-start">
                  <p className="text-xs font-semibold uppercase tracking-widest text-zinc-400">
                    爆款潜力
                  </p>
                  <div className="mt-2 flex items-baseline gap-1">
                    <span className="text-6xl font-extrabold tracking-tight text-zinc-900 dark:text-zinc-50">
                      {topicResult.potential}
                    </span>
                    <span className="text-lg text-zinc-400">/100</span>
                  </div>
                </div>
                <span className={`inline-flex items-center rounded-full px-4 py-1.5 text-sm font-semibold ${
                  topicResult.recommendation === "强烈推荐"
                    ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400"
                    : topicResult.recommendation === "可以尝试"
                      ? "bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
                      : "bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                }`}>
                  {topicResult.recommendation === "强烈推荐" ? "🟢" : topicResult.recommendation === "可以尝试" ? "🟡" : "🔴"}{" "}
                  {topicResult.recommendation}
                </span>
              </div>
            </div>

            {/* 卡片：爆点拆解 */}
            <div className="rounded-2xl border border-zinc-200 bg-white p-6 sm:p-8 dark:border-zinc-800 dark:bg-zinc-900">
              <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-zinc-800 dark:text-zinc-200">
                <span className="text-base">🔥</span>
                爆点拆解
              </h3>
              <div className="space-y-3">
                {topicResult.reasons.map((r, i) => (
                  <div
                    key={i}
                    className="flex items-start gap-3 rounded-lg border border-amber-100 bg-amber-50/40 px-4 py-3 dark:border-amber-900/20 dark:bg-amber-950/15"
                  >
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded bg-amber-100 text-[10px] font-bold text-amber-700 dark:bg-amber-900/40 dark:text-amber-400">
                      {i + 1}
                    </span>
                    <span className="text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
                      {r}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* 卡片：改写方向 */}
            <div className="rounded-2xl border border-zinc-200 bg-white p-6 sm:p-8 dark:border-zinc-800 dark:bg-zinc-900">
              <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-zinc-800 dark:text-zinc-200">
                <span className="text-base">💡</span>
                更容易爆的 3 个改写方向
              </h3>
              <div className="space-y-3">
                {topicResult.rewriteDirections.map((d, i) => (
                  <div
                    key={i}
                    className="flex items-start gap-3 rounded-lg bg-zinc-50/80 px-4 py-3 dark:bg-zinc-800/30"
                  >
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-xs font-bold text-zinc-500 shadow-sm dark:bg-zinc-700 dark:text-zinc-400">
                      {i + 1}
                    </span>
                    <span className="text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
                      {d}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* 卡片：标题模板 */}
            <div className="rounded-2xl border border-zinc-200 bg-white p-6 sm:p-8 dark:border-zinc-800 dark:bg-zinc-900">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-zinc-800 dark:text-zinc-200">
                  <span className="text-base">📝</span>
                  推荐标题模板
                </h3>
                <button
                  onClick={async () => {
                    await navigator.clipboard.writeText(topicResult.titleTemplates.join("\n"));
                    setCopied(true);
                    setTimeout(() => setCopied(false), 2000);
                  }}
                  className="flex items-center gap-1.5 rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-500 transition-colors hover:border-zinc-300 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-600 dark:hover:bg-zinc-800"
                >
                  {copied ? (
                    <>
                      <svg className="h-3.5 w-3.5 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                      </svg>
                      已复制
                    </>
                  ) : (
                    <>
                      <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15.666 3.888A2.25 2.25 0 0013.5 2.25h-3c-1.03 0-1.9.693-2.166 1.638m7.332 0c.055.194.084.4.084.612v0a.75.75 0 01-.75.75H9a.75.75 0 01-.75-.75v0c0-.212.03-.418.084-.612m7.332 0c.646.049 1.288.11 1.927.184 1.1.128 1.907 1.077 1.907 2.185V19.5a2.25 2.25 0 01-2.25 2.25H6.75A2.25 2.25 0 014.5 19.5V6.257c0-1.108.806-2.057 1.907-2.185a48.208 48.208 0 011.927-.184" />
                      </svg>
                      复制全部
                    </>
                  )}
                </button>
              </div>
              <div className="space-y-2">
                {topicResult.titleTemplates.map((t, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-3 rounded-lg bg-zinc-50/80 px-4 py-3 dark:bg-zinc-800/30"
                  >
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-red-100 text-[10px] font-bold text-red-600 dark:bg-red-900/40 dark:text-red-400">
                      {i + 1}
                    </span>
                    <span className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
                      {t}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ================================================================
            内容分析结果区
            ================================================================ */}
        {result && (
          <div ref={resultRef} className="mt-8 w-full max-w-2xl animate-[fadeIn_0.5s_ease-out]">
            <div className="rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">

              {/* ================================================================
                  Step 01 · 总评分（默认展开）
                  ================================================================ */}
              <AccordionSection step="01" title="总评分" defaultOpen>
                <div className="flex flex-col items-center gap-5 sm:flex-row">
                  {/* 大数字 */}
                  <div className="flex flex-col items-center">
                    <span className="text-5xl font-extrabold tracking-tight text-zinc-900 dark:text-zinc-50">
                      {result.score}
                    </span>
                    <span className="text-sm text-zinc-400">/ 100</span>
                  </div>

                  <div className="flex flex-1 flex-col items-center gap-3 sm:items-start">
                    <span className={`inline-flex items-center rounded-full px-3 py-0.5 text-xs font-semibold ${
                      result.levelColor === "green"
                        ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400"
                        : result.levelColor === "amber"
                          ? "bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
                          : "bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                    }`}>
                      {result.level === "高潜力" ? "🟢" : result.level === "中潜力" ? "🟡" : "🔴"}{" "}
                      {result.level}
                    </span>

                    {/* 三项子分条 */}
                    <div className="flex w-full gap-4">
                      {([
                        { label: "标题", s: result.titleScore, max: 40 },
                        { label: "内容", s: result.contentScore, max: 30 },
                        { label: "封面", s: result.coverScore, max: 30 },
                      ]).map((item) => (
                        <div key={item.label} className="flex-1 text-center">
                          <div className="text-lg font-bold text-zinc-800 dark:text-zinc-200">
                            {item.s}<span className="text-xs font-normal text-zinc-400">/{item.max}</span>
                          </div>
                          <div className="mt-1 h-1 rounded-full bg-zinc-100 dark:bg-zinc-700">
                            <div
                              className={`h-full rounded-full transition-all duration-700 ${
                                item.s / item.max >= 0.8 ? "bg-emerald-400" : item.s / item.max >= 0.5 ? "bg-amber-400" : "bg-red-400"
                              }`}
                              style={{ width: `${(item.s / item.max) * 100}%` }}
                            />
                          </div>
                          <div className="mt-0.5 text-[11px] text-zinc-400">{item.label}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </AccordionSection>

              {/* ================================================================
                  Step 02 · 一句话总结（默认展开）
                  ================================================================ */}
              {result.reasoning && (
                <AccordionSection step="02" title="一句话总结" defaultOpen>
                  <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                    {result.reasoning}
                  </p>
                </AccordionSection>
              )}

              {/* ================================================================
                  AI 教练核心建议（始终可见）
                  ================================================================ */}
              <div className="border-b border-zinc-100 px-6 py-4 dark:border-zinc-800">
                <div className="flex items-center gap-2 mb-3">
                  <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-red-100 text-xs dark:bg-red-900/30">🎯</span>
                  <span className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">AI 教练核心建议</span>
                </div>
                <div className="space-y-2">
                  {result.problems.slice(0, 2).map((p, i) => (
                    <div
                      key={i}
                      className="flex items-start gap-2.5 rounded-lg bg-red-50/40 px-3 py-2 dark:bg-red-950/15"
                    >
                      <span className="mt-0.5 shrink-0 text-xs">💡</span>
                      <span className="text-sm text-zinc-600 dark:text-zinc-400">{p.text}</span>
                    </div>
                  ))}
                  {result.titleTips[0] && (
                    <div className="flex items-start gap-2.5 rounded-lg bg-emerald-50/40 px-3 py-2 dark:bg-emerald-950/10">
                      <span className="mt-0.5 shrink-0 text-xs">✨</span>
                      <span className="text-sm text-zinc-600 dark:text-zinc-400">{result.titleTips[0]}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* ================================================================
                  Step 03 · 问题诊断（默认折叠）
                  ================================================================ */}
              <AccordionSection step="03" title="问题诊断">
                <div className="space-y-2">
                  {result.problems.map((p, i) => (
                    <div
                      key={i}
                      className="flex items-start gap-3 rounded-lg border border-red-100 bg-red-50/40 px-3 py-2.5 dark:border-red-900/20 dark:bg-red-950/15"
                    >
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded bg-red-100 text-[10px] font-bold text-red-600 dark:bg-red-900/40 dark:text-red-400">
                        {i + 1}
                      </span>
                      <span className="text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">{p.text}</span>
                    </div>
                  ))}
                </div>
              </AccordionSection>

              {/* ================================================================
                  Step 04 · 规则评分详情（默认折叠）
                  ================================================================ */}
              {result.ruleDetails.length > 0 && (
                <AccordionSection step="04" title="规则评分详情">
                  <div className="space-y-1.5">
                    {result.ruleDetails.map((d, i) => (
                      <div
                        key={i}
                        className={`flex items-center justify-between rounded-lg px-3 py-2 text-sm ${
                          d.passed
                            ? "bg-emerald-50/30 text-emerald-700 dark:bg-emerald-950/15 dark:text-emerald-400"
                            : "bg-red-50/30 text-red-700 dark:bg-red-950/15 dark:text-red-400"
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-xs">{d.passed ? "✅" : "❌"}</span>
                          <span>
                            {d.dimension === "title" ? "标题" : d.dimension === "content" ? "内容" : "封面"}
                            {" · "}
                            {d.rule}
                          </span>
                        </div>
                        <span className="text-xs font-medium">
                          {d.score}/{d.maxScore}
                        </span>
                      </div>
                    ))}
                  </div>
                </AccordionSection>
              )}

              {/* ================================================================
                  Step 05 · 优化建议（默认折叠）
                  ================================================================ */}
              <AccordionSection step="05" title="优化建议">
                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <p className="mb-2 text-xs font-semibold text-zinc-500">✨ 标题优化</p>
                    <ul className="space-y-1.5">
                      {result.titleTips.map((t, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm text-zinc-600 dark:text-zinc-400">
                          <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded bg-emerald-100 text-[10px] font-bold text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400">
                            {i + 1}
                          </span>
                          {t}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="mb-2 text-xs font-semibold text-zinc-500">🎨 封面优化</p>
                    <ul className="space-y-1.5">
                      {result.coverTips.map((t, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm text-zinc-600 dark:text-zinc-400">
                          <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded bg-blue-100 text-[10px] font-bold text-blue-600 dark:bg-blue-900/30 dark:text-blue-400">
                            {i + 1}
                          </span>
                          {t}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </AccordionSection>

              {/* ================================================================
                  Step 05b · 相似爆款案例参考（默认折叠）
                  ================================================================ */}
              {result.similarCases.length > 0 && (
                <AccordionSection step="📖" title="相似爆款案例参考">
                  <div className="space-y-3">
                    {result.similarCases.map((c) => (
                      <div
                        key={c.id}
                        className="rounded-xl border border-zinc-100 bg-zinc-50/50 p-4 dark:border-zinc-800 dark:bg-zinc-800/20"
                      >
                        {/* 标题 + 点赞 */}
                        <div className="mb-2 flex items-start justify-between gap-3">
                          <h4 className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">
                            {c.title}
                          </h4>
                          <span className="shrink-0 rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-medium text-red-600 dark:bg-red-900/30 dark:text-red-400">
                            ❤ {c.likesRange}
                          </span>
                        </div>

                        {/* 摘要 */}
                        <p className="mb-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                          {c.summary}
                        </p>

                        {/* 元信息 */}
                        <div className="flex flex-wrap items-center gap-2 text-[11px]">
                          <span className="rounded bg-zinc-100 px-2 py-0.5 text-zinc-500 dark:bg-zinc-700 dark:text-zinc-400">
                            🛠 {c.tool}
                          </span>
                          <span className="rounded bg-zinc-100 px-2 py-0.5 text-zinc-500 dark:bg-zinc-700 dark:text-zinc-400">
                            📂 {c.category}
                          </span>
                          {c.factors.slice(0, 3).map((f) => (
                            <span
                              key={f}
                              className="rounded bg-amber-50 px-2 py-0.5 text-amber-700 dark:bg-amber-900/20 dark:text-amber-400"
                            >
                              🔥 {f}
                            </span>
                          ))}
                        </div>

                        {/* 参考理由 */}
                        <div className="mt-3 rounded-lg bg-amber-50/50 px-3 py-2 dark:bg-amber-950/10">
                          <p className="text-xs text-amber-800 dark:text-amber-300">
                            💡 为什么推荐：{c.referenceReason}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </AccordionSection>
              )}

              {/* ================================================================
                  Step 06 · 标题优化（默认折叠）
                  ================================================================ */}
              {result.titleRewrite && (
                <AccordionSection step="06" title="标题优化">
                  <OptimizationBlock
                    label="标题优化"
                    original={title}
                    rewritten={result.titleRewrite}
                    details={result.ruleDetails.filter((d) => d.dimension === "title")}
                  />
                </AccordionSection>
              )}

              {/* ================================================================
                  Step 07 · 封面优化（默认折叠）
                  ================================================================ */}
              {result.coverRewrite && (
                <AccordionSection step="07" title="封面优化">
                  <OptimizationBlock
                    label="封面优化"
                    original={coverText}
                    rewritten={result.coverRewrite}
                    details={result.ruleDetails.filter((d) => d.dimension === "cover")}
                  />
                </AccordionSection>
              )}

              {/* ================================================================
                  Step 08 · 内容优化预览（默认折叠）
                  ================================================================ */}
              {result.contentRewrite && (
                <AccordionSection step="08" title="内容优化">
                  <div className="rounded-lg bg-zinc-50/60 p-4 dark:bg-zinc-800/30">
                    <div className="text-sm leading-7 text-zinc-700 dark:text-zinc-300">
                      {result.contentRewrite.split("\n").slice(0, 8).map((line, i) =>
                        line.trim() === "" ? (
                          <div key={i} className="h-2" />
                        ) : (
                          <p key={i} className="my-0.5">{line}</p>
                        )
                      )}
                      {result.contentRewrite.split("\n").length > 8 && (
                        <p className="mt-2 text-xs italic text-zinc-400">... 展开完整版查看全部</p>
                      )}
                    </div>
                  </div>
                </AccordionSection>
              )}

              {/* ================================================================
                  Step 09 · 优化前后对比（默认折叠）
                  ================================================================ */}
              <AccordionSection step="09" title="优化前后对比">
                {(() => {
                  const improvedRules = result.optimizedRuleDetails.filter(
                    (d, i) => d.passed && !(result.ruleDetails[i]?.passed)
                  );
                  const delta = result.optimizedScore - result.score;
                  const deltaPct = result.score > 0 ? Math.round((delta / result.score) * 100) : 0;

                  return (
                    <div className="space-y-4">
                      {/* 分数对比 */}
                      <div className="flex items-center gap-3">
                        <div className="flex-1 rounded-lg bg-zinc-50 px-4 py-3 text-center dark:bg-zinc-800/30">
                          <p className="text-[11px] text-zinc-400">优化前</p>
                          <p className="text-2xl font-bold text-zinc-400">{result.score}</p>
                          <p className="text-[11px] text-zinc-400">/100</p>
                          <div className="mt-2 flex justify-center gap-2 text-[10px] text-zinc-400">
                            <span>标题 {result.titleScore}/40</span>
                            <span>内容 {result.contentScore}/30</span>
                            <span>封面 {result.coverScore}/30</span>
                          </div>
                        </div>
                        <div className="flex flex-col items-center gap-0.5">
                          <svg className="h-5 w-5 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                          </svg>
                          <span className="text-xs font-bold text-emerald-600">
                            {delta >= 0 ? "+" : ""}{delta}
                          </span>
                          <span className="text-[10px] text-emerald-500">
                            {deltaPct >= 0 ? "+" : ""}{deltaPct}%
                          </span>
                        </div>
                        <div className="flex-1 rounded-lg bg-emerald-50/50 px-4 py-3 text-center dark:bg-emerald-950/15">
                          <p className="text-[11px] text-emerald-600 font-medium">优化后</p>
                          <p className="text-2xl font-bold text-emerald-600">{result.optimizedScore}</p>
                          <p className="text-[11px] text-emerald-600">/100</p>
                          <div className="mt-2 flex justify-center gap-2 text-[10px]">
                            <span className="text-emerald-600">标题 {result.optimizedTitleScore}/40</span>
                            <span className="text-emerald-600">内容 {result.optimizedContentScore}/30</span>
                            <span className="text-emerald-600">封面 {result.optimizedCoverScore}/30</span>
                          </div>
                        </div>
                      </div>

                      {/* 具体提升原因 */}
                      {improvedRules.length > 0 && (
                        <div className="rounded-lg bg-emerald-50/50 p-4 dark:bg-emerald-950/15">
                          <p className="mb-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                            📈 提升原因（规则引擎重新评分）
                          </p>
                          <div className="space-y-1.5">
                            {improvedRules.map((d) => (
                              <div
                                key={d.rule}
                                className="flex items-center gap-2 text-sm text-emerald-700 dark:text-emerald-400"
                              >
                                <span className="text-xs">✅</span>
                                <span>
                                  {d.dimension === "title" ? "标题" : d.dimension === "content" ? "内容" : "封面"}
                                  {" · "}
                                  {d.rule}
                                </span>
                                <span className="ml-auto text-xs text-emerald-500">
                                  {d.score}/{d.maxScore}
                                </span>
                              </div>
                            ))}
                          </div>
                          <p className="mt-2 text-[11px] text-zinc-500">
                            以上 {improvedRules.length} 条规则经 AI 改写后从未通过变为通过，由规则引擎重新评分验证
                          </p>
                        </div>
                      )}

                      {improvedRules.length === 0 && (
                        <p className="text-center text-xs text-zinc-400">
                          AI 改写后未触发新的规则命中（优化空间有限或改写方向需调整）
                        </p>
                      )}
                    </div>
                  );
                })()}
              </AccordionSection>

              {/* ================================================================
                  Step 10 · 完整优化版（默认折叠）
                  ================================================================ */}
              {result.contentRewrite && (
                <AccordionSection step="10" title="完整优化版">
                  <div className="space-y-4">
                    {result.titleRewrite && (
                      <div>
                        <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">📌 标题</p>
                        <p className="text-base font-bold text-zinc-900 dark:text-zinc-100">{result.titleRewrite}</p>
                      </div>
                    )}
                    {result.coverRewrite && (
                      <div>
                        <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">🎨 封面</p>
                        <p className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">{result.coverRewrite}</p>
                      </div>
                    )}
                    <div>
                      <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">✍️ 正文</p>
                      <div className="rounded-lg bg-zinc-50/60 p-4 dark:bg-zinc-800/30">
                        <div className="text-sm leading-7 text-zinc-700 dark:text-zinc-300">
                          {result.contentRewrite.split("\n").map((line, i) =>
                            line.trim() === "" ? (
                              <div key={i} className="h-3" />
                            ) : (
                              <p key={i} className="my-1">{line}</p>
                            )
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={async () => {
                          const parts: string[] = [];
                          if (result.titleRewrite) parts.push(`【标题】\n${result.titleRewrite}`);
                          if (result.coverRewrite) parts.push(`【封面】\n${result.coverRewrite}`);
                          if (result.contentRewrite) parts.push(`【正文】\n${result.contentRewrite}`);
                          await navigator.clipboard.writeText(parts.join("\n\n"));
                          setCopied(true);
                          setTimeout(() => setCopied(false), 2000);
                        }}
                        className="flex items-center gap-1.5 rounded-lg bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
                      >
                        {copied ? "✅ 已复制" : "📋 复制全部"}
                      </button>
                      <span className="text-[11px] text-zinc-400">可直接粘贴到小红书发布</span>
                    </div>
                  </div>
                </AccordionSection>
              )}

              {/* AI 免责声明 + 分享卡片生成器 */}
              <div className="border-t border-zinc-100 px-6 py-3 dark:border-zinc-800">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-[11px] text-zinc-400 shrink-0">
                    分析结果由 AI 生成，仅供参考
                  </p>

                  <div className="flex items-center gap-2">
                    {/* 卡片类型选择 */}
                    <select
                      value={cardType}
                      onChange={(e) => setCardType(e.target.value as typeof cardType)}
                      className="rounded-lg border border-zinc-200 bg-white px-2 py-1.5 text-[11px] text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-400"
                    >
                      <option value="compare">优化前后对比卡</option>
                      <option value="diagnosis" disabled>诊断卡（即将上线）</option>
                      <option value="ranking" disabled>选题排行榜卡（即将上线）</option>
                    </select>

                    <button
                      onClick={generateShareCard}
                      disabled={isGeneratingCard || !shareCardData}
                      className="flex items-center gap-1.5 rounded-lg bg-red-500 px-3 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-red-600 disabled:opacity-50"
                    >
                      {isGeneratingCard ? "生成中..." : "📸 生成分享卡片"}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ---- 隐藏的分享卡片渲染 ---- */}
        {shareCardData && (
          <ShareCard ref={shareCardRef} data={shareCardData} />
        )}

      </main>

      {/* ================================================================
          页脚
          ================================================================ */}
      <footer className="relative z-10 w-full border-t border-zinc-200/60 py-6 text-center text-xs text-zinc-400 dark:border-zinc-800/60 dark:text-zinc-500">
        Powered by Claude AI · 分析结果仅供创作参考
      </footer>

      {/* ================================================================
          右下角悬浮反馈按钮
          ================================================================ */}
      <a
        href="https://feishu.cn/share/base/form/shrcnTODO"
        target="_blank"
        rel="noopener noreferrer"
        className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-full bg-zinc-900 px-4 py-2.5 text-sm font-medium text-white shadow-lg transition-all hover:scale-105 hover:bg-zinc-800 hover:shadow-xl dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
        title="反馈建议"
      >
        <span className="text-base">💬</span>
        <span className="hidden sm:inline">反馈建议</span>
      </a>
    </div>
  );
}
