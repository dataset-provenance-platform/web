/** What the scroll story says. Each step has its text, its labels in the scene, and its record. */
type Point = readonly [number, number, number];

export const steps = [
  {
    title: "Register a dataset",
    text: "The platform turns the dataset's description into a 64-character fingerprint and records it on the blockchain.",
    fact: "The files stay on the owner's node. A matching fingerprint blocks the same dataset from being registered twice.",
    // The same characters as the first tiles of the fingerprint in the scene.
    record: { title: "Dataset registered", detail: "Fingerprint 7b486926…" },
  },
  {
    title: "Ask under a pseudonym",
    text: "A researcher's request passes through the platform. The owner sees the pseudonym, the purpose and the training mode, then approves or rejects it.",
    fact: "Names, email addresses and institutions are never shown to the other side.",
    record: { title: "Access approved", detail: "RES-4M8XPA, for 30 days" },
  },
  {
    title: "Train where the data is",
    text: "The model travels to the owners' nodes and learns there. Its parameters and aggregate metrics come back.",
    fact: "Each node checks the approval on the blockchain itself before it opens any data.",
    record: { title: "Training completed", detail: "Four nodes, ten rounds" },
  },
  {
    title: "Check every step",
    text: "Registrations, versions, decisions and training jobs form one timeline that nobody can quietly rewrite.",
    fact: "Verify compares the platform's copy with the chain and shows Verified or Mismatch.",
    record: { title: "Records checked", detail: "Verified against the chain" },
  },
];

/** Names of the things in the scene. `at` is measured from the center of the step's objects. */
export const labels: { step: number; at: Point; text: string; side?: "right" }[] = [
  { step: 1, at: [-2.5, 2.1, 0], text: "Files on the owner's node" },
  { step: 1, at: [2.7, 1.75, 0.3], text: "Fingerprint on the chain" },
  { step: 2, at: [3.45, 1.75, 0.6], text: "Owner", side: "right" },
  { step: 2, at: [3.95, -0.15, 0], text: "Platform", side: "right" },
  { step: 2, at: [3.45, -2.1, 0.6], text: "Researcher", side: "right" },
  { step: 3, at: [-3, 3.25, 0], text: "Node 1" },
  { step: 3, at: [3, 3.25, 0], text: "Node 2" },
  { step: 3, at: [-3, -1.15, 0], text: "Node 3" },
  { step: 3, at: [3, -1.15, 0], text: "Node 4" },
  { step: 3, at: [0, 0.95, 0], text: "Shared model" },
  { step: 4, at: [-7.4, 2.25, 0], text: "Registered" },
  { step: 4, at: [-3.7, 2.25, 0], text: "Version 2" },
  { step: 4, at: [0, 2.25, 0], text: "Approved" },
  { step: 4, at: [3.7, 2.25, 0], text: "Started" },
  { step: 4, at: [7.4, 2.25, 0], text: "Completed" },
];
