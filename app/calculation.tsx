export function Calculation({ line }: { line: string }) {
  return (
    <>
      {line.split(/(\^(?:[+−-]?\d+|\([−\d+ -]+\)))/g).map((part, i) =>
        i % 2 === 1 ? (
          <sup key={i}>
            <span className="power-label">的</span>
            {part.slice(1)}
            <span className="power-label">次方</span>
          </sup>
        ) : (
          part
        ),
      )}
    </>
  );
}
