"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import AppShell from "./AppShell";
import PostGrid, { GridPost } from "./PostGrid";
import { GridSkeleton } from "./Skeletons";

// Everything carrying one #hashtag, newest first, with a Follow button.
export default function TagPage({ name }: { name: string }) {
  const [posts, setPosts] = useState<GridPost[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [following, setFollowing] = useState(false);
  const [postCount, setPostCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/hashtags/${encodeURIComponent(name)}`)
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json();
      })
      .then((d) => {
        setPosts(d.posts || []);
        setCursor(d.nextCursor ?? null);
        setFollowing(!!d.following);
        setPostCount(d.postCount || 0);
      })
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, [name]);

  async function more() {
    if (!cursor) return;
    setLoadingMore(true);
    try {
      const d = await (await fetch(`/api/hashtags/${encodeURIComponent(name)}?cursor=${encodeURIComponent(cursor)}`)).json();
      setPosts((prev) => [...prev, ...(d.posts || [])]);
      setCursor(d.nextCursor ?? null);
    } finally {
      setLoadingMore(false);
    }
  }

  async function toggleFollow() {
    if (busy) return;
    setBusy(true);
    const was = following;
    setFollowing(!was);
    const res = await fetch(`/api/hashtags/${encodeURIComponent(name)}/follow`, { method: was ? "DELETE" : "POST" });
    if (!res.ok) setFollowing(was);
    setBusy(false);
  }

  const patch = useCallback((id: string, p: Partial<GridPost>) => {
    setPosts((prev) => prev.map((x) => (x.id === id ? { ...x, ...p } : x)));
  }, []);

  return (
    <AppShell active="discover">
      <div className="ap-shell ig-page-narrow">
        <Link href="/discover" className="ig-page-sub" style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
          <ChevronLeft size={16} /> Discover
        </Link>
        <div className="feed-greeting">
          <div>
            <p className="eyebrow">Topic</p>
            <h1>#{name}</h1>
          </div>
          <button className={"hd-follow-pill" + (following ? " hd-on" : "")} onClick={toggleFollow} disabled={busy}>
            {following ? "Following" : "Follow"}
          </button>
        </div>
        {!loading && !error && <p className="ig-page-sub">{postCount} {postCount === 1 ? "post" : "posts"}</p>}

        {loading && <GridSkeleton />}
        {error && <div className="ap-loading">Couldn't load this topic. Try again.</div>}
        {!loading && !error && posts.length === 0 && (
          <div className="ap-loading">Nothing here yet. Follow the topic and posts will show up in your feed as people use it.</div>
        )}
        <PostGrid posts={posts} onPatch={patch} />
        {cursor && (
          <button className="ap-load-more" onClick={more} disabled={loadingMore}>
            {loadingMore ? "Loading…" : "Load more"}
          </button>
        )}
      </div>
    </AppShell>
  );
}
