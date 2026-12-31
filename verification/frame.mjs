import assert from "node:assert/strict";
export const checkText = (s, key) => {
  assert.ok(
    typeof s === "string" &&
      s.trim() &&
      !/undefined|\[object Object\]|NaN|Infinity|<\/?script|TODO|待补/.test(s),
    key + " " + s,
  );
};
const checkValue = (s, key) => (typeof s === "number" ? assert(Number.isFinite(s), key) : checkText(s, key));
export function verifyFrame(f, key) {
  checkText(f.title, key);
  switch (f.kind) {
    case "table":
    case "tracks":
      if (f.kind === "table") {
        assert(f.headers.length > 0 && f.headers.length <= 4, key);
        f.headers.forEach((v) => checkText(v, key));
      }
      assert(f.rows.length >= 1 && f.rows.length <= 8, key);
      for (const [name, values] of f.rows) {
        checkText(name, key);
        if (f.kind === "table") assert.equal(values.length, f.headers.length, key);
        else assert.ok(values.length >= 2 && values.length <= 12, key);
        values.forEach((v) => checkValue(v, key));
      }
      break;
    case "tree":
      checkText(f.root, key);
      assert.ok(f.rows.length >= 2 && f.rows.length <= 4, key);
      for (const row of f.rows) {
        assert.equal(row.length, 3, key);
        row.forEach((v) => checkText(v, key));
      }
      break;
    default: {
      assert(["parts", "bars", "pairs", "path"].includes(f.kind), key);
      assert(f.items.length >= 2 && f.items.length <= 8, key);
      assert(!f.focus || f.focus.every((i) => Number.isInteger(i) && i >= 0 && i < f.items.length), key);
      const quantitative = f.kind === "parts" || f.kind === "bars";
      for (const [name, value] of f.items) {
        checkText(name, key);
        checkValue(value, key);
        if (quantitative) assert(typeof value === "number" && value >= 0, key);
      }
      if (f.kind === "parts")
        assert(
          f.items.some((i) => i[1] > 0),
          key,
        );
    }
  }
}
