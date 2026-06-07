"use client";

import { useState } from "react";

interface CaseForm {
  title: string;
  tool: string;
  category: string;
  hookType: string;
  factors: string[];
  summary: string;
  referenceReason: string;
}

const TOOLS = ["Claude", "ChatGPT", "Cursor", "Gemini", "Perplexity"];
const CATEGORIES = ["工具教程", "工具对比", "工具测评", "AI学习", "AI效率", "工作流"];
const HOOK_TYPES = ["数字", "结果承诺", "冲突感", "人群锁定"];
const FACTOR_OPTIONS = ["数字强化", "结果承诺", "冲突感", "人群锁定", "开头钩子", "结构化内容", "结果表达"];

const EMPTY_FORM: CaseForm = {
  title: "",
  tool: "Claude",
  category: "工具教程",
  hookType: "数字",
  factors: [],
  summary: "",
  referenceReason: "",
};

export default function AdminCasesPage() {
  const [form, setForm] = useState<CaseForm>({ ...EMPTY_FORM });
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  async function handleAnalyze() {
    if (!form.title.trim()) return;
    setIsAnalyzing(true);
    setMessage(null);

    try {
      const res = await fetch("/api/admin/cases", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: form.title, action: "analyze" }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error);

      const d = json.data;
      setForm((prev) => ({
        ...prev,
        tool: d.tool || prev.tool,
        category: d.category || prev.category,
        hookType: d.hookType || prev.hookType,
        factors: Array.isArray(d.factors) ? d.factors : prev.factors,
        summary: d.summary || prev.summary,
        referenceReason: d.referenceReason || prev.referenceReason,
      }));
      setMessage({ type: "success", text: "AI 分析完成，请确认后保存" });
    } catch (err) {
      setMessage({ type: "error", text: err instanceof Error ? err.message : "分析失败" });
    } finally {
      setIsAnalyzing(false);
    }
  }

  async function handleSave() {
    if (!form.title.trim()) return;
    setIsSaving(true);
    setMessage(null);

    try {
      const res = await fetch("/api/admin/cases", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, action: "save" }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error);

      setMessage({ type: "success", text: "案例已保存到 cases.json" });
      setForm({ ...EMPTY_FORM });
    } catch (err) {
      setMessage({ type: "error", text: err instanceof Error ? err.message : "保存失败" });
    } finally {
      setIsSaving(false);
    }
  }

  function toggleFactor(f: string) {
    setForm((prev) => ({
      ...prev,
      factors: prev.factors.includes(f)
        ? prev.factors.filter((x) => x !== f)
        : [...prev.factors, f],
    }));
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      {/* Header */}
      <header className="flex h-14 items-center border-b border-zinc-200 bg-white px-6 dark:border-zinc-800 dark:bg-zinc-900">
        <a href="/" className="text-sm text-zinc-500 hover:text-zinc-700 dark:text-zinc-400">
          ← 返回首页
        </a>
        <span className="mx-3 text-zinc-300 dark:text-zinc-600">|</span>
        <span className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">
          案例录入工具
        </span>
      </header>

      <main className="mx-auto max-w-2xl px-4 py-10">
        <h1 className="mb-2 text-2xl font-bold text-zinc-900 dark:text-zinc-50">
          📝 新增爆款案例
        </h1>
        <p className="mb-8 text-sm text-zinc-500">
          输入标题 → AI 分析 → 确认 → 保存到案例库
        </p>

        {/* 消息 */}
        {message && (
          <div
            className={`mb-6 rounded-xl p-4 text-sm ${
              message.type === "success"
                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/20 dark:text-emerald-400"
                : "bg-red-50 text-red-700 dark:bg-red-950/20 dark:text-red-400"
            }`}
          >
            {message.text}
          </div>
        )}

        {/* 表单 */}
        <div className="space-y-5 rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
          {/* 标题 */}
          <div>
            <label className="mb-2 block text-sm font-semibold text-zinc-700 dark:text-zinc-300">
              爆款标题
            </label>
            <textarea
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="粘贴小红书爆款标题，如：为什么我放弃ChatGPT改用Claude"
              rows={2}
              className="w-full rounded-xl border border-zinc-300 bg-white px-4 py-3 text-sm outline-none transition-all placeholder:text-zinc-400 focus:border-red-400 focus:ring-2 focus:ring-red-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
            />
          </div>

          {/* 分析按钮 */}
          <button
            onClick={handleAnalyze}
            disabled={!form.title.trim() || isAnalyzing}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-zinc-900 py-3 text-sm font-semibold text-white transition-colors hover:bg-zinc-800 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            {isAnalyzing ? (
              <>
                <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                AI 分析中...
              </>
            ) : (
              <>🔍 AI 分析</>
            )}
          </button>

          <hr className="border-zinc-100 dark:border-zinc-800" />

          {/* AI 生成的字段 */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-zinc-500">工具</label>
              <select
                value={form.tool}
                onChange={(e) => setForm({ ...form, tool: e.target.value })}
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
              >
                {TOOLS.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-zinc-500">类别</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-zinc-500">钩子类型</label>
              <select
                value={form.hookType}
                onChange={(e) => setForm({ ...form, hookType: e.target.value })}
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
              >
                {HOOK_TYPES.map((h) => (
                  <option key={h} value={h}>{h}</option>
                ))}
              </select>
            </div>
          </div>

          {/* 因子 */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-zinc-500">爆款因子</label>
            <div className="flex flex-wrap gap-2">
              {FACTOR_OPTIONS.map((f) => (
                <button
                  key={f}
                  onClick={() => toggleFactor(f)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                    form.factors.includes(f)
                      ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                      : "bg-zinc-100 text-zinc-500 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-400"
                  }`}
                >
                  {form.factors.includes(f) ? "✓ " : "+ "}{f}
                </button>
              ))}
            </div>
          </div>

          {/* 摘要 */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-zinc-500">
              案例摘要（summary）
            </label>
            <textarea
              value={form.summary}
              onChange={(e) => setForm({ ...form, summary: e.target.value })}
              rows={2}
              placeholder="一句话描述内容和爆款原因"
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
            />
          </div>

          {/* 推荐理由 */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-zinc-500">
              推荐理由（referenceReason）
            </label>
            <input
              value={form.referenceReason}
              onChange={(e) => setForm({ ...form, referenceReason: e.target.value })}
              placeholder="从内容策略角度说明为什么推荐"
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
            />
          </div>

          {/* 保存按钮 */}
          <button
            onClick={handleSave}
            disabled={!form.title.trim() || isSaving || !form.summary.trim()}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-red-500 to-rose-500 py-3 text-sm font-semibold text-white transition-all hover:from-red-600 hover:to-rose-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSaving ? "保存中..." : "💾 保存到案例库"}
          </button>
        </div>
      </main>
    </div>
  );
}
