import { execFileSync } from "node:child_process";
import { resolve } from "node:path";

const compose = resolve(__dirname, "../../../api/deploy/compose.yaml");

/** One extra example makes the file new: the platform refuses a file that it has seen before. */
const addCopy = `
import sys
from node_agent.config import NodeSettings
from node_agent.vault import Vault
settings = NodeSettings()
vault = Vault(settings.dataset_dir, settings.dataset_key_bytes())
source, handle = sys.argv[1:]
vault.add(handle, vault.open(source).rstrip() + f"\\n{handle},sports\\n".encode())
`;

function onNode(number: number, ...command: string[]) {
  const target = ["compose", "--file", compose, "exec", "--no-TTY", `node-${number}`];
  execFileSync("docker", [...target, ...command], { stdio: ["ignore", "ignore", "inherit"] });
}

/** Puts a new, encrypted copy of one of the node's files on the node and returns its handle. */
export function addDatasetFile(node: number, source: string, run: string): string {
  const handle = `e2e-${run}-${source}`;
  onNode(node, "python", "-c", addCopy, source, handle);
  return handle;
}

export function removeOldDatasetFiles(node: number) {
  onNode(node, "sh", "-c", "rm -f /data/datasets/e2e-*");
}
