import styles from "./landing.module.css";

/** Sample records, named as in the contract, with the first 16 characters of their hash. */
const blocks = [
  { event: "Dataset registered", part: "Dataset fingerprint", hash: "7b48692606308651" },
  { event: "New version", part: "Dataset fingerprint", hash: "05ecc9ea657397e3" },
  { event: "Access approved", part: "Pseudonym hash", hash: "c9a7dea26e47f694" },
  { event: "Training started", part: "Job reference", hash: "c9a83be94e7bab82" },
  { event: "Training completed", part: "Result hash", hash: "e2d1e8ee37cbcea5" },
  { event: "Access rejected", part: "Pseudonym hash", hash: "b01050b0c27e31fe" },
  { event: "Access revoked", part: "Pseudonym hash", hash: "c9a7dea26e47f694" },
  { event: "Dataset withdrawn", part: "Dataset reference", hash: "d3107fa84c22be95" },
];

/** A chain of sample records across the whole window. It moves sideways as the visitor scrolls. */
export function Ribbon() {
  return (
    <div className={styles.ribbon}>
      <ol aria-label="Sample records">
        {blocks.map(({ event, part, hash }) => (
          <li key={event}>
            <strong>{event}</strong>
            <span className="text-[15px] text-muted">{part}</span>
            <span className={styles.digits} role="img" aria-label={`starts with ${hash}`}>
              {[...hash].map((character, index) => (
                <span key={index}>{character}</span>
              ))}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
