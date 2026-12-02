import type { Metadata } from "next";
import "./globals.css";
import AppShell from "@/components/AppShell";

export const metadata: Metadata = {
  title: "IntelliMind AI — Your Knowledge. Your AI.",
  description:
    "A local, private AI knowledge assistant. Upload documents and ask questions with retrieval-augmented generation.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="app-bg antialiased">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
