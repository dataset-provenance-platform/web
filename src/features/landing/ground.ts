/**
 * The ground of the 3D scene. In the first step it continues the sheet of letters to all sides.
 * After that it folds down and lies under the other steps.
 */
import * as THREE from "three";

import { DATASET_TILES, randomFrom } from "./formations";
import { GEEZ, latinGlyph } from "./letters";
import { fragmentShader } from "./tiles";

const COLUMNS = 130;
const ROWS = 53;
/** The dataset tiles are 40 by 25 and lie in the middle. */
const SIDE = (COLUMNS - 40) / 2;
const END = (ROWS - DATASET_TILES / 40) / 2;
/** Rows that are near enough to be seen on the floor. */
const FLOOR_ROWS = 40;
const STEP = 0.52;

type Pose = {
  at: readonly [number, number, number];
  turn: readonly [number, number, number];
  size: number;
};

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const ease = (value: number) => value * value * (3 - 2 * value);

const vertexShader = /* glsl */ `
  attribute vec2 place;
  attribute float glyph, color, delay, inner;
  uniform float seconds, wave, entrance, floorShare;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying float vGlyph, vColor, vGlow, vFront, vDistance;

  mat3 turned(float x, float y) {
    float a = cos(x), b = sin(x), c = cos(y), d = sin(y);
    return mat3(1.0, 0.0, 0.0, 0.0, a, b, 0.0, -b, a) * mat3(c, 0.0, -d, 0.0, 1.0, 0.0, d, 0.0, c);
  }

  void main() {
    vUv = uv;
    vGlyph = glyph;
    vColor = color;
    vFront = step(0.5, normal.z);

    // The same waves as the dataset tiles in scene.ts.
    float waveX = place.x * 0.42 + seconds * 0.7;
    float waveY = place.y * 0.5 - seconds * 0.45;
    mat3 turn = turned(-sin(waveY) * 0.2 * wave, -cos(waveX) * 0.3 * wave);
    float lift = wave * (sin(waveX) * 0.75 + cos(waveY) * 0.45);

    // Rings run over the ground, like a new record that reaches every copy of the chain.
    float ring = mod(seconds * 3.2, 34.0);
    float near = 1.0 - smoothstep(0.0, 1.7, abs(distance(place, vec2(7.0, 5.0)) - ring));
    float spark = near * step(0.45, delay) * floorShare * (1.0 - ring / 34.0);
    vGlow = smoothstep(0.1, 0.6, spark);
    lift += near * floorShare * 0.35;

    float missing = 1.0 - clamp((entrance - delay * 0.5) * 2.0, 0.0, 1.0);
    lift += missing * missing * 7.0;
    // The dataset tiles leave a hole, which closes when the sheet becomes the ground.
    float size = (1.0 - missing) * mix(1.0, smoothstep(delay * 0.5, delay * 0.5 + 0.5, floorShare), inner);

    vNormal = normalize(mat3(modelViewMatrix) * turn * normal);
    // The ground faces up, away from the light. It gets some more of it, so it stays pale.
    vNormal = normalize(mix(vNormal, vec3(-0.35, 0.6, 0.75), floorShare * vFront * 0.7));
    vec4 viewed = modelViewMatrix * vec4(turn * position * size + vec3(place, lift), 1.0);
    vDistance = -viewed.z;
    gl_Position = projectionMatrix * viewed;
  }
`;

export function createGround(sheet: THREE.Texture, fog: THREE.Vector2) {
  const count = COLUMNS * ROWS;
  const random = randomFrom(41);
  const place = new Float32Array(count * 2);
  const [glyph, color, delay, inner] = Array.from({ length: 4 }, () => new Float32Array(count)) as [
    Float32Array,
    Float32Array,
    Float32Array,
    Float32Array,
  ];
  for (let tile = 0; tile < count; tile += 1) {
    const [column, row] = [tile % COLUMNS, Math.floor(tile / COLUMNS)];
    place.set([(column - COLUMNS / 2 + 0.5) * STEP, (row - Math.floor(ROWS / 2)) * STEP], tile * 2);
    const isInner = column >= SIDE && column < COLUMNS - SIDE && row >= END && row < ROWS - END;
    const isRecord = !isInner && random() < 0.05;
    glyph[tile] = isRecord
      ? latinGlyph("0123456789abcdef"[Math.floor(random() * 16)]!)
      : Math.floor(random() * GEEZ.length);
    color[tile] = isRecord ? 1 : 0;
    delay[tile] = random();
    inner[tile] = isInner ? 1 : 0;
  }

  const geometry = new THREE.InstancedBufferGeometry();
  const box = new THREE.BoxGeometry(0.46, 0.46, 0.1);
  // Nobody sees the last side, the back.
  geometry.setIndex([...box.index!.array].slice(0, 30));
  geometry.setAttribute("position", box.getAttribute("position"));
  geometry.setAttribute("normal", box.getAttribute("normal"));
  geometry.setAttribute("uv", box.getAttribute("uv"));
  geometry.instanceCount = count;
  const add = (name: string, values: Float32Array, size = 1) =>
    geometry.setAttribute(name, new THREE.InstancedBufferAttribute(values, size));
  add("place", place, 2);
  add("glyph", glyph);
  add("color", color);
  add("delay", delay);
  add("inner", inner);

  const uniforms = {
    sheet: { value: sheet },
    fog: { value: fog },
    seconds: { value: 0 },
    wave: { value: 1 },
    entrance: { value: 0 },
    floorShare: { value: 0 },
  };
  const material = new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;

  const [from, to] = [new THREE.Quaternion(), new THREE.Quaternion()];
  const angles = new THREE.Euler();
  const end = new THREE.Vector3();
  const floorShare = (progress: number) => ease(clamp(progress / 0.9));

  return {
    mesh,
    /** Folds the ground from the sheet of the first step down to the floor. */
    place(progress: number, { sheet: first, floor }: { sheet: Pose; floor: Pose }) {
      const share = floorShare(progress);
      from.setFromEuler(angles.set(...first.turn));
      to.setFromEuler(angles.set(...floor.turn));
      mesh.quaternion.slerpQuaternions(from, to, share);
      mesh.position.set(...first.at).lerp(end.set(...floor.at), share);
      mesh.scale.setScalar(first.size + (floor.size - first.size) * share);
    },
    animate(seconds: number, entrance: number, progress: number) {
      const share = floorShare(progress);
      // The far rows of the floor are lost in the white, so they are not drawn.
      geometry.instanceCount = share === 1 ? FLOOR_ROWS * COLUMNS : count;
      uniforms.seconds.value = seconds;
      uniforms.entrance.value = entrance;
      uniforms.floorShare.value = share;
      uniforms.wave.value = Math.max(0.35, 1 - clamp(progress));
    },
    dispose() {
      geometry.dispose();
      box.dispose();
      material.dispose();
    },
  };
}
