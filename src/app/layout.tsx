import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: '就医助手 - 帮您整理就诊信息',
  description: '一个简单的就医助手工具，帮助您描述症状、获取就医参考、生成就诊沟通卡。',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="antialiased">{children}</body>
    </html>
  );
}
