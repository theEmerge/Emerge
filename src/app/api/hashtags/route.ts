import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { normalizeHashtag } from "@/lib/hashtagText";

const TRENDING_DAYS = 7;

// GET /api/hashtags
//   ?q=tra   -> autocomplete: tags starting with "tra", most-used first
//   (no q)   -> { following: [...], trending: [...] } for the topic picker
// Every tag carries `following` so the UI can show Follow / Following.
export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const userId = session.user.id;

  const follows = await prisma.hashtagFollow.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    select: { hashtag: { select: { name: true } } },
  });
  const followingNames = follows.map((f) => f.hashtag.name);
  const followingSet = new Set(followingNames);

  const q = new URL(req.url).searchParams.get("q");
  if (q !== null) {
    const prefix = normalizeHashtag(q.replace(/\s+/g, "")) ?? "";
    if (!prefix) return NextResponse.json({ tags: [] });
    const rows = await prisma.hashtag.findMany({
      where: { name: { startsWith: prefix } },
      orderBy: { posts: { _count: "desc" } },
      take: 8,
      select: { name: true, _count: { select: { posts: true } } },
    });
    return NextResponse.json({
      tags: rows.map((r) => ({ name: r.name, postCount: r._count.posts, following: followingSet.has(r.name) })),
    });
  }

  // Trending = most-used over the last week, public posts only (community
  // posts are members-only, so they don't count toward a public topic).
  const since = new Date(Date.now() - TRENDING_DAYS * 24 * 60 * 60 * 1000);
  const grouped = await prisma.postHashtag.groupBy({
    by: ["hashtagId"],
    where: { createdAt: { gte: since }, post: { communityId: null } },
    _count: { hashtagId: true },
    orderBy: { _count: { hashtagId: "desc" } },
    take: 12,
  });
  const names = grouped.length
    ? await prisma.hashtag.findMany({ where: { id: { in: grouped.map((g) => g.hashtagId) } }, select: { id: true, name: true } })
    : [];
  const nameById = new Map(names.map((n) => [n.id, n.name]));
  const trending = grouped
    .map((g) => ({ name: nameById.get(g.hashtagId) ?? "", postCount: g._count.hashtagId, following: false }))
    .filter((t) => t.name)
    .map((t) => ({ ...t, following: followingSet.has(t.name) }));

  return NextResponse.json({ following: followingNames, trending });
}
