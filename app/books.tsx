import { useState, useRef, useEffect, useSyncExternalStore } from "react";
import { ArrowRight, FilePlus2, ExternalLink, BookOpenText } from "lucide-react";
import { books, guide, readings, labelOf, chapters, type BookKey, type Target } from "./course.ts";
import { native } from "./storage.ts";
import { readingNotes } from "./source-notes.ts";

// A local PDF is only attached for the current page session. Never put the
// file, its URL or its name in a progress backup, storage or the site cache.
const attached = new Map<BookKey, string>();
// A topic and the book dialog can show the same PDF simultaneously. Keep
// the object URL in one place so detaching never leaves a second dead link.
const listeners = new Set<() => void>();
const revision = new Map<BookKey, number>();
function subscribe(notify: () => void) {
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
  };
}
function replaceBook(book: BookKey, next?: string) {
  const prior = attached.get(book);
  if (prior) URL.revokeObjectURL(prior);
  if (next) attached.set(book, next);
  else attached.delete(book);
  revision.set(book, (revision.get(book) ?? 0) + 1);
  for (const notify of listeners) notify();
}
export function ReadingNote({ book, page }: { book: BookKey; page: number }) {
  const id = book + ":" + page;
  const entry = readingNotes[id];
  if (!entry) return null;
  return (
    <details key={id} className="reading-note">
      <summary>核对本页 · {entry[0]}</summary>
      <p>{entry[1]}</p>
    </details>
  );
}
export function BookFile({ book, page }: { book: BookKey; page: number }) {
  const input = useRef<HTMLInputElement>(null);
  const [notice, say] = useState("");
  const [pending, setPending] = useState(false);
  const active = useRef(0);
  // A cloud-backed file may finish loading after cancellation or a chapter change.
  useEffect(
    () => () => {
      active.current++;
    },
    [],
  );
  function cancel() {
    active.current++;
    setPending(false);
    say("");
  }
  const url = useSyncExternalStore(subscribe, () => attached.get(book));
  const meta = books[book];
  const sizes = meta.sizes as number[];
  async function choose(file: File) {
    const token = ++active.current;
    const rev = (revision.get(book) ?? 0) + 1;
    revision.set(book, rev);
    setPending(true);
    say("");
    try {
      const valid = sizes.includes(file.size) && (await file.slice(0, 5).text()) === "%PDF-";
      if (active.current !== token || revision.get(book) !== rev) return;
      if (!valid) {
        say("文件与所标版本不符。请核对书名和版本，或按页码手动查找。");
        return;
      }
      const link = URL.createObjectURL(file.slice(0, file.size, "application/pdf"));
      replaceBook(book, link);
      say("");
    } catch {
      if (active.current === token && revision.get(book) === rev)
        say("无法读取这个文件。请先将 PDF 下载到本机。");
    } finally {
      if (active.current === token) setPending(false);
    }
  }
  function detach() {
    cancel();
    replaceBook(book);
  }
  async function showNative() {
    try {
      const result = await window.webkit!.messageHandlers!.kgene!.postMessage({
        task: "book",
        payload: JSON.stringify({ page, count: meta.count, sizes, title: meta.title }),
      });
      say(result === "ok" ? "" : result);
    } catch {
      say("无法打开这本书。请从「文件」中按页码查找。");
    }
  }
  return (
    <div className="book-actions">
      {native ? (
        <button className="text" onClick={showNative}>
          <BookOpenText size={15} />
          选取 PDF 并打开
        </button>
      ) : url ? (
        <>
          <a className="text" href={url + "#page=" + page} rel="noopener noreferrer" target="_blank">
            打开 PDF 第 {page} 页 <ExternalLink size={15} />
          </a>
          <button className="text alt" onClick={detach}>
            解除关联
          </button>
        </>
      ) : (
        <>
          <button
            className="text"
            aria-label={(pending ? "取消关联" : "关联本机 PDF") + " · " + meta.title}
            onClick={() => (pending ? cancel() : input.current?.click())}
          >
            {!pending && <FilePlus2 size={15} />}
            {pending ? "取消关联" : "关联本机 PDF"}
          </button>
          {pending && <span role="status">正在读取 PDF。云端文件可能需要先下载到本机。</span>}
          <input
            hidden
            type="file"
            aria-label={meta.title}
            ref={input}
            accept="application/pdf,.pdf"
            onChange={(e) => {
              const file = e.currentTarget.files?.[0];
              if (file) void choose(file);
              e.currentTarget.value = "";
            }}
          />
        </>
      )}
      {notice && <span role="alert">{notice}</span>}
    </div>
  );
}
const order: BookKey[] = ["zh", "en", "guide"];
export function ReadingList({ id, go }: { id: string; go: (to: Target) => void }) {
  const [section, pick] = useState(id);
  const r = readings[section];
  return (
    <>
      <select
        className="reading-scope"
        aria-label="课本对应小节"
        value={section}
        onChange={(e) => pick(e.target.value)}
      >
        {chapters.map((c) => (
          <optgroup key={c.id} label={"第 " + c.chapter + " 章 " + c.title}>
            {c.units.map((u) => (
              <option key={u.id} value={u.id}>
                {labelOf(u.id)}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
      <div className="reading-list">
        {order.map((key) => {
          const ref = key === "guide" ? guide[r.guide - 1] : r[key];
          const n = key === "guide" ? r.guide : r[key].chapter;
          return (
            <section key={key}>
              <h3>{books[key].title}</h3>
              <div className="book-index">
                <span>第 {n} 章</span>
                <span>书上第 {ref.page} 页</span>
                <b>PDF 第 {ref.pdf} 页</b>
              </div>
              <p lang={key === "en" ? "en" : "zh-CN"} className="book-topic">
                {ref.title}
              </p>
              {key !== "guide" ? (
                <p className="book-question">
                  <b>{r[key].background ? "相关基础" : "读一读"}</b>
                  {r[key].question}
                </p>
              ) : (
                <p className="book-question">从这一章的开头查找相关复习题。</p>
              )}
              <BookFile key={section + key} book={key} page={ref.pdf} />
              <ReadingNote book={key} page={ref.pdf} />
            </section>
          );
        })}
      </div>
      <p className="subtle">
        书页按正文编号，PDF 从文件第一页数起。
        {native
          ? "在「文件」中选取对应版本。"
          : "选择对应版本后，再点打开。关联仅在本次打开教材时有效。浏览器若未跳到指定页，请手动输入 PDF 页码。"}
      </p>
      <button className="primary" onClick={() => go({ id: section, tab: "知识讲解" })}>
        读这节讲解
        <ArrowRight size={16} />
      </button>
    </>
  );
}
