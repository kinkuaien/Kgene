import { clamp, seq } from "./math.ts";

// One letter is one chromosome, whether or not its sister chromatids are still joined.
export function division(meiosis: boolean, stage: number, opposite: boolean) {
  const phase = clamp(stage, 0, meiosis ? 3 : 2);
  const half = meiosis && phase >= 2;
  const copied = phase === 1 || (meiosis && phase === 2);
  const pole = opposite ? ["Ab", "aB"] : ["AB", "ab"];
  const whole = "AaBb";
  const cells =
    phase < 2 ? [whole] : !meiosis ? [whole, whole] : phase === 2 ? pole : pole.flatMap((g) => [g, g]);
  const chromosomes = cells[0].length;
  const dna = chromosomes * (copied ? 2 : 1);
  return { cells, chromosomes, dna, c: dna / 2, copied, ploidy: half ? "n" : "2n", pole };
}

export type FlyCross = "red" | "f1" | "white" | "secondary";
export const flyGametes = {
  red: { eggs: ["X⁺"], sperm: ["Xʷ", "Y"] },
  f1: { eggs: ["X⁺", "Xʷ"], sperm: ["X⁺", "Y"] },
  white: { eggs: ["Xʷ", "XʷXʷ", "O"], sperm: ["X⁺", "Y"] },
  secondary: { eggs: ["Xʷ", "XʷY", "XʷXʷ", "Y"], sperm: ["X⁺", "Y"] },
};
export function flyResult(cross: FlyCross, eggIndex: number, spermIndex: number) {
  const gametes = flyGametes[cross];
  const egg = gametes.eggs[eggIndex],
    sperm = gametes.sperm[spermIndex];
  const all = egg + sperm;
  const x = (all.match(/X/g) || []).length,
    y = (all.match(/Y/g) || []).length;
  const sex = x === 2 ? "雌蝇" : x === 1 ? "雄蝇" : "";
  const eye = x !== 1 && x !== 2 ? "" : all.includes("⁺") ? "红眼" : "白眼";
  const type = "X".repeat(x) + "Y".repeat(y) + (x === 1 && !y ? "O" : "");
  const result = x === 0 ? "无 X，不能存活" : x === 3 ? "三条 X，活力很低" : eye + sex;
  const rare = (cross === "white" && eggIndex > 0) || (cross === "secondary" && eggIndex > 1);
  return { egg, sperm, x, y, sex, eye, type, result, rare };
}

export type System = "果蝇" | "人类" | "鸟类" | "蝗虫" | "西方蜜蜂";
export function sexSystem(system: System) {
  if (system === "鸟类") return { eggs: ["Z", "W"], sperm: ["Z"] };
  if (system === "蝗虫") return { eggs: ["X"], sperm: ["X", "O"] };
  if (system === "西方蜜蜂") return { eggs: ["16 条"], sperm: ["未受精", "16 条"] };
  return { eggs: ["X", "XX", "O"], sperm: ["X", "Y"] };
}
export function sexOutcome(system: System, eggIndex: number, spermIndex: number) {
  const { eggs, sperm } = sexSystem(system);
  const egg = eggs[eggIndex],
    father = sperm[spermIndex];
  if (system === "西方蜜蜂")
    return {
      egg,
      father,
      type: spermIndex ? "2n＝32" : "n＝16",
      outcome: spermIndex ? "通常为雌蜂" : "通常为雄蜂",
      reason: spermIndex
        ? "受精卵获得两套染色体，性别决定位点杂合时发育为雌蜂。蜂王与工蜂均可为二倍体。"
        : "未受精卵只得到母方的一套染色体。这里讨论通常的单倍体雄蜂。",
    };
  if (system === "鸟类")
    return {
      egg,
      father,
      type: egg === "W" ? "ZW" : "ZZ",
      outcome: egg === "W" ? "雌鸟" : "雄鸟",
      reason:
        "雄鸟只给 Z。雌鸟给出 " + egg + "，所以后代得到 " + (egg === "W" ? "ZW" : "ZZ") + "，雌鸟是异配性别。",
    };
  if (system === "蝗虫")
    return {
      egg,
      father,
      type: father === "O" ? "XO" : "XX",
      outcome: father === "O" ? "雄虫" : "雌虫",
      reason:
        "以 22 条常染色体为例，卵有 12 条，精子有 " +
        (father === "O" ? "11" : "12") +
        " 条，合子共 " +
        (father === "O" ? "23" : "24") +
        " 条。O 表示没有性染色体。",
    };
  const x = (egg === "O" ? 0 : egg.length) + Number(father === "X");
  const hasY = father === "Y";
  const type = "X".repeat(x) + (hasY ? "Y" : x === 1 ? "O" : "");
  if (x === 0)
    return {
      egg,
      father,
      type: "仅有 Y",
      outcome: "缺少 X",
      reason: "Y 不能替代 X 上的必需基因。此组合不能正常发育，不宜据 Y 推断性别。",
    };
  if (system === "果蝇")
    return {
      egg,
      father,
      type,
      outcome: x === 3 ? "活力很低" : x === 2 ? "雌蝇" : hasY ? "雄蝇" : "不育雄蝇",
      reason:
        "两套常染色体，经典比值为 " +
        x +
        " ÷ 2 ＝ " +
        x / 2 +
        "。" +
        (x === 3
          ? "高于常见雌蝇的 1，不能按普通 XX 雌蝇处理。"
          : x === 1 && !hasY
            ? "一条 X 对应雄性，缺少 Y 会影响精子形成。"
            : "果蝇的 Y 参与雄性育性，性别分化主要看 X 剂量。"),
    };
  return {
    egg,
    father,
    type,
    outcome: hasY ? "通常为男性" : "通常为女性",
    reason: hasY
      ? "假定 Y 带有功能正常的 SRY 且下游通路正常，通常启动睾丸分化。"
      : "假定无异位 SRY 且其他调控正常。人类不能套用果蝇的 X 与常染色体比值规则。",
  };
}

export type Inheritance = "X 隐性" | "X 显性" | "Y 连锁";
export function inheritance(mode: Inheritance, mother: number, father: number) {
  const onY = mode === "Y 连锁";
  const eggs = seq(2).map((i) => (onY ? "X" : i < mother ? "Xᵐ" : "X⁺"));
  const sperm = [onY ? "X" : father ? "Xᵐ" : "X⁺", onY ? (father ? "Yᵐ" : "Y⁺") : "Y"];
  const rows = eggs.map((egg) =>
    sperm.map((p, index) => {
      const son = index === 1;
      const copies = Number(egg === "Xᵐ") + Number(p.includes("ᵐ"));
      const expresses = mode === "X 隐性" && !son ? copies === 2 : copies > 0;
      return { son, genotype: egg + p, copies, expresses };
    }),
  );
  return { eggs, sperm, rows };
}

export function dosage(copies: number, escapePercent: number) {
  return { barr: copies - 1, activity: 100 + (copies - 1) * escapePercent };
}

export const pBands = ["p11", "p12", "p13", "p14", "p15"];
export const qBands = ["q11", "q12", "q13", "q14", "q15", "q16", "q17"];
export const changes = ["原结构", "短臂末端缺失", "短臂重复", "短臂倒位", "整条缺少"] as const;
export function karyotype(change: (typeof changes)[number], target: string) {
  let p = pBands,
    q = qBands;
  if (change === "短臂末端缺失") p = pBands.slice(0, 3);
  if (change === "短臂重复") p = [...pBands.slice(0, 3), "p12", "p13", ...pBands.slice(3)];
  if (change === "短臂倒位") p = ["p11", "p14", "p13", "p12", "p15"];
  if (change === "整条缺少") {
    p = [];
    q = [];
  }
  const matches = [...p, ...q].filter((b) => b === target).length;
  return { p, q, copies: 1 + matches, total: p.length ? 46 : 45 };
}

export function unequal(copies: number, offset: number) {
  const shift = clamp(offset, 0, copies - 1);
  return { shift, larger: copies + shift, smaller: copies - shift };
}

export const arm = "ABCDEFG";
export function deletion(start: number, end: number, normal: boolean, threshold: number) {
  const lost = arm.slice(start, end + 1);
  const exposed = lost.includes("D");
  const functional = Number(!exposed) + Number(normal);
  const status =
    functional >= threshold
      ? "功能足够"
      : !normal && exposed && threshold === 1
        ? "假显性"
        : functional === 1
          ? "单倍剂量不足"
          : "无功能拷贝";
  return { lost, exposed, functional, physical: exposed ? 1 : 2, status, terminal: end === arm.length - 1 };
}

// Distal-to-distal order of markers. The dot denotes one functional centromere.
// After exchange within the loop, the two homologous cuts face opposite ways.
export const reference = "ABC●DEFGH";
export const inversions = ["DEFG", "EFG", "BC●DEF", "C●DE"] as const;
function reverse(x: string) {
  return [...x].reverse().join("");
}
export function inversion(region: (typeof inversions)[number]) {
  const i = reference.indexOf(region),
    j = i + region.length;
  const inverted = reference.slice(0, i) + reverse(region) + reference.slice(j);
  const cut = reference.indexOf(region.includes("●") ? "D" : "E") + 1;
  const mirror = i + j - cut;
  const normalArms = [reference.slice(0, cut), reference.slice(cut)];
  const flippedArms = [inverted.slice(0, mirror), inverted.slice(mirror)];
  const products = [
    [normalArms[0], reverse(flippedArms[0])],
    [reverse(flippedArms[1]), normalArms[1]],
  ];
  const centers = products.map((p) => p.join("").split("●").length - 1);
  return { inverted, i, j, cut, mirror, products, centers, peri: region.includes("●") };
}

export const translocated = ["AB", "CD", "AD", "CB"];
export const poles = [
  [
    [0, 1],
    [2, 3],
  ],
  [
    [0, 3],
    [1, 2],
  ],
  [
    [0, 2],
    [1, 3],
  ],
];
export function segregation(direction: number, side: number, fertilized: boolean) {
  const chosen = poles[direction][side];
  const segments = chosen.map((i) => translocated[i]);
  const goal = fertilized ? 2 : 1;
  const doses = [..."ABCD"].map((k) => segments.filter((s) => s.includes(k)).length + goal - 1);
  const gain = "ABCD"[doses.indexOf(goal + 1)],
    loss = "ABCD"[doses.indexOf(goal - 1)];
  return { chosen, segments, doses, goal, gain, loss, balanced: doses.every((n) => n === goal) };
}

export const genomes = ["AA", "AAA", "AAAA", "AB", "AABB", "AABBDD"] as const;
export function ploidy(genome: (typeof genomes)[number], x: number, extras: number) {
  const triploid = genome === "AAA",
    unpaired = genome === "AB",
    size = genome.length * x;
  const added = clamp(extras, 0, x);
  const gamete = unpaired ? null : triploid ? x + added : size / 2;
  const uniform = !unpaired && (!triploid || added === 0 || added === x);
  return { size, gamete, uniform, added, triploid, unpaired, probability: 2 / 2 ** x };
}

export const errors = ["正常分离", "减Ⅰ不分离", "减Ⅱ不分离"] as const;
export function nondisjunction(mode: (typeof errors)[number], n: number, fertilized: boolean) {
  const first = mode === "减Ⅰ不分离" ? ["AB", ""] : ["A", "B"];
  const gametes = mode === "减Ⅱ不分离" ? ["AA", "", "B", "B"] : first.flatMap((p) => [p, p]);
  const ends = gametes.map((g) => g + (fertilized ? "C" : ""));
  const totals = gametes.map((g) => n * (fertilized ? 2 : 1) + g.length - 1);
  return { first, gametes, ends, totals, abnormal: gametes.filter((g) => g.length !== 1).length };
}

export const robChoices = ["14＋21", "T", "T＋21", "T＋14", "14", "21"] as const;
export function robertsonian(choice: (typeof robChoices)[number]) {
  const parts = choice.split("＋");
  const q14 = 1 + Number(parts.includes("T")) + Number(parts.includes("14"));
  const q21 = 1 + Number(parts.includes("T")) + Number(parts.includes("21"));
  return { q14, q21, total: 44 + parts.length, parts, balanced: q14 === 2 && q21 === 2 };
}

export const movedSegments = ["BC", "CD", "BCD"] as const;
export function insertion(segment: (typeof movedSegments)[number], slot: number, flipped: boolean) {
  const source = "ABCDE",
    recipient = "KLMNO";
  const start = source.indexOf(segment);
  const placed = flipped ? reverse(segment) : segment;
  const donor = source.replace(segment, "");
  const result = recipient.slice(0, slot) + placed + recipient.slice(slot);
  const junctions = [
    source[start - 1] + source[start + segment.length],
    recipient[slot - 1] + placed[0],
    placed[placed.length - 1] + recipient[slot],
  ];
  return { source, recipient, start, placed, donor, result, junctions };
}
