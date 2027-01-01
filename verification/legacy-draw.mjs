// The only changes to an old draw are two phrases explaining one-copy
// transmission in C01. Compare all other data against the original releases.
export function oldWording(key, q) {
  if (key !== "C01-U01") return q;
  const p = q.guide[1];
  return {
    ...q,
    guide: [
      q.guide[0],
      {
        ...p,
        ask: p.ask.replace(
          "新亲本各有两份等位基因，每次各传一份。",
          "把每个新亲本传出的两份等位基因分别列开。",
        ),
        hint: p.hint.replace(
          "亲本的两个拷贝即使版本相同，也要保留两个等可能位置。",
          "即使同一亲本传出的两份相同，也要保留两个等可能位置。",
        ),
      },
      ...q.guide.slice(2),
    ],
  };
}
