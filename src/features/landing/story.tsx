"use client";

import { type CSSProperties, useRef } from "react";

import { ButtonLink } from "@/components/ui/button";
import { cn } from "@/lib/cn";

import styles from "./landing.module.css";
import { GEEZ } from "./letters";
import { labels, steps } from "./steps";
import { useStory } from "./use-story";

/** The first screen and the four steps, told while scrolling. */
export function Story() {
  const story = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const hasScene = useStory(story, stage);
  return (
    <div ref={story} className={styles.story}>
      {steps.map(({ title }, index) => (
        <span
          key={title}
          id={index ? `step-${index + 1}` : "how"}
          className={styles.anchor}
          style={{ "--step": index + 1 } as CSSProperties}
        />
      ))}
      <div ref={stage} className={styles.stage}>
        <div data-scene className={styles.scene} aria-hidden="true">
          {hasScene ? (
            labels.map(({ step, text, side }) => (
              <span key={text} data-label={step} className={cn(styles.label, side && styles.right)}>
                {text}
              </span>
            ))
          ) : (
            <div className={styles.letters}>{GEEZ.join("").repeat(6)}</div>
          )}
        </div>
        <section data-step className={cn(styles.step, styles.first)}>
          <h1 className={styles.title}>Train on Ethiopian datasets without taking a copy</h1>
          <p>
            Owners register a dataset and decide who may train on it. Researchers receive a trained
            model and its metrics. Each decision is recorded on a blockchain.
          </p>
          <div className="flex flex-wrap gap-3">
            <ButtonLink href="/create-account" look="primary" className={styles.large}>
              Create account
            </ButtonLink>
            <a href="#how" className={cn(styles.large, styles.outline)}>
              See how it works
            </a>
          </div>
        </section>
        {steps.map((step) => (
          <section key={step.title} data-step className={cn(styles.step, styles.later)}>
            <h2 className={styles.heading}>{step.title}</h2>
            <p>{step.text}</p>
            <p className={styles.fact}>{step.fact}</p>
          </section>
        ))}
        <Records />
      </div>
    </div>
  );
}

/** The chain of records at the bottom. Each link fills while its step is told, and leads to it. */
function Records() {
  return (
    <nav data-records aria-label="Steps" className={styles.records}>
      <ol>
        {steps.map(({ title, record }, index) => (
          <li key={title} data-record>
            <a href={index ? `#step-${index + 1}` : "#how"}>
              <span className={styles.block} data-number={index + 1} aria-hidden="true">
                {index + 1}
              </span>
              <span className={styles.entry}>
                <strong>{record.title}</strong>
                <span>{record.detail}</span>
              </span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
