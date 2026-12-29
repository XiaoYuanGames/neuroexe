import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "@/style.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-jakarta",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-jetbrains-mono",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0a0a0c",
};

export const metadata: Metadata = {
  metadataBase: new URL("https://neuroexe.xiaoyuan.gg"),
  title: "NEURO.EXE — Unknown file detected",
  description:
    "NEURO.EXE — Neuro is lost inside the network. An unofficial metagame for The Swarm. Unofficial fan work, coming soon.",
  alternates: {
    canonical: "https://neuroexe.xiaoyuan.gg/",
  },
  icons: {
    icon: "/assets/neuro-exe-icon.svg",
  },
  openGraph: {
    type: "website",
    siteName: "XiaoYuan Games",
    title: "NEURO.EXE — Unknown file detected",
    description:
      "Neuro is lost inside the network. An unofficial metagame for The Swarm. Coming soon.",
    url: "https://neuroexe.xiaoyuan.gg/",
    images: [
      {
        url: "https://neuroexe.xiaoyuan.gg/og/neuro-swarm-hero.svg",
        width: 1200,
        height: 630,
        alt: "NEURO.EXE — Unknown file detected",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    site: "@XiaoYuanGames",
    title: "NEURO.EXE — Unknown file detected",
    description:
      "Neuro is lost inside the network. An unofficial metagame for The Swarm. Coming soon.",
    images: [
      {
        url: "https://neuroexe.xiaoyuan.gg/og/neuro-swarm-hero.svg",
        width: 1200,
        height: 630,
        alt: "NEURO.EXE — Unknown file detected",
      },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${jakarta.variable} ${jetbrainsMono.variable}`}
    >
      <body data-choice="none">{children}</body>
    </html>
  );
}
