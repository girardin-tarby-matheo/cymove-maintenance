/**
 * Reproduction interactive du schéma constructeur « X44 07 » (projecteurs antibrouillard).
 * Chaque zone cliquable porte un repère (ref) partagé avec le plateau.
 */
type Box = { x: number; y: number; w: number; h: number };

export const HOTSPOTS: Record<string, Box[]> = {
  "el-209": [{ x: 66, y: 146, w: 58, h: 246 }],
  "el-1016": [{ x: 166, y: 304, w: 56, h: 26 }],
  "fuse-F39": [{ x: 166, y: 258, w: 112, h: 42 }],
  "conn-1016": [{ x: 296, y: 254, w: 34, h: 26 }, { x: 292, y: 280, w: 16, h: 36 }],
  "voie-S39": [{ x: 252, y: 300, w: 40, h: 26 }],
  "wire-9P-GR": [{ x: 308, y: 280, w: 250, h: 16 }],
  "rep-9P-GR": [{ x: 330, y: 274, w: 96, h: 28 }],
  "splice-E9P-1": [{ x: 554, y: 278, w: 52, h: 40 }],
  "wire-9P-BA": [{ x: 606, y: 280, w: 290, h: 16 }],
  "rep-9P-BA": [{ x: 790, y: 274, w: 96, h: 28 }],
  "conn-173": [{ x: 900, y: 248, w: 14, h: 120 }, { x: 912, y: 246, w: 30, h: 22 }],
  "voie-1": [{ x: 914, y: 276, w: 20, h: 24 }],
  "voie-3": [{ x: 914, y: 326, w: 20, h: 24 }],
  "lamps-173": [{ x: 968, y: 258, w: 52, h: 70 }],
  "el-173": [{ x: 980, y: 346, w: 50, h: 26 }],
  "wire-MG-NO-1": [{ x: 752, y: 332, w: 146, h: 16 }, { x: 752, y: 340, w: 16, h: 108 }, { x: 752, y: 432, w: 40, h: 16 }],
  "rep-MG-NO-1": [{ x: 790, y: 326, w: 96, h: 28 }],
  "splice-EMG-1": [{ x: 786, y: 426, w: 52, h: 40 }],
  "wire-MG-NO-2": [{ x: 836, y: 432, w: 150, h: 16 }, { x: 978, y: 440, w: 16, h: 26 }],
  "rep-MG-NO-2": [{ x: 880, y: 426, w: 96, h: 28 }],
  "masse-MG": [{ x: 962, y: 462, w: 52, h: 50 }],
};

type Props = {
  highlight?: string[];
  good?: string[];
  bad?: string[];
  onPick?: (ref: string) => void;
};

const T = ({ x, y, children, size = 17, anchor = "middle" as const, weight = 400 }: any) => (
  <text x={x} y={y} fontSize={size} textAnchor={anchor} fontWeight={weight} fontFamily="ui-monospace, monospace" fill="#111">
    {children}
  </text>
);

/** Étiquette posée sur un fil (fond blanc pour couper le trait). */
const WireLabel = ({ x, y, text }: { x: number; y: number; text: string }) => (
  <g>
    <rect x={x - 46} y={y - 11} width={92} height={22} fill="white" />
    <T x={x} y={y + 5}>{text}</T>
  </g>
);

export default function AntifogSchematic({ highlight = [], good = [], bad = [], onPick }: Props) {
  const fillFor = (ref: string) =>
    good.includes(ref) ? "#22c55e" : bad.includes(ref) ? "#ef4444" : highlight.includes(ref) ? "#facc15" : null;

  return (
    <svg viewBox="55 138 995 382" className="h-auto w-full select-none">
      <rect x={10} y={10} width={1040} height={520} fill="white" stroke="#111" strokeWidth={1.5} />

      {/* Cartouche */}
      <rect x={10} y={10} width={110} height={66} fill="none" stroke="#111" />
      <rect x={28} y={30} width={22} height={26} fill="#111" />
      <g stroke="#111" fill="none" strokeWidth={1.3}>
        {[30, 37, 43, 49, 56].map((y, i) => (
          <g key={y}>
            <path d={`M 50 ${y} L 70 ${y} L 88 ${22 + i * 10}`} />
            <circle cx={93} cy={22 + i * 10} r={4} />
          </g>
        ))}
      </g>
      <rect x={120} y={10} width={530} height={66} fill="none" stroke="#111" />
      <line x1={120} y1={43} x2={650} y2={43} stroke="#111" />
      <T x={385} y={65} size={16}>PROJECTEURS ANTIBROUILLARD</T>
      <rect x={650} y={10} width={110} height={66} fill="none" stroke="#111" />
      <T x={705} y={42} size={24}>X44</T>
      <T x={705} y={66} size={18}>07</T>

      {/* Halos de surbrillance */}
      {Object.entries(HOTSPOTS).map(([ref, boxes]) => {
        const f = fillFor(ref);
        if (!f) return null;
        return boxes.map((b, i) => (
          <rect key={`${ref}-${i}`} x={b.x - 3} y={b.y - 3} width={b.w + 6} height={b.h + 6} rx={6} fill={f} opacity={0.55} className={f === "#facc15" ? "halo" : ""} />
        ));
      })}

      {/* Élément 209 (commandes, non câblé sur cette page) */}
      <rect x={70} y={150} width={50} height={238} fill="none" stroke="#111" />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <rect key={i} x={84} y={164 + i * 28} width={22} height={20} fill="none" stroke="#111" />
      ))}
      <rect x={78} y={364} width={36} height={20} fill="none" stroke="#111" />
      <T x={96} y={379} size={16}>209</T>

      {/* Élément 1016 : fusible F39 */}
      <rect x={160} y={255} width={124} height={78} fill="none" stroke="#111" />
      <T x={172} y={273} anchor="start" size={16}>15A</T>
      <T x={246} y={273} anchor="start" size={16}>F39</T>
      <line x1={160} y1={290} x2={284} y2={290} stroke="#111" />
      <rect x={202} y={284} width={36} height={12} fill="white" stroke="#111" />
      <line x1={202} y1={290} x2={238} y2={290} stroke="#111" />
      <line x1={160} y1={300} x2={250} y2={300} stroke="#111" />
      <rect x={168} y={306} width={52} height={22} fill="none" stroke="#111" />
      <T x={194} y={323} size={16}>1016</T>
      <T x={288} y={318} anchor="end" size={16}>S39</T>

      {/* Connecteur NO (1016) */}
      <path d="M 290 262 Q 300 262 300 272 L 300 306 Q 300 314 290 314" fill="none" stroke="#111" strokeWidth={1.5} />
      <T x={302} y={268} anchor="start" size={16}>NO</T>
      <line x1={284} y1={288} x2={300} y2={288} stroke="#111" />

      {/* Fil 9P GR → épissure E9P-1 → fil 9P BA */}
      <line x1={300} y1={288} x2={560} y2={288} stroke="#111" strokeWidth={1.5} />
      <WireLabel x={378} y={288} text="9P — GR" />
      <rect x={560} y={282} width={40} height={12} fill="#111" />
      <T x={580} y={312} size={14}>E9P-1</T>
      <line x1={600} y1={288} x2={906} y2={288} stroke="#111" strokeWidth={1.5} />
      <WireLabel x={838} y={288} text="9P — BA" />

      {/* Élément 173 et son connecteur NO */}
      <path d="M 916 254 Q 906 254 906 264 L 906 352 Q 906 362 916 362" fill="none" stroke="#111" strokeWidth={1.5} />
      <T x={916} y={262} anchor="start" size={16}>NO</T>
      <T x={924} y={293} size={16}>1</T>
      <T x={924} y={344} size={16}>3</T>
      <rect x={942} y={250} width={92} height={128} fill="none" stroke="#111" />
      <line x1={932} y1={288} x2={962} y2={288} stroke="#111" />
      <line x1={932} y1={340} x2={1024} y2={340} stroke="#111" />
      <line x1={962} y1={264} x2={962} y2={322} stroke="#111" />
      <line x1={1024} y1={264} x2={1024} y2={340} stroke="#111" />
      {[264, 283, 302, 322].map((y) => (
        <g key={y}>
          <line x1={962} y1={y} x2={1024} y2={y} stroke="#111" />
          <circle cx={994} cy={y} r={7} fill="white" stroke="#111" />
          <path d={`M ${989} ${y - 5} L ${999} ${y + 5} M ${999} ${y - 5} L ${989} ${y + 5}`} stroke="#111" />
        </g>
      ))}
      <rect x={984} y={350} width={44} height={20} fill="none" stroke="#111" />
      <T x={1006} y={365} size={16}>173</T>

      {/* Fil MG NO → épissure EMG-1 → fil MG NO → masse MG */}
      <path d="M 906 340 L 760 340 L 760 440 L 790 440" fill="none" stroke="#111" strokeWidth={1.5} />
      <WireLabel x={838} y={340} text="MG — NO" />
      <rect x={790} y={434} width={40} height={12} fill="#111" />
      <T x={810} y={462} size={14}>EMG-1</T>
      <path d="M 830 440 L 986 440 L 986 466" fill="none" stroke="#111" strokeWidth={1.5} />
      <WireLabel x={928} y={440} text="MG — NO" />
      <g stroke="#111" strokeWidth={1.5}>
        <line x1={966} y1={468} x2={1006} y2={468} />
        {[970, 980, 990, 1000].map((x) => (
          <line key={x} x1={x + 6} y1={468} x2={x} y2={478} />
        ))}
      </g>
      <rect x={970} y={484} width={34} height={22} fill="none" stroke="#111" />
      <T x={987} y={500} size={16}>MG</T>

      <text x={40} y={470} fontSize={16} fontFamily="ui-monospace, monospace" transform="rotate(90 40 470)">
        3-91
      </text>

      {/* Zones cliquables */}
      {onPick &&
        Object.entries(HOTSPOTS).map(([ref, boxes]) =>
          boxes.map((b, i) => (
            <rect
              key={`hit-${ref}-${i}`}
              data-ref={ref}
              x={b.x}
              y={b.y}
              width={b.w}
              height={b.h}
              fill="transparent"
              className="cursor-pointer hover:fill-sky-400/20"
              onClick={() => onPick(ref)}
            />
          )),
        )}
    </svg>
  );
}
