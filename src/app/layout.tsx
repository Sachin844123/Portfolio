import type { Metadata } from "next";
import { headers } from "next/headers";
import { Plexus } from "@/components/public/plexus";
import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  ),
  title: {
    default: "Sachin Singh | Cybersecurity Portfolio",
    template: "%s | Sachin Singh",
  },
  description:
    "Cybersecurity practice, security engineering projects, and CTF competition work by Sachin Singh.",
};
const theme =
  'try{const t=localStorage.getItem("ss-theme")||"system";document.documentElement.dataset.theme=t==="system"?(matchMedia("(prefers-color-scheme: light)").matches?"light":"dark"):t}catch{}';

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head>
        <script nonce={nonce} dangerouslySetInnerHTML={{ __html: theme }} />
      </head>
      {/* Browser extensions can add attributes to body before React hydrates. */}
      <body suppressHydrationWarning>
        <Plexus />
        {children}
      </body>
    </html>
  );
}
