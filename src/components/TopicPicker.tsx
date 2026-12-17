"use client";
import { useCallback, useEffect, useState } from "react";
import { X } from "lucide-react";

type Tag = { name: string; postCount: number; following: boolean };

// "Customise your feed": search topics, see what's trending, follow or
// unfollow. State lives on the server; onChange tells the parent the
// followed list changed so it can refresh the feed.
export default function TopicPicker({ onClose, onChange }: { onClose: () => void; onChange: (following: string[]) => void }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Tag[]>([]);
  const [trending, setTrending] = useState<Tag[]>([]);
  const [following, setFollowing] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/hashtags")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d) return;
        setFollowing(d.following || []);
        setTrending(d.trending || []);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const q = query.trim().replace(/^#/, "");
    if (!q) {
      setResults([]);
      return;
    }
    const t = setTimeout(async () => {
      const res = await fetch(`/api/hashtags?q=${encodeURIComponent(q)}`);
      if (res.ok) setResults((await res.json()).tags || []);
    }, 250);
    return () => clearTimeout(t);
  }, [query]);

  const toggle = useCallback(
    async (name: string, isFollowing: boolean) => {
      setError(null);
      const res = await fetch(`/api/hashtags/${encodeURIComponent(name)}/follow`, { method: isFollowing ? "DELETE" : "POST" });
      if (!res.ok) {
        setError(res.status === 400 ? "You can follow up to 100 topics." : "Couldn't update that topic. Try again.");
        return;
      }
      const next = isFollowing ? following.filter((n) => n !== name) : [name, ...following.filter((n) => n !== name)];
      setFollowing(next);
      const patch = (list: Tag[]) => list.map((t) => (t.name === name ? { ...t, following: !isFollowing } : t));
      setResults(patch);
      setTrending(patch);
      onChange(next);
    },
    [following, onChange]
  );

  // Typing a brand-new topic that nobody has used yet is allowed too.
  const typed = query.trim().replace(/^#/, "").toLowerCase();
  const canCreate = typed.length > 0 && /^[\p{L}\p{N}\p{M}_]{1,50}$/u.test(typed) && /\p{L}/u.test(typed) && !results.some((r) => r.name === typed);

  const row = (t: Tag) => (
    <div key={t.name} className="ig-conversation-row" style={{ cursor: "default" }}>
      <div className="ig-conversation-info">
        <span className="ig-conversation-name">#{t.name}</span>
        <span className="ig-conversation-preview">{t.postCount} {t.postCount === 1 ? "post" : "posts"}</span>
      </div>
      <button className={"hd-follow-pill" + (t.following ? " hd-on" : "")} onClick={() => toggle(t.name, t.following)}>
        {t.following ? "Following" : "Follow"}
      </button>
    </div>
  );

  return (
    <div className="ig-search-overlay" onClick={onClose}>
      <div className="ig-search-panel" onClick={(e) => e.stopPropagation()}>
        <div className="ig-search-head">
          <span className="ig-modal-title">Your topics</span>
          <button onClick={onClose} aria-label="Close"><X size={18} /></button>
        </div>

        {following.length > 0 && (
          <div className="ig-selected-chips">
            {following.map((n) => (
              <button key={n} className="ig-selected-chip" onClick={() => toggle(n, true)} aria-label={`Unfollow #${n}`}>
                #{n} <X size={12} />
              </button>
            ))}
          </div>
        )}

        <div className="ig-search-head">
          <input autoFocus placeholder="Search or add a topic, e.g. travel" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        {error && <div className="ap-sugg-sub" style={{ padding: "8px 16px" }}>{error}</div>}

        <div className="ig-search-results">
          {query.trim() ? (
            <>
              {results.map(row)}
              {canCreate && row({ name: typed, postCount: 0, following: following.includes(typed) })}
            </>
          ) : (
            <>
              <div className="ap-sugg-sub" style={{ padding: "8px 16px" }}>Trending this week</div>
              {trending.length === 0 && <div className="ap-sugg-sub" style={{ padding: "8px 16px" }}>No trending topics yet. Search above to follow one.</div>}
              {trending.map(row)}
            </>
          )}
        </div>

        <div className="ig-group-create-row">
          <button className="ap-post-btn" onClick={onClose}>Done</button>
        </div>
      </div>
    </div>
  );
}
