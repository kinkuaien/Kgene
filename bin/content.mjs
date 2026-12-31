import fs from "node:fs";
export const readJSON = (file) => JSON.parse(fs.readFileSync(file, "utf8"));
export const project = readJSON("project.json");
export const release = project.name + " v" + readJSON("package.json").version;
export const sources = readJSON("planning/sources.json");
export function getContent(preview = false) {
  return Object.fromEntries(
    sources.flatMap((s) => {
      const path = "course/" + s.id + ".json";
      if (preview && !fs.existsSync(path)) return [];
      const lessons = readJSON(path);
      if (!lessons.length) throw Error("本章缺少单元 " + s.id);
      return [[s.id, lessons]];
    }),
  );
}
