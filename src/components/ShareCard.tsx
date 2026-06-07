"use client";

import { forwardRef } from "react";

// ============================================================
// 类型
// ============================================================

export interface ShareCardData {
  /** 原标题 */
  originalTitle: string;
  /** 优化后标题 */
  optimizedTitle: string;
  /** 优化前分数 */
  beforeScore: number;
  /** 优化后分数 */
  afterScore: number;
  /** 优化前等级 */
  beforeLevel: string;
  /** 优化后等级 */
  afterLevel: string;
  /** 改善的因子 */
  improvedFactors: string[];
  /** 一句话总结 */
  summary: string;
}

// ============================================================
// 优化前后对比卡（小红书知识博主风格）
// ============================================================

export const ShareCard = forwardRef<HTMLDivElement, { data: ShareCardData }>(
  function ShareCard({ data }, ref) {
    const delta = data.afterScore - data.beforeScore;
    const deltaPct =
      data.beforeScore > 0
        ? Math.round((delta / data.beforeScore) * 100)
        : 0;

    return (
      <div
        ref={ref}
        className="fixed left-0 top-0 select-none"
        style={{ zIndex: -1, opacity: 0, pointerEvents: "none" }}
      >
        {/* 卡片容器 — 750×1000 适合小红书 3:4 比例 */}
        <div
          style={{
            width: 750,
            minHeight: 1000,
            fontFamily:
              "-apple-system, 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', 'Noto Sans SC', sans-serif",
            background: "#ffffff",
            position: "relative",
            overflow: "hidden",
          }}
        >
          {/* ================================================================
              顶部装饰
              ================================================================ */}
          <div
            style={{
              height: 8,
              background: "linear-gradient(90deg, #ef4444 0%, #f97316 50%, #f59e0b 100%)",
            }}
          />

          {/* ================================================================
              品牌头
              ================================================================ */}
          <div style={{ padding: "40px 48px 0" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                marginBottom: 4,
              }}
            >
              <span style={{ fontSize: 20 }}>🔥</span>
              <span
                style={{
                  fontSize: 16,
                  fontWeight: 700,
                  color: "#1f2937",
                  letterSpacing: 1,
                }}
              >
                AI 小红书爆款教练
              </span>
            </div>
            <div style={{ fontSize: 13, color: "#9ca3af", marginBottom: 32 }}>
              优化前后对比报告
            </div>

            {/* ================================================================
                分数对比区
                ================================================================ */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 32,
                padding: "32px 24px",
                background: "#fafafa",
                borderRadius: 20,
                marginBottom: 32,
              }}
            >
              {/* 优化前 */}
              <div style={{ textAlign: "center", flex: 1 }}>
                <div
                  style={{
                    fontSize: 11,
                    color: "#9ca3af",
                    fontWeight: 600,
                    letterSpacing: 2,
                    textTransform: "uppercase",
                    marginBottom: 8,
                  }}
                >
                  优化前
                </div>
                <div
                  style={{
                    fontSize: 56,
                    fontWeight: 800,
                    color: "#d1d5db",
                    lineHeight: 1,
                    marginBottom: 4,
                  }}
                >
                  {data.beforeScore}
                </div>
                <div style={{ fontSize: 12, color: "#d1d5db" }}>
                  /100 · {data.beforeLevel}
                </div>
              </div>

              {/* 箭头 */}
              <div style={{ textAlign: "center", flexShrink: 0 }}>
                <div
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: "50%",
                    background: "#ecfdf5",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    margin: "0 auto 4px",
                  }}
                >
                  <svg
                    width="22"
                    height="22"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#10b981"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                  </svg>
                </div>
                <div style={{ fontSize: 14, fontWeight: 700, color: "#10b981" }}>
                  +{delta}
                </div>
                <div style={{ fontSize: 11, color: "#6ee7b7" }}>
                  +{deltaPct}%
                </div>
              </div>

              {/* 优化后 */}
              <div style={{ textAlign: "center", flex: 1 }}>
                <div
                  style={{
                    fontSize: 11,
                    color: "#10b981",
                    fontWeight: 600,
                    letterSpacing: 2,
                    textTransform: "uppercase",
                    marginBottom: 8,
                  }}
                >
                  优化后
                </div>
                <div
                  style={{
                    fontSize: 56,
                    fontWeight: 800,
                    color: "#10b981",
                    lineHeight: 1,
                    marginBottom: 4,
                  }}
                >
                  {data.afterScore}
                </div>
                <div style={{ fontSize: 12, color: "#34d399" }}>
                  /100 · {data.afterLevel}
                </div>
              </div>
            </div>

            {/* ================================================================
                标题对比
                ================================================================ */}
            <div style={{ marginBottom: 28 }}>
              {/* 原标题 */}
              <div
                style={{
                  padding: "18px 20px",
                  background: "#fafafa",
                  borderRadius: 14,
                  marginBottom: 12,
                  position: "relative",
                }}
              >
                <div
                  style={{
                    fontSize: 10,
                    color: "#9ca3af",
                    fontWeight: 600,
                    letterSpacing: 1,
                    marginBottom: 6,
                  }}
                >
                  ❌ 原标题
                </div>
                <div
                  style={{
                    fontSize: 17,
                    fontWeight: 500,
                    color: "#9ca3af",
                    lineHeight: 1.5,
                    textDecoration: "line-through",
                    textDecorationColor: "#e5e7eb",
                  }}
                >
                  {data.originalTitle}
                </div>
              </div>

              {/* 优化后标题 */}
              <div
                style={{
                  padding: "18px 20px",
                  background: "linear-gradient(135deg, #fef2f2 0%, #fff7ed 100%)",
                  borderRadius: 14,
                  border: "2px solid #fecaca",
                  position: "relative",
                }}
              >
                <div
                  style={{
                    fontSize: 10,
                    color: "#ef4444",
                    fontWeight: 600,
                    letterSpacing: 1,
                    marginBottom: 6,
                  }}
                >
                  ✅ 优化后标题
                </div>
                <div
                  style={{
                    fontSize: 19,
                    fontWeight: 700,
                    color: "#1f2937",
                    lineHeight: 1.5,
                  }}
                >
                  {data.optimizedTitle}
                </div>
              </div>
            </div>

            {/* ================================================================
                提升因子
                ================================================================ */}
            {data.improvedFactors.length > 0 && (
              <div style={{ marginBottom: 28 }}>
                <div
                  style={{
                    fontSize: 11,
                    color: "#6b7280",
                    fontWeight: 600,
                    letterSpacing: 1,
                    marginBottom: 12,
                  }}
                >
                  📈 提升因子
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  {data.improvedFactors.map((f) => (
                    <div
                      key={f}
                      style={{
                        padding: "6px 14px",
                        background: "#ecfdf5",
                        borderRadius: 20,
                        fontSize: 13,
                        fontWeight: 500,
                        color: "#059669",
                      }}
                    >
                      ✓ {f}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ================================================================
                一句话总结
                ================================================================ */}
            {data.summary && (
              <div
                style={{
                  padding: "16px 20px",
                  background: "#fafafa",
                  borderRadius: 14,
                  marginBottom: 32,
                }}
              >
                <div
                  style={{
                    fontSize: 10,
                    color: "#9ca3af",
                    fontWeight: 600,
                    letterSpacing: 1,
                    marginBottom: 6,
                  }}
                >
                  🎯 AI 教练说
                </div>
                <div
                  style={{
                    fontSize: 14,
                    color: "#4b5563",
                    lineHeight: 1.7,
                  }}
                >
                  {data.summary}
                </div>
              </div>
            )}
          </div>

          {/* ================================================================
              底部
              ================================================================ */}
          <div
            style={{
              borderTop: "1px solid #f3f4f6",
              padding: "20px 48px",
              textAlign: "center",
            }}
          >
            <div style={{ fontSize: 11, color: "#d1d5db", marginBottom: 2 }}>
              AI 小红书爆款教练
            </div>
            <div style={{ fontSize: 10, color: "#e5e7eb" }}>
              让你的每一条笔记都有爆款基因
            </div>
          </div>
        </div>
      </div>
    );
  }
);
