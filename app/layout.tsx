import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "지시어 관제실 | 앞뒤 내용 탐험 활동",
  description: "가리키는 말의 앞뒤 내용을 보고 뜻을 분명하게 하는 초등 활동",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
