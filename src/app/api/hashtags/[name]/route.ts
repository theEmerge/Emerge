import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { blockedUserIds } from "@/lib/blocks";
import { normalizeHashtag } from "@/lib/hashtagText";
import { gridInclude, shapeGridPost } from "@/lib/gridPost";

const PAGE = 30;

// Everything (photo posts AND reels) carrying one hashtag, newest first -
// the page you land on when you tap a #tag. Public posts only; blocked
// users are hidden both ways like everywhere else.
export async function GET(req: Request, { params }: { params: { name: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const me = session.user.id;

  const name = normalizeHashtag(decodeURIComponent(params.name));
  if (!name) return NextResponse.json({ error: "invalid_hashtag" }, { status: 400 });

  const raw = new URL(req.url).searchParams.get("cursor");
  const cursor = raw && !isNaN(Date.parse(raw)) ? new Date(raw) : null;

  const blocked = await blockedUserIds(me);
  const [followRow, postCount, rows] = await Promise.all([
    prisma.hashtagFollow.findFirst({ where: { userId: me, hashtag: { name } }, select: { id: true } }),
    prisma.postHashtag.count({ where: { hashtag: { name }, post: { communityId: null, userId: { notIn: blocked } } } }),
    prisma.post.findMany({
      where: {
        communityId: null,
        userId: { notIn: blocked },
        hashtags: { some: { hashtag: { name } } },
        ...(cursor ? { createdAt: { lt: cursor } } : {}),
      },
      orderBy: { createdAt: "desc" },
      take: PAGE + 1,
      include: gridInclude(me),
    }),
  ]);

  const page = rows.slice(0, PAGE);
  return NextResponse.json({
    name,
    following: !!followRow,
    postCount,
    posts: page.map((p) => shapeGridPost(p, me)),
    nextCursor: rows.length > PAGE ? page[page.length - 1].createdAt.toISOString() : null,
  });
}
