import { prisma } from "./prisma";
import { extractHashtags, normalizeHashtag, MAX_HASHTAGS_PER_POST } from "./hashtagText";

export { extractHashtags, normalizeHashtag, MAX_HASHTAGS_PER_POST };

// Create-or-find a hashtag row. Two people posting the same brand-new tag
// at the same moment can race on the unique name, so fall back to a read.
async function ensureHashtag(name: string): Promise<{ id: string; name: string }> {
  try {
    return await prisma.hashtag.upsert({
      where: { name },
      update: {},
      create: { name },
      select: { id: true, name: true },
    });
  } catch {
    const row = await prisma.hashtag.findUnique({ where: { name }, select: { id: true, name: true } });
    if (!row) throw new Error("hashtag_unavailable");
    return row;
  }
}

// Attach hashtags to a freshly created post. `names` are the tags parsed
// from the caption plus any the composer sent explicitly; they are
// normalised, de-duplicated and capped here, so callers can pass raw input.
export async function attachHashtags(postId: string, names: unknown[]): Promise<string[]> {
  const clean: string[] = [];
  for (const n of names) {
    if (typeof n !== "string") continue;
    const name = normalizeHashtag(n);
    if (name && !clean.includes(name)) clean.push(name);
    if (clean.length >= MAX_HASHTAGS_PER_POST) break;
  }
  if (clean.length === 0) return [];
  const rows = await Promise.all(clean.map(ensureHashtag));
  await prisma.postHashtag.createMany({
    data: rows.map((r) => ({ postId, hashtagId: r.id })),
    skipDuplicates: true,
  });
  return rows.map((r) => r.name);
}

// Posts reachable by anyone (not community-only) - the only posts that may
// be surfaced through a hashtag, since community posts are members-only.
export const publicPostWhere = { communityId: null } as const;
