import { openDB } from "idb";
import { packInfo, release } from "./course.ts";
import { decode, initial, type Progress } from "./progress.ts";
export * from "./progress.ts";

declare global {
  interface Window {
    webkit?: { messageHandlers?: { kgene?: { postMessage: (data: unknown) => Promise<string> } } };
  }
}
const bridge = window.location.protocol === "file:" ? window.webkit?.messageHandlers?.kgene : undefined;
export const native = !!bridge;
export const portable = !!document.getElementById("kgene-plates") && !native;
export const publicOffline = !!document.querySelector('meta[name="kgene-public"]');
export const localEdition = native || portable || publicOffline;
// Preserve the original database, key and on-disk format for existing installations.
const localRecord = (p: Progress) => JSON.stringify({ ...p, app: "Genetics" });
const storageKey = "Genetics.learn.v1",
  sourceKey = "slides/" + packInfo.digest;
const dbPromise = native
  ? Promise.resolve(null)
  : openDB("Genetics", 1, {
      upgrade(db) {
        db.createObjectStore("saved");
      },
    }).catch(() => null);
// The v0.6.0 pack is a byte-for-byte prefix of the new pack. Its pages
// stay addressable under their original keys until a verified replacement
// commits. Never reuse a page merely because it has the same slide number.
const previousKey = "slides/baec36261e6c39fa2327b14feae1cfdfdf669e9f61fd3c0e39419913e4cca156";
const previousSize = 147465312;
const previousIds = Object.entries(packInfo.pages)
  .filter(([, [from, size]]) => from + size <= previousSize)
  .map(([id]) => id);
let source: string | undefined,
  writeLine = Promise.resolve(),
  expected = 0;
const pageKey = (id: string, pack = sourceKey) => pack + "/" + id;
let backend: "app" | "browser" | "local" | "none" = "none";

// A reload can abort an in-flight IndexedDB transaction, especially behind an
// image import. Keep the latest uncommitted state until its transaction completes.
// A checkpoint may advance only a version in the same pending write chain.
// That also prevents an old tab from rolling back another tab's committed work.
const checkpointKey = storageKey + ".pending";
const pending = new Map<number, string>();
function checkpoint() {
  if (backend !== "browser" || !pending.size) return;
  try {
    const versions = [expected, ...pending.keys()];
    const latest = versions[versions.length - 1];
    localStorage.setItem(checkpointKey, JSON.stringify({ versions, data: pending.get(latest) }));
  } catch {
    // Storage may be denied or full. Normal IndexedDB writes are unaffected.
  }
}
function readCheckpoint() {
  try {
    return localStorage.getItem(checkpointKey);
  } catch {
    return null;
  }
}
function removeCheckpoint(raw: string) {
  try {
    if (localStorage.getItem(checkpointKey) === raw) localStorage.removeItem(checkpointKey);
  } catch {
    /* The version check also handles stale checkpoints. */
  }
}
function recover(raw: string, current: string | null) {
  // Never replace unrecognized data. readProgress will show a backup warning.
  const revision = current ? decode(current).updated : 0;
  try {
    const j = JSON.parse(raw);
    if (!Array.isArray(j.versions) || !j.versions.includes(revision) || typeof j.data !== "string") return null;
    const restored = decode(j.data);
    if (restored.updated <= revision || restored.updated !== j.versions.at(-1)) return null;
    return localRecord(restored);
  } catch {
    return null;
  }
}
if (!native) {
  window.addEventListener("pagehide", checkpoint);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) checkpoint();
  });
}

export async function readProgress() {
  let content: string | null = null;
  if (bridge) {
    const raw = await bridge.postMessage({ task: "load", payload: "" });
    backend = "app";
    content = raw === "null" ? null : raw;
  } else {
    const db = await dbPromise;
    if (db) {
      const raw = readCheckpoint();
      if (raw) {
        const tx = db.transaction("saved", "readwrite");
        content = (await tx.store.get(storageKey)) ?? null;
        const repaired = recover(raw, content);
        if (repaired) {
          await tx.store.put(repaired, storageKey);
          content = repaired;
        }
        await tx.done;
        removeCheckpoint(raw);
      } else content = (await db.get("saved", storageKey)) ?? null;
      backend = "browser";
      if (!localEdition) {
        if ((await db.get("saved", sourceKey)) === "pages-v1") source = sourceKey;
        else if ((await db.get("saved", previousKey)) === "pages-v1") source = previousKey;
      }
    } else {
      content = localStorage.getItem(storageKey);
      backend = "local";
    }
  }
  const p = content ? decode(content) : initial();
  expected = p.updated;
  return p;
}
export function persist(p: Progress) {
  const data = localRecord(p);
  if (backend === "browser") {
    pending.set(p.updated, data);
    // pagehide can be skipped on a fast reload or forced close.
    checkpoint();
  }
  const next = writeLine
    .then(async () => {
      const check = (s: string | null) => {
        if ((s ? JSON.parse(s).updated : 0) !== expected)
          throw Error("其他窗口已保存进度。可先导出本页记录，刷新后再合并。");
      };
      if (backend === "app") await bridge!.postMessage({ task: "save", payload: data, expected });
      else if (backend === "browser") {
        const db = await dbPromise;
        const tx = db!.transaction("saved", "readwrite");
        check(await tx.store.get(storageKey));
        await tx.store.put(data, storageKey);
        await tx.done;
      } else if (backend === "local") {
        check(localStorage.getItem(storageKey));
        localStorage.setItem(storageKey, data);
      } else throw Error("记录未载入。请导出备份。");
      expected = p.updated;
    })
    .finally(() => {
      pending.delete(p.updated);
      if (backend === "browser" && expected === p.updated && !pending.size) {
        const raw = readCheckpoint();
        if (raw) {
          try {
            if (JSON.parse(raw).data === data) removeCheckpoint(raw);
          } catch {
            /* Invalid checkpoint, ignored. */
          }
        }
      }
    });
  writeLine = next.catch(() => {});
  return next;
}
export async function exportProgress(p: Progress) {
  const payload = JSON.stringify(p);
  if (bridge) return bridge.postMessage({ task: "export", payload });
  const url = URL.createObjectURL(new Blob([payload], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = release + ".json";
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 15000);
}
let plateText: string | undefined;
function localPlates() {
  return (plateText ??= document.getElementById("kgene-plates")!.textContent!);
}
export const usingPrevious = () => source === previousKey;
export const importedCount = () =>
  usingPrevious() ? previousIds.length : source ? Object.keys(packInfo.pages).length : 0;
export const hasSource = (id?: string) =>
  !publicOffline && (localEdition || (!!source && (!id || !usingPrevious() || previousIds.includes(id))));
export async function getImage(id: string) {
  if (!Object.hasOwn(packInfo.pages, id)) throw Error("页码不存在");
  if (!hasSource(id)) throw Error("当前版本尚未导入此页。");
  if (native) return "./pages/" + id + ".webp";
  const [from, length] = packInfo.pages[id];
  const data = portable
    ? localPlates().slice(from, from + length)
    : source
      ? await (await dbPromise)?.get("saved", pageKey(id, source))
      : null;
  if (!data || data.length !== length) throw Error("原页缺失，请重新导入本地版本。");
  return "data:image/webp;base64," + data;
}
export async function installSource(file: File) {
  if (localEdition) throw Error("请在网页版管理精选原页。");
  if (!packInfo.size || file.size < packInfo.size || file.size > packInfo.size + 24_000_000)
    throw Error("请选择本版完整的离线 HTML 文件。");
  const last = await file.slice(-256).text(),
    end = last.lastIndexOf("</script>");
  if (end < 0) throw Error("文件结尾不完整");
  const to = file.size - (last.length - end),
    data = file.slice(to - packInfo.size, to);
  const b = new Uint8Array(await data.arrayBuffer());
  const hash = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", b)), (v) =>
    v.toString(16).padStart(2, "0"),
  ).join("");
  if (hash !== packInfo.digest) throw Error("文件和当前原页版本不匹配，未导入。");
  const db = await dbPromise;
  if (!db) throw Error("此浏览器无法保存原页，可直接在电脑打开离线版。");
  // WebKit can reject Blob records in private data stores. Store one ASCII
  // string per page and commit the index with them, without reading every image at startup.
  const decoder = new TextDecoder("utf-8", { fatal: true });
  try {
    const tx = db.transaction("saved", "readwrite");
    await Promise.all([
      tx.done,
      ...Object.entries(packInfo.pages).map(([id, [offset, n]]) =>
        tx.store.put(decoder.decode(b.subarray(offset, offset + n)), pageKey(id)),
      ),
      tx.store.put("pages-v1", sourceKey),
      ...(usingPrevious()
        ? [...previousIds.map((id) => tx.store.delete(pageKey(id, previousKey))), tx.store.delete(previousKey)]
        : []),
    ]);
    source = sourceKey;
  } catch {
    throw Error("浏览器无法保存这套原页。请检查可用储存空间，或直接在电脑打开离线版。");
  }
}
export async function removeSource() {
  if (localEdition || !source) return;
  const pack = source,
    ids = usingPrevious() ? previousIds : Object.keys(packInfo.pages);
  const db = await dbPromise;
  if (db) {
    const tx = db.transaction("saved", "readwrite");
    await Promise.all([tx.done, ...ids.map((id) => tx.store.delete(pageKey(id, pack))), tx.store.delete(pack)]);
  }
  source = undefined;
}
