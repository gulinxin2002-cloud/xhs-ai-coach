import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "小红书 AI 爆款教练 | 你的智能内容创作助手",
  description:
    "基于 Claude AI 的小红书内容创作教练，帮你写标题、创作正文、设计封面、选择标签，轻松打造爆款笔记。",
  keywords: ["小红书", "AI", "内容创作", "爆款笔记", "标题优化", "小红书教练"],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" className="h-full antialiased">
      <body className="h-full">{children}</body>
    </html>
  );
}
