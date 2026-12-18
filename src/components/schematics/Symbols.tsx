/** Symboles normalisés, dessinés horizontalement entre x et x+60, centrés sur y. */
export type SymbolKind = "battery" | "switch" | "lamp" | "fuse" | "ground";

export function Symbol({ kind, x, y, label, closed }: { kind: SymbolKind; x: number; y: number; label?: string; closed?: boolean }) {
  const s = { stroke: "#0f172a", strokeWidth: 2.5, fill: "none" } as const;
  return (
    <g>
      {kind === "switch" && (
        <g {...s}>
          <line x1={x} y1={y} x2={x + 15} y2={y} />
          <circle cx={x + 15} cy={y} r={3} fill="#0f172a" />
          <line x1={x + 15} y1={y} x2={x + 45} y2={closed ? y : y - 16} />
          <line x1={x + 45} y1={y} x2={x + 60} y2={y} />
        </g>
      )}
      {kind === "lamp" && (
        <g {...s}>
          <line x1={x} y1={y} x2={x + 16} y2={y} />
          <circle cx={x + 30} cy={y} r={14} fill="white" />
          <path d={`M ${x + 20} ${y - 10} L ${x + 40} ${y + 10} M ${x + 40} ${y - 10} L ${x + 20} ${y + 10}`} />
          <line x1={x + 44} y1={y} x2={x + 60} y2={y} />
        </g>
      )}
      {kind === "fuse" && (
        <g {...s}>
          <line x1={x} y1={y} x2={x + 60} y2={y} />
          <rect x={x + 14} y={y - 8} width={32} height={16} fill="white" />
          <line x1={x + 14} y1={y} x2={x + 46} y2={y} />
        </g>
      )}
      {kind === "battery" && (
        <g {...s}>
          <line x1={x} y1={y} x2={x + 26} y2={y} />
          <line x1={x + 26} y1={y - 18} x2={x + 26} y2={y + 18} strokeWidth={3} />
          <line x1={x + 34} y1={y - 9} x2={x + 34} y2={y + 9} strokeWidth={6} />
          <line x1={x + 34} y1={y} x2={x + 60} y2={y} />
        </g>
      )}
      {kind === "ground" && (
        <g {...s}>
          <line x1={x} y1={y} x2={x} y2={y + 20} />
          <line x1={x - 16} y1={y + 20} x2={x + 16} y2={y + 20} />
          <line x1={x - 10} y1={y + 27} x2={x + 10} y2={y + 27} />
          <line x1={x - 4} y1={y + 34} x2={x + 4} y2={y + 34} />
        </g>
      )}
      {label && (
        <text x={kind === "ground" ? x : x + 30} y={kind === "ground" ? y + 56 : y + 36} textAnchor="middle" fontSize={14} fill="#334155">
          {label}
        </text>
      )}
    </g>
  );
}

/** Montage en ligne : +12 V → éléments → masse. */
export function ChainSchematic({ items, title }: { items: { kind: SymbolKind; label: string }[]; title: string }) {
  const step = 90;
  const width = 90 + items.length * step + 60;
  return (
    <svg viewBox={`0 0 ${width} 130`} className="h-auto w-full">
      <text x={10} y={22} fontSize={16} fontWeight={700} fill="#0f172a">{title}</text>
      <text x={14} y={72} fontSize={16} fontWeight={700} fill="#dc2626">+12 V</text>
      <line x1={66} y1={66} x2={90} y2={66} stroke="#0f172a" strokeWidth={2.5} />
      {items.map((it, i) => (
        <g key={i}>
          <Symbol kind={it.kind} x={90 + i * step} y={66} label={it.label} />
          <line x1={150 + i * step} y1={66} x2={180 + i * step} y2={66} stroke="#0f172a" strokeWidth={2.5} />
        </g>
      ))}
      <line x1={90 + items.length * step} y1={66} x2={90 + items.length * step + 20} y2={66} stroke="#0f172a" strokeWidth={2.5} />
      <Symbol kind="ground" x={110 + items.length * step} y={66} label="Masse" />
    </svg>
  );
}

/** Boucle simple : générateur, interrupteur, consommateur. */
export function LoopSchematic() {
  return (
    <svg viewBox="0 0 420 230" className="h-auto w-full">
      <g stroke="#0f172a" strokeWidth={2.5} fill="none">
        <path d="M 60 140 L 60 40 L 150 40" />
        <path d="M 210 40 L 340 40 L 340 85" />
        <path d="M 340 145 L 340 190 L 60 190 L 60 160" />
      </g>
      <g transform="rotate(90 60 150)">
        <Symbol kind="battery" x={30} y={150} />
      </g>
      <text x={24} y={155} textAnchor="end" fontSize={14} fill="#334155">G</text>
      <Symbol kind="switch" x={150} y={40} />
      <g transform="rotate(90 340 85)">
        <Symbol kind="lamp" x={340} y={85} />
      </g>
      <text x={80} y={125} fontSize={14} fill="#334155">Générateur</text>
      <text x={180} y={76} textAnchor="middle" fontSize={14} fill="#334155">Interrupteur</text>
      <text x={356} y={120} fontSize={14} fill="#334155">Lampe</text>
      <text x={200} y={214} textAnchor="middle" fontSize={14} fill="#334155">Liaisons électriques (fils)</text>
      <text x={52} y={38} textAnchor="end" fontSize={16} fontWeight={700} fill="#dc2626">+</text>
      <text x={52} y={200} textAnchor="end" fontSize={16} fontWeight={700} fill="#2563eb">−</text>
    </svg>
  );
}
