const LETTERS: [string, string][] = [
  ["G", "#4285f4"],
  ["o", "#ea4335"],
  ["o", "#fbbc05"],
  ["g", "#4285f4"],
  ["l", "#34a853"],
  ["e", "#ea4335"],
  ["C", "#4285f4"],
  ["o", "#ea4335"],
  ["p", "#fbbc05"],
  ["y", "#34a853"],
];

export function Logo({ small }: { small?: boolean }) {
  return (
    <h1 className={small ? "logo logo-small" : "logo"}>
      {LETTERS.map(([letter, color], i) => (
        <span key={i} style={{ color }}>
          {letter}
        </span>
      ))}
    </h1>
  );
}
