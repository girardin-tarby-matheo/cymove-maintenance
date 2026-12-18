import type { Part } from "../lib/types";
import { PART_DEFS } from "../lib/parts";

type Props = { part: Part; brightness: number; short: boolean };

function Lamp({ cx, cy, r, b }: { cx: number; cy: number; r: number; b: number }) {
  const on = b > 0.05;
  return (
    <g>
      {on && <circle cx={cx} cy={cy} r={r * (1.6 + b)} fill="#fde047" opacity={Math.min(0.55, 0.25 + b * 0.3)} filter="url(#glow)" />}
      <circle cx={cx} cy={cy} r={r} fill={on ? "#fef08a" : "#e2e8f0"} stroke="#64748b" strokeWidth={2} opacity={on ? 1 : 0.9} />
      <path
        d={`M ${cx - r * 0.45} ${cy + r * 0.2} q ${r * 0.22} ${-r * 0.6} ${r * 0.45} 0 q ${r * 0.22} ${-r * 0.6} ${r * 0.45} 0`}
        fill="none"
        stroke={on ? "#f59e0b" : "#94a3b8"}
        strokeWidth={2.5}
      />
    </g>
  );
}

export default function PartGlyph({ part, brightness, short }: Props) {
  const def = PART_DEFS[part.kind];
  const { width: w, height: h } = def;

  switch (part.kind) {
    case "battery":
      return (
        <g>
          <rect x={0} y={8} width={w} height={h - 8} rx={8} fill={short ? "#7f1d1d" : "#1e293b"} />
          <rect x={6} y={8} width={w - 12} height={14} rx={4} fill="#334155" />
          <rect x={18} y={0} width={24} height={10} rx={2} fill="#dc2626" />
          <rect x={98} y={0} width={24} height={10} rx={2} fill="#0f172a" stroke="#64748b" />
          <text x={30} y={44} textAnchor="middle" fontSize={22} fontWeight={700} fill="#fca5a5">+</text>
          <text x={110} y={44} textAnchor="middle" fontSize={22} fontWeight={700} fill="#cbd5e1">−</text>
          <text x={w / 2} y={72} textAnchor="middle" fontSize={18} fontWeight={700} fill="white">12 V</text>
        </g>
      );
    case "switch": {
      const closed = !!part.closed;
      return (
        <g>
          <rect x={0} y={0} width={w} height={h} rx={10} fill="#f8fafc" stroke="#94a3b8" strokeWidth={2} />
          <line x1={0} y1={30} x2={22} y2={30} stroke="#475569" strokeWidth={4} />
          <line x1={88} y1={30} x2={110} y2={30} stroke="#475569" strokeWidth={4} />
          <circle cx={22} cy={30} r={5} fill="#475569" />
          <circle cx={88} cy={30} r={5} fill="#475569" />
          <line
            x1={22}
            y1={30}
            x2={closed ? 88 : 80}
            y2={closed ? 30 : 4}
            stroke={closed ? "#16a34a" : "#dc2626"}
            strokeWidth={6}
            strokeLinecap="round"
          />
          <text x={w / 2} y={h - 6} textAnchor="middle" fontSize={12} fontWeight={700} fill={closed ? "#16a34a" : "#dc2626"}>
            {closed ? "FERMÉ" : "OUVERT"}
          </text>
        </g>
      );
    }
    case "lamp":
      return (
        <g>
          <line x1={10} y1={100} x2={32} y2={74} stroke="#64748b" strokeWidth={3} />
          <line x1={70} y1={100} x2={48} y2={74} stroke="#64748b" strokeWidth={3} />
          <rect x={26} y={62} width={28} height={16} rx={3} fill="#94a3b8" />
          <Lamp cx={40} cy={36} r={28} b={brightness} />
        </g>
      );
    case "fuse":
      return (
        <g>
          <rect x={0} y={14} width={w} height={22} rx={4} fill="#e2e8f0" />
          <rect x={22} y={2} width={46} height={46} rx={6} fill={part.blown ? "#94a3b8" : "#3b82f6"} stroke="#1e3a8a" strokeWidth={2} />
          <text x={45} y={31} textAnchor="middle" fontSize={15} fontWeight={700} fill="white">15A</text>
          {part.blown && (
            <g stroke="#dc2626" strokeWidth={5} strokeLinecap="round">
              <line x1={26} y1={6} x2={64} y2={44} />
              <line x1={64} y1={6} x2={26} y2={44} />
            </g>
          )}
        </g>
      );
    case "ground":
      return (
        <g>
          <rect x={0} y={20} width={w} height={30} rx={4} fill="#cbd5e1" stroke="#64748b" />
          <line x1={30} y1={0} x2={30} y2={22} stroke="#334155" strokeWidth={4} />
          <g stroke="#334155" strokeWidth={3}>
            <line x1={12} y1={28} x2={48} y2={28} />
            <line x1={18} y1={35} x2={42} y2={35} />
            <line x1={24} y1={42} x2={36} y2={42} />
          </g>
        </g>
      );
    case "splice":
      return <rect x={0} y={4} width={w} height={16} rx={6} fill="#111827" />;
    case "fusebox":
      return (
        <g>
          <rect x={0} y={0} width={w} height={h} rx={10} fill="#e2e8f0" stroke="#64748b" strokeWidth={2} />
          <text x={12} y={22} fontSize={15} fontWeight={700} fill="#334155">1016</text>
          <line x1={0} y1={45} x2={150} y2={45} stroke="#64748b" strokeWidth={3} />
          <rect x={52} y={28} width={46} height={34} rx={5} fill={part.blown ? "#94a3b8" : "#3b82f6"} stroke="#1e3a8a" strokeWidth={2} />
          <text x={75} y={50} textAnchor="middle" fontSize={13} fontWeight={700} fill="white">F39</text>
          <text x={75} y={80} textAnchor="middle" fontSize={12} fill="#334155">15 A</text>
          <rect x={128} y={28} width={22} height={34} rx={3} fill="#111827" />
          <text x={139} y={22} textAnchor="middle" fontSize={11} fontWeight={700} fill="#111827">NO</text>
          {part.blown && (
            <g stroke="#dc2626" strokeWidth={5} strokeLinecap="round">
              <line x1={54} y1={30} x2={96} y2={60} />
              <line x1={96} y1={30} x2={54} y2={60} />
            </g>
          )}
        </g>
      );
    case "foglamps":
      return (
        <g>
          <rect x={0} y={0} width={w} height={h} rx={12} fill="#f1f5f9" stroke="#64748b" strokeWidth={2} />
          <rect x={0} y={20} width={22} height={86} rx={3} fill="#111827" />
          <text x={11} y={14} textAnchor="middle" fontSize={11} fontWeight={700} fill="#111827">NO</text>
          <Lamp cx={75} cy={55} r={26} b={brightness} />
          <Lamp cx={135} cy={55} r={26} b={brightness} />
          <text x={105} y={108} textAnchor="middle" fontSize={14} fontWeight={700} fill="#334155">173</text>
        </g>
      );
  }
}
