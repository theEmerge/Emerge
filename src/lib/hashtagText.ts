// Client-safe hashtag parsing (no database import) - used by the API when a
// post is created AND by the UI to turn #tags in captions into links.
//
// Rules: a tag is "#" followed by 1-50 letters/digits/underscores (any
// language), must contain at least one letter (so "#1" or "#2024" is not a
// tag), and must not be glued to a preceding word character ("a#b", "&#39;").
// Stored lowercase, so #Travel and #travel are the same topic.

export const MAX_HASHTAGS_PER_POST = 10;

const TAG_RE = /(^|[^\p{L}\p{N}\p{M}_&#])#([\p{L}\p{N}\p{M}_]{1,50})(?![\p{L}\p{N}\p{M}_])/gu;

export function normalizeHashtag(raw: string): string | null {
  const name = raw.trim().replace(/^#/, "").normalize("NFC").toLowerCase();
  if (!/^[\p{L}\p{N}\p{M}_]{1,50}$/u.test(name)) return null;
  if (!/\p{L}/u.test(name)) return null;
  return name;
}

export function extractHashtags(text: string | null | undefined): string[] {
  if (!text) return [];
  const out: string[] = [];
  for (const m of text.matchAll(TAG_RE)) {
    const name = normalizeHashtag(m[2]);
    if (name && !out.includes(name)) out.push(name);
    if (out.length >= MAX_HASHTAGS_PER_POST) break;
  }
  return out;
}

export type TextPart = { type: "text"; value: string } | { type: "tag"; value: string; tag: string };

// Splits a caption into plain-text and hashtag parts, in order, so the UI
// can render each hashtag as a link without touching the surrounding text.
export function splitHashtags(text: string): TextPart[] {
  const parts: TextPart[] = [];
  let last = 0;
  for (const m of text.matchAll(TAG_RE)) {
    const tag = normalizeHashtag(m[2]);
    if (!tag) continue;
    const start = (m.index ?? 0) + m[1].length; // position of the "#"
    if (start > last) parts.push({ type: "text", value: text.slice(last, start) });
    parts.push({ type: "tag", value: "#" + m[2], tag });
    last = start + 1 + m[2].length;
  }
  if (last < text.length) parts.push({ type: "text", value: text.slice(last) });
  return parts;
}
