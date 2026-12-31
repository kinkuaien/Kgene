import assert from "node:assert/strict";
import fs from "node:fs";
import sharp from "sharp";
import { createHash } from "node:crypto";
import { readJSON } from "../bin/content.mjs";

const { pages, size, digest } = readJSON("planning/page-index.json");
const pack = fs.readFileSync(".local/reader/content.b64");
assert.equal(pack.length, size);
assert.equal(createHash("sha256").update(pack).digest("hex"), digest);
const dimensions = new Set();
let end = 0;
sharp.concurrency(2);
sharp.cache(false);
for (const [id, [start, length]] of Object.entries(pages)) {
  assert.equal(start, end, id + " 偏移不连续");
  const bytes = Buffer.from(pack.toString("ascii", start, start + length), "base64");
  assert.equal(bytes.readUInt32LE(4) + 8, bytes.length, id);
  const img = sharp(bytes, { failOn: "warning" });
  const meta = await img.metadata();
  assert.equal(meta.format, "webp");
  assert(meta.width >= 1499 && meta.width <= 1501 && meta.height > 300, id);
  assert(!meta.exif && !meta.iptc && !meta.xmp, id);
  dimensions.add(meta.width + "×" + meta.height);
  const pixel = await img.resize(1, 1).raw().toBuffer();
  assert(pixel.length >= 3, id);
  end += length;
}
assert.equal(end, size);
console.log(
  "WebP 逐张解码、顺序、尺寸及元数据通过",
  Object.keys(pages).length,
  "张",
  [...dimensions].join("、"),
);
