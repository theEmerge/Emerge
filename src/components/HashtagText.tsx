"use client";
import Link from "next/link";
import { splitHashtags } from "@/lib/hashtagText";

// Renders a caption with each #hashtag as a link to its tag page. Plain
// text is untouched, so captions with no hashtags render exactly as before.
export default function HashtagText({ text }: { text: string }) {
  const parts = splitHashtags(text);
  if (!parts.some((p) => p.type === "tag")) return <>{text}</>;
  return (
    <>
      {parts.map((p, i) =>
        p.type === "tag" ? (
          <Link key={i} href={`/tags/${encodeURIComponent(p.tag)}`} className="emect-hashtag" onClick={(e) => e.stopPropagation()}>
            {p.value}
          </Link>
        ) : (
          <span key={i}>{p.value}</span>
        )
      )}
    </>
  );
}
