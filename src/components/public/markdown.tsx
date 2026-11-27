"use client";
import Markdown from "react-markdown";
import gfm from "remark-gfm";
import highlight from "rehype-highlight";
import { urlSchema } from "@/lib/schema";

export function SafeMarkdown({ content }: { content: string }) {
  return (
    <div className="prose">
      <Markdown
        skipHtml
        remarkPlugins={[gfm]}
        rehypePlugins={[[highlight, { detect: false }]]}
        urlTransform={(value) =>
          urlSchema.safeParse(value).success ? value : ""
        }
      >
        {content}
      </Markdown>
    </div>
  );
}
