import { ArrowUpRight, Flag } from "lucide-react";

const paths = {
  github:
    "M12 .75a11.25 11.25 0 0 0-3.56 21.92c.56.1.77-.24.77-.54v-2.1c-3.13.69-3.79-1.33-3.79-1.33-.51-1.3-1.25-1.65-1.25-1.65-1.02-.69.08-.68.08-.68 1.13.08 1.72 1.16 1.72 1.16 1 1.72 2.64 1.22 3.28.93.1-.73.39-1.22.71-1.5-2.5-.29-5.12-1.25-5.12-5.56 0-1.23.44-2.23 1.16-3.02-.12-.28-.5-1.43.11-2.98 0 0 .95-.3 3.1 1.15a10.8 10.8 0 0 1 5.64 0c2.15-1.45 3.1-1.15 3.1-1.15.61 1.55.23 2.7.11 2.98.73.79 1.16 1.79 1.16 3.02 0 4.32-2.63 5.27-5.14 5.55.4.35.76 1.03.76 2.08v3.1c0 .3.2.65.77.54A11.25 11.25 0 0 0 12 .75Z",
  linkedin:
    "M20.5 2h-17A1.5 1.5 0 0 0 2 3.5v17A1.5 1.5 0 0 0 3.5 22h17a1.5 1.5 0 0 0 1.5-1.5v-17A1.5 1.5 0 0 0 20.5 2ZM8 19H5V9h3v10ZM6.5 7.8a1.7 1.7 0 1 1 0-3.4 1.7 1.7 0 0 1 0 3.4ZM19 19h-3v-5c0-1.26-.29-2.2-1.63-2.2-1.45 0-1.87 1.04-1.87 2.2v5h-3V9h2.9v1.36A3.4 3.4 0 0 1 15.37 9C17.9 9 19 10.56 19 13.11V19Z",
  telegram:
    "m21.9 3.4-3.3 17.3c-.25 1.22-.93 1.51-1.89.94l-5.12-3.77-2.47 2.38c-.27.27-.5.5-1.02.5l.36-5.21 9.42-8.52c.41-.36-.09-.56-.64-.2L5.6 14.15.6 12.57c-1.09-.34-1.11-1.09.22-1.61l19.57-7.55c.9-.34 1.69.21 1.51-.01Z",
};

export function SocialIcon({
  href,
  platform = false,
}: {
  href: string;
  platform?: boolean;
}) {
  const host = URL.parse(href)?.hostname.replace(/^www\./, "") ?? "";
  const path =
    host === "github.com"
      ? paths.github
      : /(^|\.)linkedin\.com$/.test(host)
        ? paths.linkedin
        : host === "t.me" || host === "telegram.org"
          ? paths.telegram
          : undefined;
  if (!path)
    return platform ? (
      <Flag size={15} aria-hidden />
    ) : (
      <ArrowUpRight size={15} aria-hidden />
    );
  return (
    <svg
      width={15}
      height={15}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d={path} />
    </svg>
  );
}
