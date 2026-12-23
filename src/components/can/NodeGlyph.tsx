import type { NodeId } from "../../lib/can";

const LINE = "#64748b";

/** Dessin de chaque calculateur, dans le même style que les pièces du plateau. */
export default function NodeGlyph({ id, className }: { id: NodeId; className?: string }) {
  return (
    <svg viewBox="0 0 96 72" className={className} aria-hidden>
      {DRAWINGS[id]}
    </svg>
  );
}

const DRAWINGS: Record<NodeId, React.ReactNode> = {
  // Boîtier de servitude avec ses fusibles.
  boitier: (
    <g>
      <rect x={8} y={8} width={80} height={56} rx={7} fill="#e2e8f0" stroke={LINE} strokeWidth={2} />
      {["#3b82f6", "#dc2626", "#f59e0b", "#3b82f6"].map((c, i) => (
        <rect key={i} x={17 + i * 16} y={17} width={11} height={17} rx={2} fill={c} />
      ))}
      <rect x={17} y={43} width={27} height={12} rx={2} fill="#111827" />
      <rect x={50} y={43} width={26} height={12} rx={2} fill="#94a3b8" />
    </g>
  ),
  // Bloc moteur : cache, bloc, poulie.
  moteur: (
    <g stroke="#475569" strokeWidth={2}>
      <rect x={26} y={7} width={46} height={12} rx={3} fill="#dc2626" stroke="#991b1b" />
      <path d="M20 19 H78 V48 L70 63 H28 L20 48 Z" fill="#cbd5e1" />
      <path d="M36 27 V46 M49 27 V46 M62 27 V46" stroke="#94a3b8" strokeWidth={5} strokeLinecap="round" />
      <rect x={78} y={27} width={11} height={16} rx={2} fill="#94a3b8" />
      <circle cx={18} cy={46} r={12} fill="#334155" />
      <circle cx={18} cy={46} r={4} fill="#cbd5e1" stroke="none" />
    </g>
  ),
  // Disque et étrier.
  freins: (
    <g>
      <circle cx={46} cy={36} r={30} fill="#cbd5e1" stroke={LINE} strokeWidth={2} />
      <circle cx={46} cy={36} r={14} fill="#94a3b8" stroke={LINE} strokeWidth={2} />
      <circle cx={46} cy={36} r={4} fill="#334155" />
      {[60, 105, 150, 195, 240, 285].map((a) => (
        <circle key={a} cx={46 + 22 * Math.cos((a * Math.PI) / 180)} cy={36 + 22 * Math.sin((a * Math.PI) / 180)} r={2.4} fill={LINE} />
      ))}
      <path d="M62 8 A32 32 0 0 1 72 56 L62 48 A20 20 0 0 0 56 19 Z" fill="#dc2626" stroke="#991b1b" strokeWidth={2} strokeLinejoin="round" />
    </g>
  ),
  // Volant.
  direction: (
    <g>
      <circle cx={48} cy={36} r={27} fill="none" stroke="#1e293b" strokeWidth={8} />
      <path d="M24 34 H72 M48 38 V61" stroke="#475569" strokeWidth={8} />
      <rect x={35} y={26} width={26} height={19} rx={7} fill="#334155" stroke="#1e293b" strokeWidth={2} />
      <circle cx={48} cy={35.5} r={3.5} fill="#cbd5e1" />
    </g>
  ),
  // Capteur radar et ses ondes.
  radar: (
    <g>
      <rect x={10} y={14} width={40} height={44} rx={6} fill="#1e293b" />
      <rect x={16} y={20} width={28} height={32} rx={3} fill="#334155" />
      <path d="M58 26 A15 15 0 0 1 58 46 M67 18 A26 26 0 0 1 67 54 M76 10 A38 38 0 0 1 76 62" fill="none" stroke="#08a1d4" strokeWidth={4} strokeLinecap="round" />
    </g>
  ),
};
