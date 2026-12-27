import styles from "./landing.module.css";
import { travel } from "./diagrams";

const lanes = [
  { y: 88, name: "Request", path: "M240 88H0" },
  { y: 186, name: "Decision", path: "M0 186H240" },
];

/** The platform between the two sides: requests and decisions pass, names stop. */
export function Relay() {
  return (
    <svg
      viewBox="0 0 240 360"
      role="img"
      aria-label="Requests and decisions pass through the platform. Names stop there."
      className={styles.relay}
    >
      {lanes.map(({ y }) => (
        <path key={y} d={`M0 ${y}H240`} className={styles.lane} />
      ))}
      <path d="M0 284H60M180 284H240" className={styles.lane} />
      <rect x="60" y="10" width="120" height="340" rx="8" className={styles.gate} />
      {lanes.map(({ y, name, path }, index) => (
        <g key={name}>
          <rect
            x="-13"
            y="-13"
            width="26"
            height="26"
            rx="4"
            className={styles.passing}
            style={travel(path, index * 1.6)}
          />
          <text x="120" y={y + 36}>
            {name}
          </text>
        </g>
      ))}
      {["M0 284H45", "M240 284H195"].map((path) => (
        <rect
          key={path}
          x="-13"
          y="-13"
          width="26"
          height="26"
          rx="4"
          className={styles.stopped}
          style={travel(path)}
        />
      ))}
      <path d="M61 264V304M179 264V304" className={styles.wall} />
      <text x="120" y="290">
        Names
      </text>
      <text x="120" y="46" className={styles.gateName}>
        Platform
      </text>
    </svg>
  );
}
