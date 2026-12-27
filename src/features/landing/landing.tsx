import Link from "next/link";
import { Fragment, type ReactNode } from "react";

import { ButtonLink } from "@/components/ui/button";
import { cn } from "@/lib/cn";

import { ComputeToData, FederatedLearning } from "./diagrams";
import { FingerprintDemo } from "./fingerprint-demo";
import styles from "./landing.module.css";
import { Footer } from "./footer";
import { GEEZ } from "./letters";
import { Relay } from "./relay";
import { Ribbon } from "./ribbon";
import { SmoothScroll } from "./smooth-scroll";
import { Story } from "./story";

export function Landing() {
  return (
    <div className={styles.page}>
      <SmoothScroll />
      <Header />
      <main>
        <Story />
        <Band id="fingerprint" className={styles.afterStory}>
          <Intro title="Change one letter and the fingerprint changes">
            This is real SHA-256, running in your browser. Edit the description, or add extra spaces
            and see that they make no difference.
          </Intro>
          <FingerprintDemo />
        </Band>
        <TwoSides />
        <Training />
        <OnTheChain />
        <Limits />
        <Start />
      </main>
      <Footer />
    </div>
  );
}

function Header() {
  return (
    <header className={styles.header}>
      <span className="mr-auto font-serif text-[22px] font-medium tracking-tight">
        Dataset Provenance
      </span>
      <nav aria-label="On this page" className="hidden gap-7 lg:flex">
        <a href="#how">How it works</a>
        <a href="#fingerprint">Fingerprints</a>
        <a href="#training">Training</a>
        <a href="#limits">Limits</a>
      </nav>
      <Link href="/sign-in">Sign in</Link>
      <ButtonLink href="/create-account" className="max-sm:hidden">
        Create account
      </ButtonLink>
    </header>
  );
}

type BandProps = { id: string; className?: string; children: ReactNode };

function Band({ id, className, children }: BandProps) {
  return (
    <section id={id} className={cn(styles.band, className)}>
      <div className={styles.inner}>{children}</div>
    </section>
  );
}

/** A section heading with its introduction beside it. */
function Intro({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className={styles.intro}>
      <h2 className={styles.heading}>{title}</h2>
      <p className={styles.lead}>{children}</p>
    </div>
  );
}

const Hidden = () => (
  <span className="inline-block rounded-[2px] bg-ink px-2.5 text-sm leading-6 text-white">
    Hidden
  </span>
);
const Pseudonym = ({ children }: { children: string }) => (
  <span className="font-mono text-[15px]">{children}</span>
);

const sides: { title: string; rows: [string, ReactNode][] }[] = [
  {
    title: "What the owner sees",
    rows: [
      ["Researcher", <Pseudonym key="p">RES-4M8XPA</Pseudonym>],
      ["Name", <Hidden key="n" />],
      ["Category", "Postgraduate thesis"],
      ["Purpose", "Compare topic classifiers for Amharic news"],
      ["Training mode", "Federated Learning"],
      ["Access period", "30 days"],
    ],
  },
  {
    title: "What the researcher sees",
    rows: [
      ["Owner", <Pseudonym key="p">OWN-7K2Q9D</Pseudonym>],
      ["Name", <Hidden key="n" />],
      ["Dataset", "የአማርኛ ዜና ምደባ, version 2"],
      ["License", "Academic research with attribution"],
      ["Data location", <Hidden key="l" />],
      ["Decision", "Approved, recorded on-chain"],
    ],
  },
];

function TwoSides() {
  return (
    <Band id="sides" className={styles.sides}>
      <Intro title="One request, seen from both sides">
        The platform stands between the two parties and relays the request as fixed fields. Sample
        data.
      </Intro>
      <div className={styles.across}>
        {sides.map((side, index) => (
          <Fragment key={side.title}>
            {index === 1 && <Relay />}
            <div className={styles.paper}>
              <h3 className={styles.subheading}>{side.title}</h3>
              <dl className="mt-4">
                {side.rows.map(([name, value]) => (
                  <div
                    key={name}
                    className="grid grid-cols-[minmax(0,9.5em)_minmax(0,1fr)] gap-3.5 border-t border-line py-2.5"
                  >
                    <dt className="text-[15px] text-muted">{name}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </Fragment>
        ))}
      </div>
    </Band>
  );
}

const modes = [
  {
    name: "Compute-to-Data",
    Picture: ComputeToData,
    text: "One dataset, one node. The training job runs beside the data and returns a model, its accuracy and its macro F1-score.",
    facts: [
      ["Datasets", "1"],
      ["Nodes", "1"],
      ["Raw examples sent", "0"],
    ],
  },
  {
    name: "Federated Learning",
    Picture: FederatedLearning,
    text: "Three to five nodes train the same model on their own data. A server averages their parameters after each round, for up to ten rounds.",
    facts: [
      ["Nodes", "3 to 5"],
      ["Rounds, at most", "10"],
      ["Raw examples sent", "0"],
    ],
  },
];

function Training() {
  return (
    <Band id="training">
      <Intro title="Two ways to train">
        The researcher picks a mode in the request. Both run approved training templates only, and
        neither sends raw examples out of a node.
      </Intro>
      <div className={styles.two}>
        {modes.map(({ name, Picture, text, facts }) => (
          <div key={name} className={styles.mode}>
            <Picture />
            <h3 className={styles.subheading}>{name}</h3>
            <p className="text-muted">{text}</p>
            <dl>
              {facts.map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </div>
    </Band>
  );
}

const ledgers: { title: string; rows: [string, string][] }[] = [
  {
    title: "Recorded on the blockchain",
    rows: [
      ["Dataset fingerprint", "64 characters per version"],
      ["License reference", "Hash of the exact license version"],
      ["Pseudonym hashes", "Never a name or email"],
      ["Decisions", "Approved, Rejected, Revoked or Closed"],
      ["Job events", "Started, Completed, Failed or Cancelled"],
      ["Result hash", "Lets you check a downloaded model"],
    ],
  },
  {
    title: "Kept off the blockchain",
    rows: [
      ["Dataset files", "Encrypted, on the owner's node"],
      ["Training examples", "Read only inside the node"],
      ["Names and emails", "In the platform's own database"],
      ["Model files", "Downloaded from the results page"],
      ["Client updates", "In memory until averaged, then gone"],
      ["Payments", "The platform has none"],
    ],
  },
];

function OnTheChain() {
  return (
    <Band id="chain" className="bg-pale">
      <Intro title="What is written down, and what never is">
        The blockchain holds proof that something happened. It holds no data, no names and no
        payments.
      </Intro>
      <Ribbon />
      <div className={styles.two}>
        {ledgers.map((ledger) => (
          <div key={ledger.title}>
            <h3 className={cn(styles.subheading, "mb-3.5")}>{ledger.title}</h3>
            <dl className="border-t-2 border-ink">
              {ledger.rows.map(([name, value]) => (
                <div
                  key={name}
                  className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] gap-5 border-b border-[#c9d4ea] py-3.5"
                >
                  <dt>{name}</dt>
                  <dd className="text-muted">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </div>
    </Band>
  );
}

const questions = [
  {
    question: "Is Federated Learning completely private?",
    answer:
      "No. Raw examples stay on the nodes, but model updates can still reveal something about the data they came from. The results page lists the safeguards that were active for each job.",
  },
  {
    question: "Does a fingerprint prove who owns a dataset?",
    answer:
      "No. It proves that a description was registered at a certain time and has not changed since. The ownership statement is the owner's own declaration.",
  },
  {
    question: "Who enforces the license after training?",
    answer:
      "The platform records the license and the researcher's acceptance. What happens to a downloaded model afterwards is governed by that license, outside the software.",
  },
  {
    question: "Do I need cryptocurrency or a wallet?",
    answer:
      "No. The platform signs the records itself. There are no tokens, no coins and no payments.",
  },
];

const promises = [
  ["ሀ", "Raw examples stay on the owner's node."],
  ["ለ", "Names and emails stay hidden from the other side."],
  ["ሐ", "Every decision can be checked against the blockchain."],
  ["መ", "An owner can revoke access that was approved."],
];

function Limits() {
  return (
    <Band id="limits">
      <div className={styles.two}>
        <div>
          <h2 className={styles.heading}>What this does not promise</h2>
          <p className={styles.lead}>Trust needs clear limits. These are ours.</p>
          <div className={styles.promises}>
            <h3 className={styles.subheading}>What it does promise</h3>
            <ul>
              {promises.map(([letter, promise]) => (
                <li key={promise}>
                  <span className={styles.letter} aria-hidden="true">
                    {letter}
                  </span>
                  {promise}
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className={styles.questions}>
          {questions.map(({ question, answer }, index) => (
            <details key={question} open={index === 0}>
              <summary>{question}</summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </div>
    </Band>
  );
}

const roles = [
  {
    prefix: "OWN",
    href: "/create-account?role=owner",
    button: "I own a dataset",
    tasks: [
      "Register it and keep the files",
      "Choose the license",
      "Approve or reject each request",
    ],
  },
  {
    prefix: "RES",
    href: "/create-account?role=researcher",
    button: "I am a researcher",
    tasks: [
      "Search the catalog",
      "Ask for access under a pseudonym",
      "Train, then download the model",
    ],
  },
];

function Start() {
  return (
    <section id="start" className={cn(styles.band, styles.start)}>
      <div className={styles.watermark} aria-hidden="true">
        {GEEZ.join("").repeat(6)}
      </div>
      <div className={cn(styles.inner, styles.choose)}>
        <div>
          <h2 className={styles.heading}>Choose how you want to take part</h2>
          <p className="mt-5 max-w-[52ch] text-[19px]">
            Owners share what a dataset can teach and keep the dataset itself. Researchers find
            Ethiopian datasets they can train on with permission.
          </p>
        </div>
        {roles.map(({ prefix, href, button, tasks }) => (
          <div key={prefix} className={styles.role}>
            <p className={styles.identity} aria-hidden="true">
              {[...prefix, "-", "", "", ""].map((character, index) => (
                <span key={index}>{character}</span>
              ))}
            </p>
            <ul>
              {tasks.map((task) => (
                <li key={task}>{task}</li>
              ))}
            </ul>
            <Link href={href} className={cn(styles.large, styles.solid)}>
              {button}
            </Link>
          </div>
        ))}
      </div>
    </section>
  );
}
