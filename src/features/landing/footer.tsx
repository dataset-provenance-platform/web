import Link from "next/link";

import { cn } from "@/lib/cn";

import styles from "./landing.module.css";
import { GEEZ } from "./letters";

const sections = [
  ["#how", "How it works"],
  ["#fingerprint", "Fingerprints"],
  ["#sides", "Both sides of a request"],
  ["#training", "Two ways to train"],
  ["#chain", "What is recorded"],
  ["#limits", "Limits"],
];

const accounts = [
  ["/sign-in", "Sign in"],
  ["/create-account?role=owner", "Join as a dataset owner"],
  ["/create-account?role=researcher", "Join as a researcher"],
] as const;

/** Enough tiles for very wide windows. Every seventh is a character of a fingerprint. */
const TILES = 61;
const FINGERPRINT = "7b4869260";

export function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={styles.columns}>
        <div className="flex flex-col">
          <p className={styles.brand}>Dataset Provenance</p>
          <p className="mt-4 max-w-[42ch] text-[#b4bac6]">
            Ethiopian datasets, trained on with permission. The files stay with their owners, and
            each decision stays on record.
          </p>
          <p className={styles.school}>
            <strong>Addis Ababa University</strong>
            <br />
            College of Technology and Built Environment
            <br />
            School of Information Technology and Engineering
          </p>
        </div>
        <nav aria-labelledby="footer-page">
          <h2 id="footer-page">On this page</h2>
          <ul>
            {sections.map(([href, name]) => (
              <li key={href}>
                <a href={href}>{name}</a>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-labelledby="footer-account">
          <h2 id="footer-account">Take part</h2>
          <ul>
            {accounts.map(([href, name]) => (
              <li key={href}>
                <Link href={href}>{name}</Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className={styles.keys} aria-hidden="true">
        {Array.from({ length: TILES }, (_, index) => {
          const isLit = index % 7 === 3;
          return (
            <span key={index} className={cn(isLit && styles.lit)}>
              {isLit ? FINGERPRINT[Math.floor(index / 7)] : GEEZ[(index * 5) % GEEZ.length]}
            </span>
          );
        })}
      </div>
      <div className={styles.closing}>
        <span>Dataset Provenance and Licensing Platform</span>
        <span>Final-year project, Addis Ababa University</span>
      </div>
    </footer>
  );
}
