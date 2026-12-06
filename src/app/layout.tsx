import type { Metadata, Viewport } from "next";
import { Chakra_Petch, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import "@/style.css";

const chakraPetch = Chakra_Petch({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  style: ["normal", "italic"],
  display: "swap",
  variable: "--font-chakra-petch",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  display: "swap",
  variable: "--font-space-grotesk",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-jetbrains-mono",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#090d18",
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
        url: "https://neuroexe.xiaoyuan.gg/og/neuro-swarm-hero.png",
        width: 1200,
        height: 630,
        alt: "Neuro-sama appearing inside the player's computer.",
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
        url: "https://neuroexe.xiaoyuan.gg/og/neuro-swarm-hero.png",
        width: 1200,
        height: 630,
        alt: "Neuro-sama appearing inside the player's computer.",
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
      className={`${chakraPetch.variable} ${spaceGrotesk.variable} ${jetbrainsMono.variable}`}
    >
      <body data-choice="none">{children}</body>
    </html>
  );
}
