"use client";
/* eslint-disable @next/next/no-img-element */

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useAuth } from "@/lib/auth/AuthContext";
import { apiFetch } from "@/lib/client/api";
import { dayKey, entryImages, localParts, toDate, type MemoryGroup, type Memories } from "@/lib/entries/shared";
import EntryListSheet from "./EntryListSheet";
import ImageViewer, { type ViewerImage } from "./ImageViewer";
import { DotsIcon, MoonIcon } from "./ui/Icons";
import type { Entry } from "@/types";

export function yearsAgoLabel(n: number) {
  return n === 1 ? "1 year ago" : `${n} years ago`;
}

function memoryDate(entry: Entry) {
  const d = toDate(entry.createdAt);
  return d ? d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", year: "numeric" }) : "";
}

function snippet(entry: Entry) {
  return (entry.improvedText || entry.rawText || entry.summary || entry.imageDescription || "").trim();
}

const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

function MemoryPostCard({
  entry,
  yearsAgo,
  onOpenSheet,
  onOpenImage,
}: {
  entry: Entry;
  yearsAgo: number;
  onOpenSheet: () => void;
  onOpenImage: (index: number) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [canExpand, setCanExpand] = useState(false);
  const textRef = useRef<HTMLParagraphElement>(null);

  const images = entryImages(entry);
  const text = snippet(entry);
  const dateText = memoryDate(entry);

  // Detect true visual clamping so "more" appears only when text overflows.
  useIsomorphicLayoutEffect(() => {
    const el = textRef.current;
    if (!el || expanded) return;
    const measure = () => {
      setCanExpand(el.scrollHeight > el.clientHeight + 1);
    };
    measure();
    if (typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(measure);
      ro.observe(el);
      return () => ro.disconnect();
    }
  }, [text, expanded]);

  return (
    <article className="snap-start shrink-0 w-[236px] sm:w-[256px] rounded-2xl bg-white/95 border border-white shadow-sm overflow-hidden flex flex-col">
      {/* Compact Instagram-style post header */}
      <header className="flex items-center justify-between gap-2 px-3 py-2 border-b border-slate-100/80">
        <button
          type="button"
          onClick={onOpenSheet}
          className="min-w-0 text-left flex-1 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400"
        >
          <span className="block text-xs font-semibold text-purple-600 leading-tight">
            {yearsAgoLabel(yearsAgo)}
          </span>
          <time className="block text-[11px] text-slate-400 leading-tight truncate mt-0.5">
            {dateText}
          </time>
        </button>
        <button
          type="button"
          onClick={onOpenSheet}
          className="h-8 w-8 -mr-1.5 shrink-0 grid place-items-center rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100/80 transition-colors"
          aria-label={`Open full memory from ${dateText || yearsAgoLabel(yearsAgo)}`}
          title="View full memory"
        >
          <DotsIcon size={16} />
        </button>
      </header>

      {/* Instagram-style full-width photo */}
      {images.length > 0 && (
        <button
          type="button"
          onClick={() => onOpenImage(0)}
          className="relative w-full aspect-[4/3] bg-gradient-to-br from-teal-50 via-purple-50 to-pink-50 overflow-hidden group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-purple-500"
          aria-label={`View photo${images.length > 1 ? ` (1 of ${images.length})` : ""}`}
        >
          <img
            src={images[0].url}
            alt={images[0].description || entry.imageDescription || "Memory photo"}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
          {images.length > 1 && (
            <span className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-slate-900/65 text-white text-[10px] font-semibold tabular-nums backdrop-blur-sm">
              1 / {images.length}
            </span>
          )}
        </button>
      )}

      {/* Caption underneath the photo (expandable when long) */}
      <div className="px-3 py-2.5 flex flex-col">
        {entry.type === "url" && entry.urlTitle && (
          <p className="text-xs font-semibold text-purple-700 truncate mb-1">
            {entry.urlTitle}
          </p>
        )}

        <p
          ref={textRef}
          className={`text-[13px] leading-relaxed text-slate-700 whitespace-pre-wrap break-words ${
            expanded ? "" : images.length > 0 ? "line-clamp-3" : "line-clamp-4"
          }`}
        >
          {text || "A moment you saved"}
        </p>

        {expanded && entry.tags && entry.tags.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1">
            {entry.tags.slice(0, 4).map((tag) => (
              <span
                key={tag}
                className="text-[11px] px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-100"
              >
                #{tag}
              </span>
            ))}
          </div>
        )}

        {(canExpand || expanded) && (
          <div className="mt-1 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              aria-expanded={expanded}
              className="text-xs font-semibold text-purple-600 hover:text-purple-700 py-1 pr-2 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400"
            >
              {expanded ? "Show less" : "more"}
            </button>
            {expanded && (
              <button
                type="button"
                onClick={onOpenSheet}
                className="text-xs font-medium text-slate-400 hover:text-slate-600 py-1 pl-2 rounded"
              >
                Full entry
              </button>
            )}
          </div>
        )}
      </div>
    </article>
  );
}

/** Horizontal strip of Instagram-style memory cards from previous years. Renders nothing if there are none. */
export function MemoriesStrip({
  memories,
  onEdited,
  onDeleted,
  onTagClick,
  compact,
}: {
  memories: Memories;
  onEdited?: (entry: Entry) => void;
  onDeleted?: (id: string) => void;
  onTagClick?: (tag: string) => void;
  compact?: boolean;
}) {
  const [open, setOpen] = useState<{ title: string; group: MemoryGroup } | null>(null);
  const [viewer, setViewer] = useState<{ images: ViewerImage[]; index: number } | null>(null);
  const [removed, setRemoved] = useState<Set<string>>(new Set());
  const [edited, setEdited] = useState<Map<string, Entry>>(new Map());

  useEffect(() => {
    setEdited(new Map());
  }, [memories]);

  const applyLocal = (e: Entry) => edited.get(e.id) || e;

  const sections = [
    { title: "On this day", groups: memories.onThisDay },
    { title: "This week in past years", groups: memories.thisWeek },
  ]
    .map((s) => ({
      ...s,
      groups: s.groups
        .map((g) => ({
          ...g,
          entries: g.entries.filter((e) => !removed.has(e.id)).map(applyLocal),
        }))
        .filter((g) => g.entries.length > 0),
    }))
    .filter((s) => s.groups.length > 0);

  if (sections.length === 0) return null;

  return (
    <section className={`watercolor-card rounded-3xl border border-white/70 overflow-hidden relative ${compact ? "p-4" : "p-5"} animate-rise-in`}>
      <img src="/art/reflect.webp" alt="" className="art-blend absolute -right-5 -top-5 w-28 h-28 opacity-75 pointer-events-none" />
      {sections.map((section, si) => {
        const cards = section.groups.flatMap((group) =>
          group.entries.slice(0, 6).map((entry) => ({ group, entry }))
        );
        return (
          <div key={section.title} className={si > 0 ? "mt-4" : ""}>
            <div className="relative flex items-center justify-between gap-2">
              <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-700">
                <MoonIcon size={16} className="text-purple-500" />
                {section.title}
              </h3>
              {cards.length > 1 && (
                <span className="text-[11px] font-medium text-slate-400 tabular-nums">
                  {cards.length} memories
                </span>
              )}
            </div>
            <div
              className="relative mt-2.5 -mx-1 px-1 pb-1 flex items-start gap-3 overflow-x-auto no-scrollbar snap-x overscroll-x-contain"
              role="region"
              aria-label={section.title}
            >
              {cards.map(({ group, entry }) => (
                <MemoryPostCard
                  key={entry.id}
                  entry={entry}
                  yearsAgo={group.yearsAgo}
                  onOpenSheet={() =>
                    setOpen({ title: `${section.title} · ${yearsAgoLabel(group.yearsAgo)}`, group })
                  }
                  onOpenImage={(index) =>
                    setViewer({
                      index,
                      images: entryImages(entry).map((img) => ({
                        url: img.url,
                        description: img.description || entry.imageDescription,
                      })),
                    })
                  }
                />
              ))}
            </div>
          </div>
        );
      })}

      <EntryListSheet
        open={!!open}
        title={open?.title || ""}
        entries={(open?.group.entries || []).filter((e) => !removed.has(e.id)).map(applyLocal)}
        dateLabel={memoryDate}
        onClose={() => setOpen(null)}
        onEdited={(updated) => {
          setEdited((m) => {
            const next = new Map(m);
            next.set(updated.id, updated);
            return next;
          });
          onEdited?.(updated);
        }}
        onDeleted={(id) => {
          setRemoved((s) => new Set(s).add(id));
          onDeleted?.(id);
        }}
        onTagClick={onTagClick}
      />

      {viewer && (
        <ImageViewer
          images={viewer.images}
          startIndex={viewer.index}
          onClose={() => setViewer(null)}
        />
      )}
    </section>
  );
}

/** Memories for the Write tab, fetched cheaply from /api/memories (cached per day). */
export default function TodayMemories() {
  const { user } = useAuth();
  const [memories, setMemories] = useState<Memories | null>(null);

  useEffect(() => {
    if (!user) return;
    const date = dayKey(localParts(new Date()));
    const cacheKey = `visper:memories:${user.uid}:${date}`;
    try {
      const cached = sessionStorage.getItem(cacheKey);
      if (cached) {
        setMemories(JSON.parse(cached));
        return;
      }
    } catch {
      // Storage unavailable
    }
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    apiFetch<Memories>(user, `/api/memories?date=${date}&tz=${encodeURIComponent(tz)}`)
      .then((m) => {
        setMemories(m);
        try {
          sessionStorage.setItem(cacheKey, JSON.stringify(m));
        } catch {
          // Storage full: fine
        }
      })
      .catch(() => setMemories(null));
  }, [user]);

  if (!memories) return null;
  return (
    <div className="mt-5">
      <MemoriesStrip memories={memories} compact />
    </div>
  );
}
