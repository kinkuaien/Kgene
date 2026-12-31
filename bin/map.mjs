import fs from "node:fs";
import { pathToFileURL } from "node:url";
import { sources, getContent, readJSON, project } from "./content.mjs";

export const uid = (ch, index) => ch + "-U" + String(index + 1).padStart(2, "0");
export const pid = (ch, n) => ch + "-P" + String(n).padStart(3, "0");

export function courseMap() {
  const atlas = getContent(),
    plates = readJSON("planning/page-index.json").pages;
  return sources.map((s, i) => {
    const chapters = atlas[s.id];
    const records = chapters.map((u, j) => {
      const refPages = new Set(u.blocks.flatMap((b) => b.pages));
      const pageNumbers = Array.from({ length: u.end + 1 - u.start }, (_, k) => k + u.start);
      const count = pageNumbers.filter((n) => Object.hasOwn(plates, pid(s.id, n))).length;
      return {
        unit: uid(s.id, j),
        title: u.title,
        pages: [u.start, u.end],
        images: count,
        blocks: u.blocks.map((b, k) => ({
          title: b.title,
          path: "#/" + uid(s.id, j) + "/1/" + k,
          pages: b.pages,
        })),
        examplePages: u.worked.source ?? [],
        indexOnly: pageNumbers.filter((n) => !refPages.has(n)),
      };
    });
    return {
      chapter: s.id,
      title: project.chapters[i],
      format: s.format,
      total: s.count,
      hidden: s.hidden,
      units: records,
    };
  });
}
export const mapFile = "planning/course-map.json";
export const serializeMap = (data) => "[\n" + data.map((c) => JSON.stringify(c)).join(",\n") + "\n]\n";
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  fs.writeFileSync(mapFile, serializeMap(courseMap()));
  console.log("已生成章节、单元、讲解和课件页码对应表。");
}
