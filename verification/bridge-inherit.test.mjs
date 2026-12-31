import test from "node:test";
import assert from "node:assert/strict";
import { inheritBridges } from "../app/bridge-inherit.ts";
import { seeded } from "../labs/math.ts";

function check(id, solve) {
  const variant = inheritBridges[id].practice;
  test(id + " " + variant.title, () => {
    const prompts = new Set();
    for (const rng of [
      () => 0,
      () => 0.5,
      () => 1 - Number.EPSILON,
      ...Array.from({ length: 256 }, (_, i) => seeded(i)),
    ]) {
      const q = variant.make(rng),
        v = q.figure.items.map(([, n]) => n);
      prompts.add(q.prompt);
      const expected = solve(v, q.prompt);
      assert.ok(Math.abs(q.answer - expected) <= q.tolerance, q.prompt + " 预期 " + expected);
    }
    assert.ok(prompts.size >= 5);
  });
}
const num = parseFloat;
check("C01-U02", ([parents, n, target], s) => {
  assert.equal(parents, "Rr × Rr");
  assert.ok(s.includes(n + "子代") && s.includes("开" + target));
  return (num(n) * ["RR", "Rr", "rR", "rr"].filter((g) => g === (target === "红花" ? "RR" : "rr")).length) / 4;
});
check("C02-U02", ([a, b], s) => {
  assert.ok(s.includes("平滑 " + a + " 粒、皱褶 " + b + " 粒"));
  return (3 * b - a) / 4;
});
check("C02-U03", ([parents, n], s) => {
  assert.equal(parents, "Aa × Aa");
  assert.ok(s.includes(n));
  const smooth = ["AA", "Aa", "aA", "aa"].filter((x) => x.includes("A"));
  return (num(n) * smooth.filter((x) => x.includes("a")).length) / smooth.length;
});
check("C02-U05", ([parent, target, n], s) => {
  assert.ok(s.includes(parent) && s.includes(target) && s.includes(n));
  assert.match(target, /^hhRR(ll(TT)?)?$/);
  assert.equal(target.length, parent.length);
  let total = num(n);
  for (let i = 0; i < parent.length; i += 2) {
    const locus = parent.slice(i, i + 2);
    assert.ok(locus.includes(target[i]) && locus[0] !== locus[1]);
    total *= 4;
  }
  return total;
});
check("C02-U06", (obs, s) => {
  assert.ok(s.includes(obs.join("、")));
  const total = obs.reduce((a, b) => a + b);
  const expected = [0.5625, 0.1875, 0.1875, 0.0625].map((f) => f * total);
  assert.ok(Math.min(...expected) >= 5);
  return obs.reduce((x, n, i) => x + (n - expected[i]) ** 2 / expected[i], 0);
});
check("C02-U07", ([, affected, n], s) => {
  assert.equal(affected, "1 名");
  assert.ok(s.includes(n + "子代均未表现"));
  let all = 1,
    carriers = 1;
  for (let i = 0; i < num(n); i++) {
    all *= 3;
    carriers *= 2;
  }
  return (100 * carriers) / all;
});
check("C02-U08", (types, s) => {
  assert.ok(s.includes(types.join("")));
  let matches = 0;
  for (let mask = 0; mask < 64; mask++) {
    if (
      types.every((t, i) => {
        const copies = ((mask >> (2 * i)) & 1) + ((mask >> (2 * i + 1)) & 1);
        return t.endsWith("_") ? copies > 0 : t === t.toLowerCase() ? copies === 0 : copies === 1;
      })
    )
      matches++;
  }
  return (100 * matches) / 64;
});
check("C03-U01", ([a, b, c], s) => {
  assert.ok(s.includes("红花 " + a + " 株、粉花 " + b + " 株、白花 " + c + " 株"));
  return (a + b) / c;
});
check("C03-U02", ([abo, rh, target], s) => {
  assert.ok(s.includes(abo) && s.includes(rh) && s.includes(target));
  const [a, b] = abo.split(" × "),
    [d, e] = rh.split(" × ");
  let hit = 0;
  for (const x of a)
    for (const y of b)
      for (const z of d)
        for (const w of e) if (x + y === "AB" && (z + w === "dd") === target.endsWith("阴性")) hit++;
  return (hit * 100) / 16;
});
function enumerate(other) {
  const results = [];
  for (let m = 0; m < 16; m++) {
    let g = "";
    for (let i = 0; i < 2; i++)
      g += ["AaBb"[2 * i + ((m >> (2 * i)) & 1)], other[2 * i + ((m >> (2 * i + 1)) & 1)]].sort().join("");
    results.push(g);
  }
  return results;
}
check("C03-U03", ([parents, , target], s) => {
  assert.ok(s.includes(parents) && s.includes(target));
  const group = enumerate(parents.split(" × ")[1]).filter((g) => ["AAbb", "Aabb", "aaBB", "aaBb"].includes(g));
  return (100 * group.filter((g) => target.split(" 或 ").includes(g)).length) / group.length;
});
check("C03-U05", ([none, small, medium, large], s) => {
  assert.ok(s.includes([none, small, medium, large].join("、")));
  return (100 * large) / (large + medium + (s.includes("至少有中等斑") ? 0 : small));
});
check("C03-U06", ([base, step, height, target], s) => {
  assert.ok([base, step, height, target].every((x) => s.includes(x)));
  const group = enumerate("AaBb").filter(
    (g) => num(base) + num(step) * g.replace(/[ab]/g, "").length === num(height),
  );
  return (100 * group.filter((g) => g === target).length) / group.length;
});
