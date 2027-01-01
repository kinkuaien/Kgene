import { useEffect, useRef } from "react";
import { type Target } from "./course.ts";

export function anchor(t: Target) {
  if (t.figure != null) return "figure-" + t.figure;
  if (t.term != null) return "term-" + t.term;
  if (t.summary) return "summary";
  if (t.block != null) return "section-" + t.block;
  return "";
}

export function readTarget(id: string, key: string): Target {
  const base = { id, tab: "知识讲解" } as const;
  if (key === "summary") return { ...base, summary: true };
  if (key.startsWith("term-")) return { ...base, term: Number(key.slice(5)) };
  if (key.startsWith("figure-")) return { ...base, figure: Number(key.slice(7)) };
  if (key.startsWith("section-")) return { ...base, block: Number(key.slice(8)) };
  return base;
}

// Track the nearest paragraph or term, not a pixel offset, so a change in
// font size, orientation or device does not invalidate a reading position.
export function useReading(nav: Target, onRead: (t: Target) => void) {
  const paper = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = paper.current!;
    const scroll = root.closest<HTMLElement>(".scroll")!;
    const stops = [
      ...root.querySelectorAll<HTMLElement>('[id^="section-"], [id^="figure-"], [id^="term-"], #summary'),
    ];
    const start = stops.find((e) => e.id === anchor(nav));
    let timer: number | undefined;
    let pending = false;
    function save() {
      if (!pending || !root.isConnected) return;
      pending = false;
      const top = scroll.getBoundingClientRect().top + Math.min(150, scroll.clientHeight * 0.25);
      let key = "";
      if (scroll.scrollTop > 3) {
        for (const el of stops) {
          if (el.getBoundingClientRect().top > top) break;
          if (el.dataset.collapsed === "true") continue;
          key = el.id;
        }
        if (scroll.scrollHeight - scroll.scrollTop - scroll.clientHeight < 3) key = "summary";
      }
      onRead(readTarget(nav.id, key));
    }
    const moved = () => {
      pending = true;
      clearTimeout(timer);
      timer = window.setTimeout(save, 130);
    };
    const hide = () => {
      if (document.hidden) save();
    };
    // A search jump or reload should not select a neighboring term when
    // scrollIntoView has to clamp the last section against the bottom.
    let raf = requestAnimationFrame(() => {
      start?.scrollIntoView({ block: nav.term != null ? "center" : "start" });
      raf = requestAnimationFrame(() => scroll.addEventListener("scroll", moved, { passive: true }));
    });
    window.addEventListener("pagehide", save);
    document.addEventListener("visibilitychange", hide);
    scroll.addEventListener("pointerdown", save);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      scroll.removeEventListener("scroll", moved);
      scroll.removeEventListener("pointerdown", save);
      window.removeEventListener("pagehide", save);
      document.removeEventListener("visibilitychange", hide);
    };
  }, [nav]);
  return paper;
}
