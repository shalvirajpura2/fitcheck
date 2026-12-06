// tiny css-only confetti burst (lime + black squares), no deps
const PIECES = Array.from({ length: 24 }, (_, i) => {
  const angle = (i / 24) * 2 * Math.PI;
  const dist = 90 + (i % 4) * 25;
  return { x: Math.round(Math.cos(angle) * dist), y: Math.round(Math.sin(angle) * dist - 40), r: (i * 47) % 360, lime: i % 2 === 0 };
});

export function Confetti() {
  return (
    <div aria-hidden className="pointer-events-none absolute top-10 left-1/2 motion-reduce:hidden">
      <style>{`@keyframes fc-burst{0%{transform:translate(0,0) rotate(0);opacity:1}100%{transform:translate(var(--x),var(--y)) rotate(var(--r));opacity:0}}`}</style>
      {PIECES.map((p, i) => (
        <span
          key={i}
          className={`absolute size-2.5 border border-black ${p.lime ? "bg-lime" : "bg-black"}`}
          style={{ "--x": `${p.x}px`, "--y": `${p.y}px`, "--r": `${p.r}deg`, animation: "fc-burst 1.1s ease-out forwards" } as React.CSSProperties}
        />
      ))}
    </div>
  );
}
