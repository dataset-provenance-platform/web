/** Where every tile of the 3D scene stands in each of the five steps of the story. */
import { GEEZ, latinGlyph } from "./letters";

export const STAGES = 5;
/** Tiles with Ge'ez letters: the dataset. */
export const DATASET_TILES = 1_000;
/** Tiles for fingerprints, pseudonyms, licenses, models and blocks. */
export const RECORD_TILES = 320;
export const TILES = DATASET_TILES + RECORD_TILES;

/** Record tiles from here on are the request that travels between the two sides. */
export const REQUEST = { first: 84, end: 88 };
/** Record tiles that travel between the server and the nodes. */
export const UPDATES = { first: 64, end: 96 };
/** Record tiles that form the shared model in the middle. */
export const MODEL_END = 64;

/** Centers of the four owner nodes. */
export const NODES = [
  [-3, 2.2],
  [3, 2.2],
  [-3, -2.2],
  [3, -2.2],
] as const;

const PALE = 0;
const BLUE = 1;
const DARK = 2;
const NO_GLYPH = -1;

export type Formation = {
  position: Float32Array;
  tilt: Float32Array;
  size: Float32Array;
  glyph: Float32Array;
  color: Float32Array;
};

type Place = {
  at: [number, number, number];
  size?: number;
  glyph?: number;
  color?: number;
  tilt?: [number, number];
};

/** Repeatable random numbers, so the scene looks the same on every visit. */
export function randomFrom(seed: number) {
  let state = seed;
  return () => (state = (state * 16_807) % 2_147_483_647) / 2_147_483_647;
}

export function createFormations(random: () => number): Formation[] {
  const formations = Array.from({ length: STAGES }, () => ({
    position: new Float32Array(TILES * 3),
    tilt: new Float32Array(TILES * 2),
    size: new Float32Array(TILES),
    glyph: new Float32Array(TILES).fill(NO_GLYPH),
    color: new Float32Array(TILES),
  }));
  const place = (stage: number, tile: number, target: Place) => {
    const formation = formations[stage]!;
    formation.position.set(target.at, tile * 3);
    formation.tilt.set(target.tilt ?? [0, 0], tile * 2);
    formation.size[tile] = target.size ?? 1;
    formation.glyph[tile] = target.glyph ?? NO_GLYPH;
    formation.color[tile] = target.color ?? PALE;
  };

  for (let tile = 0; tile < DATASET_TILES; tile += 1) placeDatasetTile(tile, place, random);
  for (let record = 0; record < RECORD_TILES; record += 1) placeRecordTile(record, place, random);
  return formations;
}

type PlaceTile = (stage: number, tile: number, target: Place) => void;

const onSheet = (tile: number): [number, number] => [
  ((tile % 40) - 19.5) * 0.52,
  (Math.floor(tile / 40) - 12) * 0.52,
];

function placeDatasetTile(tile: number, place: PlaceTile, random: () => number) {
  const glyph = Math.floor(random() * GEEZ.length);
  // Position in a cube of 10 x 10 x 10 tiles, measured from its center.
  const [a, b, c] = [tile % 10, Math.floor(tile / 10) % 10, Math.floor(tile / 100)].map(
    (index) => index - 4.5,
  ) as [number, number, number];
  // Position in the share of one of the four nodes.
  const node = tile % 4;
  const inShare = Math.floor(tile / 4);
  const [d, e, f] = [
    (inShare % 5) - 2,
    (Math.floor(inShare / 5) % 5) - 2,
    Math.floor(inShare / 25) - 4.5,
  ];
  const [nodeX, nodeY] = NODES[node]!;

  place(0, tile, { at: [...onSheet(tile), 0], glyph });
  place(1, tile, { at: [-2.5 + a * 0.36, b * 0.36, c * 0.36], size: 0.7, glyph });
  place(2, tile, { at: [a * 0.23, 3.9 + b * 0.23, -2 + c * 0.23], size: 0.44, glyph });
  place(3, tile, { at: [nodeX + d * 0.33, nodeY + e * 0.33, f * 0.3], size: 0.63, glyph });
  place(4, tile, {
    at: [(node - 1.5) * 3.7 + d * 0.29, -3.6 + e * 0.29, f * 0.26],
    size: 0.55,
    glyph,
  });
}

const OWNER = [..."OWN-7K2Q9D"];
const RESEARCHER = [..."RES-4M8XPA"];

function placeRecordTile(record: number, place: PlaceTile, random: () => number) {
  const tile = DATASET_TILES + record;
  const glyph = latinGlyph([..."0123456789abcdef"][Math.floor(random() * 16)]!);
  // Every 64 record tiles are one fingerprint: eight rows of eight characters.
  const column = (record % 8) - 3.5;
  const row = 3.5 - (Math.floor(record / 8) % 8);
  const block = Math.floor(record / 64);
  const isFirstBlock = block === 0;

  const [sheetX, sheetY] = onSheet(Math.floor(random() * DATASET_TILES));
  place(0, tile, {
    at: [sheetX, sheetY, 0.55],
    size: isFirstBlock ? 1 : 0,
    glyph,
    color: BLUE,
  });
  place(1, tile, {
    at: [2.7 + column * 0.42, row * 0.42, 0.3],
    size: isFirstBlock ? 0.86 : 0,
    glyph,
    color: BLUE,
  });
  place(2, tile, inRequest(record));
  place(3, tile, inTraining(record));
  place(4, tile, {
    at: [(block - 2) * 3.7 + column * 0.4, 0.5 + row * 0.4, 0],
    size: 0.84,
    glyph,
    color: BLUE,
  });
}

/** Two pseudonyms with the platform between them, and the request on its way. */
function inRequest(record: number): Place {
  if (record < 20) {
    const isOwner = record < 10;
    const letter = record % 10;
    return {
      at: [(letter - 4.5) * 0.66, isOwner ? 1.75 : -2.1, 0.6],
      size: 1.3,
      glyph: latinGlyph((isOwner ? OWNER : RESEARCHER)[letter]!),
      color: isOwner ? DARK : BLUE,
    };
  }
  if (record < REQUEST.first) {
    const index = record - 20;
    return {
      at: [((index % 16) - 7.5) * 0.46, -0.15, (Math.floor(index / 16) - 1.5) * 0.46],
      size: 0.92,
      tilt: [-Math.PI / 2, 0],
    };
  }
  return {
    at: [(record - 85.5) * 0.5, -1.2, 0.6],
    size: record < REQUEST.end ? 0.9 : 0,
    color: BLUE,
  };
}

/** The shared model in the middle, and the updates that go to the nodes and back. */
function inTraining(record: number): Place {
  if (record < MODEL_END) {
    const [x, y, z] = [record % 4, Math.floor(record / 4) % 4, Math.floor(record / 16)];
    return { at: [(x - 1.5) * 0.36, (y - 1.5) * 0.36, (z - 1.5) * 0.36], size: 0.72, color: BLUE };
  }
  const index = record - UPDATES.first;
  return {
    at: [((Math.floor(index / 4) % 2) - 0.5) * 0.32, ((Math.floor(index / 8) % 2) - 0.5) * 0.32, 0],
    size: record < UPDATES.end ? 0.62 : 0,
    color: BLUE,
  };
}
