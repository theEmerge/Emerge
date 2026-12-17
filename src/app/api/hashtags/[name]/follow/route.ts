import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { normalizeHashtag } from "@/lib/hashtagText";

const MAX_FOLLOWED_TAGS = 100;

async function parse(params: { name: string }) {
  const session = await getServerSession(authOptions);
  if (!session) return { error: NextResponse.json({ error: "unauthorized" }, { status: 401 }) };
  const name = normalizeHashtag(decodeURIComponent(params.name));
  if (!name) return { error: NextResponse.json({ error: "invalid_hashtag" }, { status: 400 }) };
  return { userId: session.user.id, name };
}

// POST = follow. The tag row is created on demand, so someone can follow a
// topic before anybody has posted in it.
export async function POST(_req: Request, { params }: { params: { name: string } }) {
  const r = await parse(params);
  if ("error" in r) return r.error;

  const existing = await prisma.hashtagFollow.count({ where: { userId: r.userId } });
  if (existing >= MAX_FOLLOWED_TAGS) {
    return NextResponse.json({ error: "too_many_hashtags" }, { status: 400 });
  }
  const tag = await prisma.hashtag.upsert({ where: { name: r.name }, update: {}, create: { name: r.name }, select: { id: true } });
  await prisma.hashtagFollow.createMany({ data: [{ userId: r.userId, hashtagId: tag.id }], skipDuplicates: true });
  return NextResponse.json({ name: r.name, following: true });
}

export async function DELETE(_req: Request, { params }: { params: { name: string } }) {
  const r = await parse(params);
  if ("error" in r) return r.error;
  await prisma.hashtagFollow.deleteMany({ where: { userId: r.userId, hashtag: { name: r.name } } });
  return NextResponse.json({ name: r.name, following: false });
}
