import { SiteChrome } from "@/components/public/chrome";
export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <SiteChrome>{children}</SiteChrome>;
}
