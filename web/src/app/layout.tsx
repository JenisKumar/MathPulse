import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Nav } from "@/components/Nav";
import { bundle } from "@/lib/data";
import "./globals.css";

export const metadata: Metadata = {
  title: "MathPulse: how mathematicians react to AI-generated research mathematics",
  description:
    "Evidence-based read of commentary on OpenAI's 722 AI-generated manuscripts and Levent Alpöge's (G)RH claim, weighted by credibility.",
};

const themeScript = `try{if(localStorage.getItem('theme')==='dark'||(!localStorage.getItem('theme')&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.add('dark')}catch(e){}`;

export default function RootLayout({ children }: { children: ReactNode }) {
  const b = bundle();
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-screen">
        <Nav />
        <main className="mx-auto max-w-7xl px-4 py-8">{children}</main>
        <footer className="border-t border-border py-6 text-center text-xs text-muted-foreground">
          MathPulse · HCLTech AI Hackathon, IIT Jodhpur · bundle schema v{b.schema_version} · generated{" "}
          {b.generated_at.replace("T", " ").replace("+00:00", " UTC")} · {b.stats.sources} sources, {b.stats.voices} voices,{" "}
          {b.stats.claims} verified quotes · fully static, zero network calls
        </footer>
      </body>
    </html>
  );
}
