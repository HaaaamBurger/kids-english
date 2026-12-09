import type { ReactNode } from "react";

/*
  Decorative backdrop for a group in the blocky world: floating block islands,
  cube trees, a waterfall and our own green character Kubik. Pure SVG, no assets.
*/

const BLOCK = 18;
const GRASS = ["#9be15d", "#8bd450"];
const DIRT = ["#c98a5a", "#b8794c"];
const STONE = ["#a49cbf", "#9189ad"];

type IslandProps = { x: number; y: number; columns: number; rows?: number };

/** Rows shrink by one block on each side, so the island tapers like a floating rock. */
const Island = ({ x, y, columns, rows = 4 }: IslandProps) => {
  const blocks: ReactNode[] = [];
  for (let row = 0; row < rows; row += 1) {
    const inset = row;
    const count = columns - inset * 2;
    if (count <= 0) break;
    const palette = row === 0 ? GRASS : row < rows - 1 ? DIRT : STONE;
    for (let column = 0; column < count; column += 1) {
      blocks.push(
        <rect
          key={`${row}-${column}`}
          x={x + (inset + column) * BLOCK}
          y={y + row * BLOCK}
          width={BLOCK}
          height={BLOCK}
          fill={palette[(row + column) % 2]}
          stroke="rgba(0,0,0,0.08)"
        />,
      );
    }
  }
  return <g>{blocks}</g>;
};

const Tree = ({ x, y }: { x: number; y: number }) => (
  <g>
    <rect x={x + BLOCK} y={y + BLOCK * 2} width={BLOCK} height={BLOCK * 2} fill="#8a5a3b" />
    {[0, 1, 2].map((column) =>
      [0, 1].map((row) => (
        <rect
          key={`${column}-${row}`}
          x={x + column * BLOCK}
          y={y + row * BLOCK}
          width={BLOCK}
          height={BLOCK}
          fill={(column + row) % 2 ? "#4f9d3a" : "#5fb446"}
          stroke="rgba(0,0,0,0.08)"
        />
      )),
    )}
    <rect x={x + BLOCK} y={y - BLOCK} width={BLOCK} height={BLOCK} fill="#6cc24f" stroke="rgba(0,0,0,0.08)" />
  </g>
);

const Cloud = ({ x, y, width }: { x: number; y: number; width: number }) => (
  <g fill="#ffffff" opacity="0.85">
    <rect x={x} y={y} width={width} height={22} rx={11} />
    <rect x={x + width * 0.2} y={y - 12} width={width * 0.45} height={22} rx={11} />
  </g>
);

/** Kubik: our green blocky hero standing on an island. */
const Kubik = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x="6" y="38" width="10" height="16" fill="#241b33" />
    <rect x="20" y="38" width="10" height="16" fill="#241b33" />
    <rect x="2" y="20" width="32" height="20" rx="3" fill="#7c3aed" />
    <rect x="-6" y="22" width="8" height="16" rx="2" fill="#7c3aed" />
    <rect x="34" y="22" width="8" height="16" rx="2" fill="#7c3aed" />
    <rect x="0" y="-12" width="36" height="34" rx="5" fill="#c6ec7a" stroke="rgba(0,0,0,0.15)" strokeWidth="2.5" />
    <rect x="7" y="-1" width="6" height="7" rx="1.5" fill="#241b33" />
    <rect x="23" y="-1" width="6" height="7" rx="1.5" fill="#241b33" />
    <rect x="12" y="11" width="12" height="3.5" rx="1.75" fill="#241b33" />
  </g>
);

export const BlockWorldScene = ({ className }: { className?: string }) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 1200 320"
    preserveAspectRatio="xMaxYMid slice"
    className={className}
  >
    <defs>
      <linearGradient id="block-world-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#dbeafe" />
        <stop offset="100%" stopColor="#ede9fe" />
      </linearGradient>
    </defs>
    <rect width="1200" height="320" fill="url(#block-world-sky)" />

    <Cloud x={620} y={44} width={120} />
    <Cloud x={980} y={30} width={90} />
    <Cloud x={820} y={250} width={140} />

    {/* far island */}
    <Island x={1060} y={214} columns={6} rows={3} />
    <rect x={1080} y={196} width={BLOCK} height={BLOCK} fill="#fb923c" stroke="rgba(0,0,0,0.08)" />

    {/* waterfall island */}
    <rect x={968} y={182} width={26} height={140} fill="#93c5fd" opacity="0.85" />
    <rect x={976} y={182} width={6} height={140} fill="#ffffff" opacity="0.6" />
    <Island x={900} y={110} columns={8} rows={4} />
    <Tree x={918} y={38} />

    {/* main island with Kubik */}
    <Island x={640} y={196} columns={13} rows={5} />
    <Tree x={830} y={124} />
    <Kubik x={752} y={142} />
    <rect x={676} y={178} width={BLOCK} height={BLOCK} fill="#c4b5fd" stroke="rgba(0,0,0,0.08)" />

    {/* loose floating blocks */}
    <rect x={560} y={120} width={BLOCK} height={BLOCK} fill="#8bd450" stroke="rgba(0,0,0,0.08)" />
    <rect x={1130} y={120} width={BLOCK} height={BLOCK} fill="#c98a5a" stroke="rgba(0,0,0,0.08)" />
    <rect x={860} y={60} width={14} height={14} fill="#f9a8d4" stroke="rgba(0,0,0,0.08)" />
  </svg>
);
