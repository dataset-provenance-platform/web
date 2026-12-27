import type { CSSProperties } from "react";

import styles from "./landing.module.css";

const link = { stroke: "#aab1be", strokeWidth: 2, strokeDasharray: "5 6" };
/** Moves a tile along a path. */
export const travel = (path: string, delay = 0): CSSProperties => ({
  offsetPath: `path("${path}")`,
  animationDelay: `${delay}s`,
});

/** A model travels to one node and comes back. */
export function ComputeToData() {
  const path = "M150 125H350";
  return (
    <svg
      viewBox="0 0 520 250"
      role="img"
      aria-label="The training job goes to one owner node and the model returns"
      className={styles.diagram}
    >
      <path d={path} {...link} />
      <rect x="20" y="75" width="130" height="100" rx="8" className={styles.light} />
      <text x="85" y="130">
        Platform
      </text>
      <rect x="350" y="45" width="150" height="160" rx="8" className={styles.dark} />
      <text x="425" y="75" className={styles.onDark}>
        Owner&apos;s node
      </text>
      <text x="425" y="125" className={styles.data}>
        ሀ ለ ሐ መ
      </text>
      <text x="425" y="162" className={styles.data}>
        ሠ ረ ሰ ሸ
      </text>
      <rect
        x="-13"
        y="-13"
        width="26"
        height="26"
        rx="4"
        className={styles.model}
        style={travel(path)}
      />
    </svg>
  );
}

const nodes = [
  { x: 70, y: 55, data: "ሀ ለ ሐ" },
  { x: 450, y: 55, data: "መ ሠ ረ" },
  { x: 70, y: 195, data: "ሰ ሸ ቀ" },
  { x: 450, y: 195, data: "በ ተ ነ" },
];

/** A shared model travels between a server and four nodes. */
export function FederatedLearning() {
  return (
    <svg
      viewBox="0 0 520 250"
      role="img"
      aria-label="A shared model goes to four owner nodes and updated parameters return"
      className={styles.diagram}
    >
      {nodes.map(({ x, y }) => (
        <path key={`${x}-${y}`} d={`M260 125L${x} ${y}`} {...link} />
      ))}
      {nodes.map(({ x, y, data }, index) => (
        <g key={data}>
          <rect x={x - 55} y={y - 38} width="110" height="76" rx="8" className={styles.dark} />
          <text x={x} y={y + 8} className={styles.data}>
            {data}
          </text>
          <rect
            x="-9"
            y="-9"
            width="18"
            height="18"
            rx="3"
            className={styles.model}
            style={travel(
              `M260 125L${x + (x < 260 ? 55 : -55)} ${y + (y < 125 ? 22 : -22)}`,
              index * 0.18,
            )}
          />
        </g>
      ))}
      <rect x="222" y="92" width="76" height="66" rx="8" className={styles.light} />
      <text x="260" y="130">
        Server
      </text>
    </svg>
  );
}
