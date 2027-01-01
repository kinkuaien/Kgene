import { annotations, companionExamples } from "./source-notes.ts";
import { useState, useEffect, useRef, type ReactNode } from "react";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  CloudOff,
  Download,
  ExternalLink,
  FileInput,
  FileText,
  Minus,
  NotebookPen,
  Plus,
  Settings2,
  Trash2,
  X,
} from "lucide-react";
import {
  chapterOf,
  chapters,
  numOf,
  totalQuestions,
  totalTerms,
  packInfo,
  labelOf,
  lessonFor,
  pages,
  release,
  units,
  type Target,
  type Unit,
} from "./course.ts";
import {
  decode,
  resume,
  describePlace,
  recentPosition,
  exportProgress,
  getImage,
  hasSource,
  usingPrevious,
  importedCount,
  installSource,
  localEdition,
  merge,
  native,
  portable,
  publicOffline,
  removeSource,
  type Progress,
} from "./storage.ts";
import { Seg } from "../labs/ui.tsx";
import { investigations, quantitative, studyByKey, studyTarget } from "./explorations.ts";
import { drillIds, drillKeys, drillTarget, titleForDrill } from "./drills.ts";
import { Overview, type ShowReview, type ReviewStart } from "./study.tsx";
import type { Offline } from "./offline.ts";
export type WindowName =
  "search" | "library" | "source" | "settings" | "notes" | "guide" | "about" | "review" | "books";
export type LibraryTab = "进度" | "收藏" | "错题" | "笔记" | "例题" | "最近" | "草稿";
export type Modal = {
  type: WindowName;
  page?: string;
  tab?: LibraryTab;
  startAt?: ReviewStart;
  readingId?: string;
  drills?: boolean;
  topicChapter?: string;
};
type Go = (n: Target) => void;
export function Dialog({
  children,
  title,
  dismiss,
  style = "",
}: {
  children: ReactNode;
  title: string;
  dismiss: () => void;
  style?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    const origin = document.activeElement;
    d.showModal();
    d.querySelector<HTMLInputElement>("[data-focus]")?.focus();
    return () => {
      d.close();
      if (origin instanceof HTMLElement && origin.isConnected) origin.focus({ preventScroll: true });
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className={style}
      onCancel={(e) => {
        e.preventDefault();
        dismiss();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) dismiss();
      }}
      aria-labelledby="dialog-title"
    >
      <div className="dialog-main">
        <header>
          <h2 id="dialog-title">{title}</h2>
          <button className="icon" aria-label="关闭" onClick={dismiss}>
            <X />
          </button>
        </header>
        <div className="dialog-body">{children}</div>
      </div>
    </dialog>
  );
}
type Props = { close: () => void; go: Go };
export function MyStudy({
  p,
  go,
  close,
  review,
  tab = "进度",
}: Props & { p: Progress; tab?: LibraryTab; review: ShowReview }) {
  const [mode, change] = useState<LibraryTab>(tab);
  const list: { name: string; desc: string; target: Target }[] = [];
  if (mode === "例题")
    for (const u of units)
      list.push({
        name: "例 " + numOf(u.id) + "　" + u.title,
        desc: u.worked.question,
        target: { id: u.id, tab: "例题推演" },
      });
  if (mode === "例题")
    for (const s of investigations)
      list.push({
        name: "专题 · " + s.title,
        desc: labelOf(s.key.split("/")[0]) + " · " + s.task,
        target: studyTarget(s.key, true),
      });
  if (mode === "收藏")
    for (const id of p.saved) list.push({ name: labelOf(id), desc: lessonFor(id).goal, target: { id } });
  if (mode === "笔记")
    for (const [id, t] of Object.entries(p.notes))
      if (t) list.push({ name: labelOf(id), desc: t.slice(0, 120), target: { id, tab: "知识讲解" } });
  if (mode === "最近")
    for (const id of [...p.visited].sort((a, b) => (p.seen[b] ?? 0) - (p.seen[a] ?? 0)))
      list.push({
        name: labelOf(id),
        desc: (p.done.includes(id) ? "已学完" : "继续学习") + " · " + describePlace(resume(p, id)),
        target: resume(p, id),
      });
  if (mode === "草稿") {
    const drafts: ((typeof list)[number] & { when: number })[] = [];
    for (const [id, v] of Object.entries(p.solutions)) {
      if (!v.draft.trim() && !v.level) continue;
      const n = lessonFor(id).worked.steps.length;
      drafts.push({
        name: "例 " + labelOf(id),
        desc:
          (v.level > n ? "已查看完整解答" : "已展开 " + v.level + " / " + n + " 步") +
          (v.draft.trim() ? " · " + v.draft.slice(0, 65) : ""),
        when: v.when,
        target: { id, tab: "例题推演" },
      });
    }
    for (const [key, v] of Object.entries(p.studies)) {
      if (!v.draft.trim() && !v.level && v.guess == null) continue;
      const s = studyByKey.get(key)!;
      const n = s.solve(v.example).steps.length;
      drafts.push({
        name: "专题 · " + s.title,
        desc:
          (v.level > n ? "已查看完整解答" : "已展开 " + v.level + " / " + n + " 步") +
          (v.draft.trim() ? " · " + v.draft.slice(0, 65) : ""),
        when: v.when,
        target: studyTarget(key, true),
      });
    }
    for (const [key, v] of Object.entries(p.drills)) {
      const target = drillTarget(key),
        id = target.id;
      drafts.push({
        name: "换数练习 · " + labelOf(id) + " · " + titleForDrill(key),
        desc: v.revealed
          ? "已查看解法"
          : v.submitted
            ? "已核对答案"
            : v.input.trim()
              ? "作答未提交"
              : v.guide
                ? "分步练习 · 第 " + (v.guide.at + 1) + " / " + v.guide.items.length + " 步"
                : "继续上次的题目",
        when: v.when,
        target,
      });
    }
    for (const [k, v] of Object.entries(p.working)) {
      if (!v.input.trim()) continue;
      const [id, s] = k.split("/q"),
        quiz = Number(s);
      drafts.push({
        name: lessonFor(id).questions[quiz].prompt,
        desc: labelOf(id) + " · 第 " + (quiz + 1) + " 题未提交",
        when: v.when,
        target: { id, quiz, tab: "随堂练习" },
      });
    }
    list.push(...drafts.sort((a, b) => b.when - a.when));
  }
  if (mode === "错题")
    for (const [k, a] of Object.entries(p.responses).sort(
      (a, b) => Number(a[1].correct) - Number(b[1].correct) || b[1].when - a[1].when,
    )) {
      if (!a.wasWrong) continue;
      const [id, s] = k.split("/q"),
        quiz = Number(s);
      list.push({
        name: lessonFor(id).questions[quiz].prompt,
        desc: (a.correct ? "已订正" : "待订正") + " · " + labelOf(id),
        target: { id, quiz, tab: "随堂练习" },
      });
    }
  return (
    <Dialog title="我的学习" dismiss={close} style="my-study">
      <Seg<LibraryTab>
        values={["进度", "收藏", "错题", "笔记", "例题", "草稿", "最近"]}
        value={mode}
        set={change}
        label="学习记录"
      />
      {mode === "进度" ? (
        <Overview p={p} go={go} review={review} />
      ) : list.length ? (
        <div className="matches">
          {list.map((v, i) => (
            <button key={i} className="list-item" onClick={() => go(v.target)}>
              <span>
                <b>{v.name}</b>
                <small>{v.desc}</small>
              </span>
              <ChevronRight size={18} />
            </button>
          ))}
        </div>
      ) : (
        <p className="empty">
          {mode === "收藏"
            ? "点击标题旁的收藏图标，把想复习的单元放在这里。"
            : mode === "草稿"
              ? "例题草稿、推演步骤和未提交的随堂练习会保存在这里。"
              : mode === "笔记"
                ? "点击笔记图标，记录自己的理解。"
                : "尚无错题。答错后会在这里保留题目和订正状态。"}
        </p>
      )}
    </Dialog>
  );
}
export function NotePad({
  unit,
  close,
  p,
  save,
}: {
  unit: Unit;
  close: () => void;
  p: Progress;
  save: (text: string) => void;
}) {
  const [text, change] = useState(p.notes[unit.id] ?? "");
  const [confirm, ask] = useState(false);
  const [discard, askDiscard] = useState(false);
  function dismiss() {
    if (text.trim() !== (p.notes[unit.id] ?? "")) {
      askDiscard(true);
      return;
    }
    close();
  }
  function finish() {
    const clean = text.trim();
    if (!clean && p.notes[unit.id] && !confirm) {
      ask(true);
      return;
    }
    save(clean);
    close();
  }
  return (
    <Dialog title="单元笔记" dismiss={dismiss}>
      <h3>{labelOf(unit.id)}</h3>
      <textarea
        data-focus
        rows={8}
        maxLength={2000}
        aria-label="我的笔记"
        value={text}
        onChange={(e) => {
          change(e.target.value);
          ask(false);
          askDiscard(false);
        }}
        placeholder="写下你对本节的理解、计算步骤或待核对的问题。"
      />
      {discard && (
        <p role="alert" className="subtle">
          这条笔记还没有保存。可以继续编辑、保存，或放弃本次修改。
        </p>
      )}
      <div className="walk-actions">
        <button className="primary" onClick={finish}>
          <NotebookPen size={16} />
          {confirm ? "确认移除旧笔记" : "保存笔记"}
        </button>
        {discard ? (
          <>
            <button className="text" onClick={() => askDiscard(false)}>
              继续编辑
            </button>
            <button className="text alt" onClick={close}>
              放弃修改
            </button>
          </>
        ) : (
          <button className="text alt" onClick={dismiss}>
            取消
          </button>
        )}
        <small>{text.length} / 2000</small>
      </div>
    </Dialog>
  );
}
function Browse({
  label,
  accept,
  onRead,
  icon,
}: {
  label: string;
  accept: string;
  onRead: (f: File) => void;
  icon: ReactNode;
}) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <>
      <button className="secondary" onClick={() => ref.current?.click()}>
        {icon}
        {label}
      </button>
      <input
        hidden
        type="file"
        ref={ref}
        aria-label={label}
        accept={accept}
        onChange={(e) => {
          const f = e.currentTarget.files?.[0];
          if (f) onRead(f);
          e.currentTarget.value = "";
        }}
      />
    </>
  );
}

export function Preferences({
  go,
  p,
  write,
  close,
  status,
  cache,
  open,
}: {
  p: Progress;
  write: (p: Progress) => void;
  close: () => void;
  status: string;
  cache: Offline;
  open: (m: Modal) => void;
  go: Go;
}) {
  const [imported, setImported] = useState<Target | null>(null);
  const [note, tell] = useState(""),
    [pending, offer] = useState<Progress | null>(null),
    [confirm, ask] = useState(false);
  async function backup() {
    try {
      await exportProgress(p);
      tell(native ? "已打开系统分享菜单。" : "已准备学习记录文件。");
    } catch {
      tell("导出未完成。请检查浏览器的下载权限。");
    }
  }
  async function load(f: File) {
    offer(null);
    setImported(null);
    try {
      if (f.size > 8_000_000) throw Error();
      const t = decode(await f.text());
      offer(t);
      tell("");
    } catch {
      tell("记录无效或版本不同，当前学习记录保持不变。");
    }
  }
  async function drop() {
    if (!confirm) {
      ask(true);
      return;
    }
    try {
      await removeSource();
      tell("已移除此浏览器内的原页副本，学习进度保留。");
      ask(false);
    } catch {
      tell("没有完成移除。");
    }
  }
  return (
    <Dialog title="学习设置" dismiss={close} style="settings">
      <div className="settings-row">
        <h3>
          <Settings2 size={18} />
          正文字号
        </h3>
        <Seg
          values={[1, 1.1, 1.2]}
          names={["标准", "较大", "大号"]}
          value={p.size}
          set={(size) => write({ ...p, size })}
          label="正文字号"
        />
      </div>
      <section>
        <h3>
          <Download size={18} />
          进度与备份
        </h3>
        <p>
          本机已学完 {p.done.length} / {units.length} 节。{status}。网页和 iPad
          分开保存。换设备、清理浏览器或重新安装前请先导出。
        </p>
        <div className="walk-actions">
          <button className="secondary" onClick={backup}>
            <Download size={16} />
            导出记录
          </button>
          <Browse
            label="导入记录"
            icon={<FileInput size={16} />}
            accept=".json,application/json"
            onRead={load}
          />
        </div>
        {pending && (
          <div className="notice">
            <p>
              文件包含 {pending.done.length} 个已完成单元、{Object.keys(pending.responses).length}{" "}
              条练习记录，已翻过 {Object.keys(pending.terms).length}{" "}
              张术语卡。合并时保留两边的笔记和收藏，答题、术语和草稿以最近一次为准。
              {pending.round && (p.round ? "两边都有未结束的自测，保留本机这一轮。" : "还会载入未结束的自测。")}
            </p>
            <div className="walk-actions">
              <button
                className="primary"
                onClick={() => {
                  try {
                    write(merge(p, pending));
                    setImported(recentPosition(pending));
                    tell("已合并学习记录。");
                    offer(null);
                  } catch (e) {
                    tell(String(e));
                  }
                }}
              >
                确认合并
              </button>
              <button className="text" onClick={() => offer(null)}>
                取消
              </button>
            </div>
          </div>
        )}
        {note && <p role="status">{note}</p>}
        {imported && (
          <button className="text imported-stop" onClick={() => go(imported)}>
            打开备份中的位置 · {labelOf(imported.id)} · {describePlace(imported)} <ArrowRight size={16} />
          </button>
        )}
      </section>
      <section>
        <h3>
          <CloudOff size={19} />
          离线学习 · {cache}
        </h3>
        <p>
          {publicOffline
            ? "课程和练习已保存在本机，可断网使用。轻量版不含课件原图。"
            : native
              ? "本版在 iPad 内保存了课程、交互组件和精选原页，首次启动也可以断网使用。"
              : portable
                ? "当前是含精选原页的单文件版本。保留此文件即可在电脑上离线打开。"
                : "联网打开并等到显示「可离线学习」再断网。iPad 可从 Safari 的分享菜单添加到主屏幕。浏览器清理网站数据时可能移除缓存。"}
        </p>
        {usingPrevious() && (
          <button className="text" onClick={() => open({ type: "source", page: "C18-P022" })}>
            <FileText size={16} />
            更新原页至第 18 章
          </button>
        )}
        {!localEdition && hasSource() && (
          <button className="text" onClick={drop}>
            <Trash2 size={16} />
            {confirm ? "确认仅移除 " + importedCount() + " 张本机原页" : "移除已导入的原页"}
          </button>
        )}
        {!localEdition && !hasSource() && (
          <button className="text" onClick={() => open({ type: "source" })}>
            <FileText size={16} />
            管理原页
          </button>
        )}
        {cache === "新版已下载" && (
          <button className="secondary" onClick={() => location.reload()}>
            载入新版
          </button>
        )}
      </section>
      <section className="settings-row">
        <span>{release}</span>
        <button className="text" onClick={() => open({ type: "guide" })}>
          课程说明
        </button>
        <button className="text" onClick={() => open({ type: "about" })}>
          来源与许可
        </button>
      </section>
    </Dialog>
  );
}

export function Reader({ start, close, go }: Props & { start: string }) {
  const [id, pick] = useState(start),
    [factor, zoom] = useState(100),
    [photo, show] = useState<{ id: string; src: string }>(),
    [note, report] = useState(""),
    [busy, setBusy] = useState(false),
    [revision, refresh] = useState(0);
  const ready = hasSource(id);
  const scroller = useRef<HTMLDivElement>(null);
  const page = pages.get(id)!;
  const ch = chapterOf(id),
    u = lessonFor(page.unitId);
  const choices = ch.pages;
  const [selectedOnly, filter] = useState(false);
  const visible = selectedOnly ? choices.filter((v) => v.image) : choices;
  const index = visible.indexOf(page);
  const related = u.blocks.map((b, i) => ({ b, i })).filter(({ b }) => b.pages.includes(page.n));
  const available = page.image && ready;
  const relatedStudies = investigations.filter(
    (t) => t.key.startsWith(ch.id + "-") && t.refs.slides?.includes(page.n),
  );
  const example = companionExamples[id];
  function move(i: number) {
    const next = visible[i];
    if (next) pick(next.id);
  }
  useEffect(() => {
    let fresh = true;
    zoom(100);
    report("");
    scroller.current?.scrollTo(0, 0);
    if (available)
      getImage(id)
        .then((src) => {
          if (fresh) show({ src, id });
        })
        .catch(() => {
          if (fresh) report("原页未能读取。可从下方打开对应讲解。");
        });
    return () => {
      fresh = false;
    };
  }, [id, available, revision]);
  async function load(file: File) {
    setBusy(true);
    report("正在核对课件版本…");
    try {
      await installSource(file);
      refresh((n) => n + 1);
      report("精选原页已保存在本机。");
    } catch (e) {
      report(e instanceof Error ? e.message : "导入未完成，请检查本机储存空间。");
    } finally {
      setBusy(false);
    }
  }
  const onZoom = (x: number) => zoom(Math.max(100, Math.min(300, x)));
  return (
    <Dialog title={"原课件 · " + ch.title} dismiss={close} style="viewer">
      <div
        className="reader-controls"
        onKeyDown={(e) => {
          if (e.target instanceof HTMLSelectElement) return;
          if (e.key === "ArrowLeft") move(index - 1);
          if (e.key === "ArrowRight") move(index + 1);
        }}
      >
        <button className="icon" disabled={index < 1} aria-label="上一页课件" onClick={() => move(index - 1)}>
          <ChevronLeft size={20} />
        </button>
        <select aria-label="选择课件原页" value={id} onChange={(e) => pick(e.target.value)}>
          {visible.map((p) => (
            <option key={p.id} value={p.id}>
              {p.n}　{p.focus}
              {p.hidden ? "（隐藏页）" : ""}
              {ready && !p.image ? " · 索引" : ""}
            </option>
          ))}
        </select>
        <button
          className="icon"
          disabled={index + 1 >= visible.length}
          aria-label="下一页课件"
          onClick={() => move(index + 1)}
        >
          <ChevronRight size={20} />
        </button>
        {available && (
          <div>
            <button
              className="icon"
              aria-label="缩小"
              disabled={factor <= 100}
              onClick={() => onZoom(factor - 25)}
            >
              <Minus size={18} />
            </button>
            <button className="text" aria-label="适合窗口" onClick={() => onZoom(100)}>
              {factor}%
            </button>
            <button
              className="icon"
              aria-label="放大"
              disabled={factor >= 300}
              onClick={() => onZoom(factor + 25)}
            >
              <Plus size={18} />
            </button>
          </div>
        )}
      </div>
      <div className="page-meta">
        <span>
          {page.id}　{ch.format} 第 {page.n} / {ch.count} 页{page.hidden ? " · 原文件隐藏页" : ""}
        </span>
        {ready && (
          <label>
            <input
              type="checkbox"
              checked={selectedOnly}
              onChange={(e) => {
                if (e.target.checked && !page.image) {
                  const near = choices
                    .filter((p) => p.image)
                    .sort((a, b) => Math.abs(a.n - page.n) - Math.abs(b.n - page.n))[0];
                  if (near) pick(near.id);
                }
                filter(e.target.checked);
              }}
            />{" "}
            只看有图页
          </label>
        )}
      </div>
      {available ? (
        <div ref={scroller} className="slide" tabIndex={0} role="region" aria-label="原页图片，可放大后滚动">
          {photo?.id === page.id && (
            <img
              key={id}
              src={photo.src}
              style={{ width: factor + "%", height: factor + "%" }}
              onError={() => report("本页图像读取失败。")}
              alt={ch.title + " 第 " + page.n + " 页，" + page.focus}
            />
          )}
        </div>
      ) : (
        <div className="no-slide">
          <h3>{page.focus}</h3>
          <p>{related[0]?.b.body ?? u.intro}</p>
          <small>
            {ready
              ? "本页保留页码索引。勾选「只看有图页」可浏览本章精选原页。"
              : publicOffline
                ? "轻量版保留页码和对应讲解。查看精选原图可打开个人版。"
                : usingPrevious()
                  ? "已导入的旧版原图覆盖前 17 章。选择新版个人版 HTML 可替换原图库并补入第 18 章，学习记录会保留。"
                  : "课程自带页码和讲解。可从本机个人版 HTML 载入精选原图。"}
          </small>
          {!localEdition && !busy && (
            <div>
              <Browse
                label="从个人版导入原页"
                accept=".html,text/html"
                onRead={load}
                icon={<FileInput size={16} />}
              />
            </div>
          )}
        </div>
      )}
      {note && <p role="status">{note}</p>}
      {annotations[id] && (
        <p className="reader-correction">
          <b>对照提示</b>
          {annotations[id]}
        </p>
      )}
      <div className="reader-topics">
        {(related.length ? related : [{ b: { title: labelOf(u.id) }, i: undefined }]).map(({ b, i }) => (
          <button
            key={b.title}
            className="list-item"
            onClick={() => go({ id: u.id, tab: "知识讲解", block: i })}
          >
            <span>
              <b>{b.title}</b>
              <small>打开第 {numOf(u.id)} 节讲解</small>
            </span>
            <ArrowRight size={16} />
          </button>
        ))}
        {example && (
          <button className="list-item" onClick={() => go({ id: example, tab: "例题推演" })}>
            <span>
              <b>{labelOf(example)}</b>
              <small>对照相关例题</small>
            </span>
            <ArrowRight size={16} />
          </button>
        )}
        {relatedStudies.map((t) => (
          <button className="list-item" key={t.key} onClick={() => go(studyTarget(t.key))}>
            <span>
              <b>{t.title}</b>
              <small>打开第 {numOf(t.key.split("/")[0])} 节的专题演示</small>
            </span>
            <ArrowRight size={16} />
          </button>
        ))}
      </div>
      <div className="reader-lessons">
        <button className="text" onClick={() => go({ id: u.id })}>
          互动演示
        </button>
        <button className="text" onClick={() => go({ id: u.id, tab: "例题推演" })}>
          例题推演
        </button>
        <button className="text" onClick={() => go({ id: u.id, tab: "随堂练习" })}>
          随堂练习
        </button>
      </div>
    </Dialog>
  );
}
export function Guide({ close, go }: Props) {
  return (
    <Dialog title="学习指南" dismiss={close} style="settings">
      <p>
        全书按 {chapters.length} 份课件编排，共 {units.length} 节、{totalQuestions}{" "}
        道练习。按原文件从第一页开始数，隐藏幻灯片也占一个页号。课件内印刷页码有时不同。
      </p>
      <section>
        <h3>怎样学一节</h3>
        <p>
          先改动图里的条件，或在归类活动中作出判断。点「知识讲解」追溯原因，「例题推演」可先写下思路再逐步核对。「随堂练习」全部答对后自动记为已完成，也能在页底手动标记。
        </p>
        <p>
          切换同一节的学习方式时，演示里的选择会保留。读讲解时会记住段落，点「本节目录」可以跳读。例题的草稿、展开步骤和随堂题的输入会保存在本机。
        </p>
        <button className="text" onClick={() => go({ id: "C05-U04", tab: "例题推演", drill: true })}>
          试做三点测交变式 <ArrowRight size={16} />
        </button>
        <p>
          全书 {drillIds.length}{" "}
          节都有「对照观察」。先比较甲乙两幅图，任选一组动手试，再回到自己原先的设置。原例里的步骤可以来回切换，点图中的格子能核对这一行和这一列。读到「试推下一步」时，可以试算或判断，再核对理由。专题题设中也有「先试一步」。这些自查不计分，离开该步后清空。
        </p>
        <p>
          在搜索中切到「专题探究」可以按章选题。{investigations.length}{" "}
          个专题可改条件、对照图示并按当前条件推演，其中 {quantitative.length}{" "}
          个配有换数题。推演和换数各自保存最近一次草稿。
        </p>
        <p>
          「换数练习」共 {drillKeys.length}{" "}
          个入口。每种题型各自保存最近一题。可以从随堂计算题的反馈进入同类题，也可以在「全部题型」按章节、来源或作答状态筛选，再点「抽一题」。点「换一题」可更换同题型的数据。答对或查看解法后可点图复算。变式不计入随堂成绩。
        </p>
        <p>
          点题图上的「分步练习」，先核对一个中间量或判断做法。图中会标出这一步要用的数据。你可以输入分数，查看本步提示，点中间结果回看计算，或直接填写最终答案。分步草稿随本题保存。解答出现后，点「按本题数据复算」下的步骤重看本次推演。换题后可展开「与上一题对照」查看条件变化，上一题题设只在本页临时保留。
        </p>
      </section>
      <section>
        <h3>在讲解里读图</h3>
        <p>
          在「知识讲解」点「本节图解」或打开「本节目录」，可以直接跳到图旁。切换条件、拖动滑杆，再对照下方的解释。前
          17
          章还可先点「固定对照」再改动条件，比较变化前后的图。点「接着练」可以打开相关例题或换数题，按题面给出的条件作答。读正文时可以收起一幅图或本节全部图解。想按章节浏览，可在课程搜索中选择「互动图解」。
        </p>
        <h3>查课本和公式</h3>
        <p>
          按 ⌘ K 或 Ctrl K
          搜索术语、例题、小节号和页码。在「公式速查」按节号查询，先看本节正文公式，点「看图解」直达相应插图。可以展开推导和符号，或查看专题公式的适用条件并直接进入演示、推演和换数练习。「找练习」可按章节或题干选题。
        </p>
        <p>
          在「知识讲解」点「对照课本」，可以核对中英文课本和学习引导的页码。也可在搜索中切到「查课本」，试试输入「中文
          PDF 164」或「英文 140」。选择相同版本的本机文件后，可以打开
          PDF。若页码未自动跳转，请输入标注的文件页码。
        </p>
      </section>
      <section>
        <h3>复习和续学</h3>
        <p>
          在「我的学习」按章查看进度、继续自测或回看错题。「复习与自测」可按章、专题、收藏或全书组卷，也可以翻看{" "}
          {totalTerms} 张中英文术语卡。
        </p>
        <p>
          术语卡按上次自评安排复习。点「记住了」后，间隔逐次延长到 1、3、7、14、30
          天。点「再想一次」会把卡片放到队尾。想提前重练可选「全部术语」。
        </p>
        <p>
          换设备或移动单文件前，先在「学习设置」导出学习记录。到新设备导入并确认合并后，可直接打开备份中的学习位置。
        </p>
      </section>
      <section>
        <h3>从熟悉的现象开始</h3>
        {(
          [
            ["C02-U03", "为什么一粒种子出现隐性表型的概率是 1/4？"],
            ["C05-U04", "三点测交怎样找出中间基因？"],
            ["C09-U01", "复制两轮后还剩下多少杂合密度的 DNA？"],
            ["C15-U07", "为什么螺壳旋向滞后一代？"],
            ["C17-U04", "小群体里为什么容易丢失等位基因？"],
          ] as const
        )
          .filter(([id]) => units.some((u) => u.id === id))
          .map(([id, title]) => (
            <button className="list-item" key={id} onClick={() => go({ id })}>
              <span>
                <b>{title}</b>
                <small>{labelOf(id)}</small>
              </span>
              <ChevronRight size={17} />
            </button>
          ))}
      </section>
    </Dialog>
  );
}
export function About({ close }: { close: () => void }) {
  const tpl = document.querySelector<HTMLTemplateElement>("#kgene-licenses");
  return (
    <Dialog title="来源与许可" dismiss={close} style="settings">
      <h3>{release}</h3>
      <p>
        根据本地 {chapters.length} 章课堂课件和前 13 章详解思维导图整理。课程提供 {pages.size}{" "}
        页物理页码索引，个人版另含 {Object.keys(packInfo.pages).length} 张精选原页。PPTX
        为静态转绘，字体或动画叠层可能与放映时不同。课件和插图权利归各自权利人，仅供个人学习核对。
      </p>
      <p>
        例题与互动图采用教学简化模型，标出假设和关键限制。涉及人类性状的例子用于学习遗传原理，不作个人风险判断。
      </p>
      <p>
        沿用 Kstat 的学习界面、记录和离线机制。用 React 绘制交互图、KaTeX 排版公式、Lucide
        提供界面图标。教材可离线运行，学习记录无需上传。
      </p>
      {tpl ? (
        <details>
          <summary>开源软件许可</summary>
          <pre className="output">{tpl.content.textContent}</pre>
        </details>
      ) : (
        <a href="./licenses.txt" target="_blank" rel="noreferrer">
          开源软件许可 <ExternalLink size={14} />
        </a>
      )}
    </Dialog>
  );
}
