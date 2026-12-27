/** The 3D scene behind the scroll story. Loaded only on the landing page. */
import * as THREE from "three";

import {
  createFormations,
  DATASET_TILES,
  MODEL_END,
  NODES,
  randomFrom,
  REQUEST,
  STAGES,
  TILES,
  UPDATES,
} from "./formations";
import { createGround } from "./ground";
import { createGlyphSheet, createTiles } from "./tiles";

/** Position, rotation and size of the whole group in each step. */
const POSES = [
  { at: [7.4, 0, -3], turn: [-0.62, -0.38, 0.2], size: 1 },
  { at: [6, -0.1, 0], turn: [0.26, -0.5, 0], size: 1.42 },
  { at: [5.6, -0.6, 0], turn: [0.12, -0.42, 0], size: 1.16 },
  { at: [6, 0.2, 0], turn: [0.2, -0.38, 0], size: 1.12 },
  { at: [6, 0.8, -3], turn: [0.12, -0.6, 0], size: 0.98 },
] as const;

const NARROW = 860;
/** Height of the ground below the objects. */
const FLOOR = -5.4;

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const ease = (value: number) => value * value * (3 - 2 * value);
const mix = (from: number, to: number, share: number) => from + (to - from) * share;

type Triple = readonly [number, number, number];

export type Scene = {
  /** Draws the scene at a progress from 0 to 4. */
  render: (now: number, progress: number) => void;
  /** Where a point of the current step is on the canvas, in pixels. */
  locate: (point: Triple) => { x: number; y: number };
  resize: () => void;
  dispose: () => void;
};

/** Throws when the browser has no WebGL. `redraw` is called when a still picture is outdated. */
export function createScene(stage: HTMLElement, isCalm: () => boolean, redraw: () => void): Scene {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setClearColor(0xffffff);
  renderer.domElement.setAttribute("aria-hidden", "true");
  stage.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 1, 80);
  const group = new THREE.Group();
  scene.add(group);

  const glyphs = createGlyphSheet(renderer.capabilities.getMaxAnisotropy(), redraw);
  const tiles = createTiles(glyphs.texture);
  const ground = createGround(glyphs.texture, tiles.fog);
  scene.add(ground.mesh);
  const outlines = createOutlines();
  group.add(tiles.mesh, ...outlines.map((outline) => outline.lines));

  const random = randomFrom(77);
  const formations = createFormations(random);
  const delays = Array.from({ length: TILES }, random);

  const pointer = { x: 0, y: 0, smoothX: 0, smoothY: 0 };
  const followPointer = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    pointer.x = event.clientX / window.innerWidth - 0.5;
    pointer.y = event.clientY / window.innerHeight - 0.5;
  };
  window.addEventListener("pointermove", followPointer, { passive: true });

  let spread = 1;
  /** Objects are smaller in windows that are less wide. */
  let room = 1;
  let isNarrow = false;
  /** Share of the full resolution. It drops on computers that draw slowly. */
  let quality = 1;
  let frameTime = 0;
  let previous = 0;
  let firstFrame: number | undefined;
  const helper = new THREE.Object3D();
  const corner = new THREE.Vector3();

  const placeTiles = (seconds: number, sinceStart: number, progress: number) => {
    const step = Math.min(STAGES - 2, Math.floor(progress));
    const between = progress - step;
    const [from, to] = [formations[step]!, formations[step + 1]!];
    // How close the story is to the steps that have a motion of their own.
    const sheet = clamp(1 - progress);
    const request = clamp(1 - Math.abs(progress - 2) * 2.5);
    const training = clamp(1 - Math.abs(progress - 3) * 2.5);
    const entrance = isCalm() ? 1 : clamp(sinceStart / 1_700);

    for (let tile = 0; tile < TILES; tile += 1) {
      const delay = delays[tile]!;
      // Tiles leave one after another, so the group flows instead of jumping.
      const share = ease(clamp((between - delay * 0.35) / 0.65));
      const [p, q] = [tile * 3, tile * 2];
      let x = mix(from.position[p]!, to.position[p]!, share);
      let y = mix(from.position[p + 1]!, to.position[p + 1]!, share);
      let z = mix(from.position[p + 2]!, to.position[p + 2]!, share);
      let tiltX = mix(from.tilt[q]!, to.tilt[q]!, share);
      let tiltY = mix(from.tilt[q + 1]!, to.tilt[q + 1]!, share);
      let size = mix(from.size[tile]!, to.size[tile]!, share);
      let depth = 1;
      z += Math.sin(share * Math.PI) * (1 + delay * 2);

      if (sheet) {
        const [waveX, waveY] = [x * 0.42 + seconds * 0.7, y * 0.5 - seconds * 0.45];
        z += sheet * (Math.sin(waveX) * 0.75 + Math.cos(waveY) * 0.45);
        tiltY -= sheet * Math.cos(waveX) * 0.3;
        tiltX -= sheet * Math.sin(waveY) * 0.2;
        const missing = 1 - clamp((entrance - delay * 0.5) * 2);
        z += missing * missing * 7;
        size *= 1 - missing;
      }

      const record = tile - DATASET_TILES;
      if (record >= 0) {
        if (share > 0 && share < 1) tiltY += share * Math.PI * 2;
        if (request && record >= REQUEST.first && record < REQUEST.end) {
          y += request * (0.5 - 0.5 * Math.cos(seconds * 1.1)) * 2.1;
        }
        if (training && record >= UPDATES.first && record < UPDATES.end) {
          const node = (record - UPDATES.first) % 4;
          const travelled = 0.18 + 0.62 * (0.5 - 0.5 * Math.cos(seconds * 1.25 - node * 0.35));
          x += training * NODES[node]![0] * travelled;
          y += training * NODES[node]![1] * travelled;
          z += training * 1.1;
        }
        if (training && record < MODEL_END) {
          const angle = seconds * 0.5 * training;
          const [oldX, oldZ] = [x, z];
          x = mix(x, oldX * Math.cos(angle) - oldZ * Math.sin(angle), training);
          z = mix(z, oldX * Math.sin(angle) + oldZ * Math.cos(angle), training);
          tiltY -= angle * training;
          depth = 1 + training * 3;
        }
      }

      helper.position.set(x, y, z);
      helper.rotation.set(tiltX, tiltY, 0);
      helper.scale.setScalar(size || 1e-4);
      helper.scale.z *= depth;
      helper.updateMatrix();
      tiles.mesh.setMatrixAt(tile, helper.matrix);
      const look = share > 0.5 ? to : from;
      tiles.glyph.array[tile] = look.glyph[tile]!;
      tiles.color.array[tile] = look.color[tile]!;
    }
    tiles.mesh.instanceMatrix.needsUpdate = true;
    tiles.glyph.needsUpdate = true;
    tiles.color.needsUpdate = true;
  };

  const placeGroup = (seconds: number, progress: number) => {
    const step = Math.min(STAGES - 2, Math.floor(progress));
    const share = ease(progress - step);
    const [from, to] = [POSES[step]!, POSES[step + 1]!];
    const at = from.at.map((value, axis) => mix(value, to.at[axis]!, share)) as [
      number,
      number,
      number,
    ];
    const turn = from.turn.map((value, axis) => mix(value, to.turn[axis]!, share)) as [
      number,
      number,
      number,
    ];
    if (isNarrow) {
      // The scene is above the text on small screens.
      group.position.set(progress < 0.5 ? 1.5 : 0, 2.7 + at[1] * 0.4, at[2]);
      group.scale.setScalar(mix(0.84, 0.58, clamp(progress - 3)));
    } else {
      group.position.set(at[0] * spread, at[1], at[2]);
      const first = Math.min(1, spread + 0.08);
      group.scale.setScalar(mix(step ? from.size * room : first, to.size * room, share));
    }
    pointer.smoothX += (pointer.x - pointer.smoothX) * 0.05;
    pointer.smoothY += (pointer.y - pointer.smoothY) * 0.05;
    const sway = isCalm() ? 0 : Math.sin(seconds * 0.3) * 0.04;
    group.rotation.set(
      turn[0] + pointer.smoothY * 0.1,
      turn[1] + pointer.smoothX * 0.16 + sway,
      turn[2],
    );
    ground.place(progress, {
      sheet: {
        at: isNarrow ? [1.5, 2.7, -3] : [POSES[0].at[0] * spread, 0, -3],
        turn: [
          POSES[0].turn[0] + pointer.smoothY * 0.1,
          POSES[0].turn[1] + pointer.smoothX * 0.16 + sway,
          POSES[0].turn[2],
        ],
        size: isNarrow ? 0.84 : Math.min(1, spread + 0.08),
      },
      floor: { at: [0, isNarrow ? -1 : FLOOR, -8], turn: [-Math.PI / 2, 0, 0], size: 1 },
    });
  };

  const resize = () => {
    const { clientWidth: width, clientHeight: height } = stage;
    if (!width || !height) return;
    isNarrow = width <= NARROW;
    renderer.setPixelRatio(quality * Math.min(window.devicePixelRatio, isNarrow ? 1.5 : 1.75));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.position.z = isNarrow ? 27 : 21;
    camera.updateProjectionMatrix();
    spread = Math.min(1.1, camera.aspect / 1.75);
    room = Math.min(1, Math.max(0.6, camera.aspect / 2.5));
    tiles.fog.set(isNarrow ? 28 : 21, isNarrow ? 42 : 35);
    redraw();
  };
  resize();

  const keepPace = (now: number) => {
    const elapsed = now - previous;
    previous = now;
    // Longer gaps are pauses, not slow frames.
    if (isCalm() || elapsed > 250) return;
    frameTime = mix(frameTime, elapsed, 0.08);
    if (frameTime < 40 || quality <= 0.5) return;
    quality -= 0.25;
    frameTime = 0;
    resize();
  };

  return {
    resize,
    render(now, progress) {
      firstFrame ??= now;
      keepPace(now);
      const seconds = isCalm() ? 0 : now / 1_000;
      placeTiles(seconds, now - firstFrame, progress);
      placeGroup(seconds, progress);
      ground.animate(seconds, isCalm() ? 1 : clamp((now - firstFrame) / 1_700), progress);
      outlines.forEach((outline) => {
        outline.material.opacity = 0.55 * clamp(1 - Math.abs(progress - outline.stage) * 2.8);
      });
      renderer.render(scene, camera);
    },
    locate(point) {
      corner.set(...point);
      group.localToWorld(corner).project(camera);
      return {
        x: ((corner.x + 1) / 2) * stage.clientWidth,
        y: ((1 - corner.y) / 2) * stage.clientHeight,
      };
    },
    dispose() {
      window.removeEventListener("pointermove", followPointer);
      outlines.forEach((outline) => {
        outline.lines.geometry.dispose();
        outline.material.dispose();
      });
      tiles.dispose();
      ground.dispose();
      glyphs.texture.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}

/** Thin frames: around the dataset, the owner nodes, and the linked blocks. */
function createOutlines() {
  const outline = (stage: number, size: Triple, at: Triple) => {
    const material = new THREE.LineBasicMaterial({
      color: 0x14161a,
      transparent: true,
      opacity: 0,
    });
    const box = new THREE.BoxGeometry(...size);
    const lines = new THREE.LineSegments(new THREE.EdgesGeometry(box), material);
    box.dispose();
    lines.position.set(...at);
    return { stage, material, lines };
  };
  return [
    outline(1, [4.2, 4.2, 4.2], [-2.5, 0, 0]),
    ...NODES.map(([x, y]) => outline(3, [2.1, 2.1, 3.5], [x, y, -0.05])),
    ...[0, 1, 2, 3, 4].map((block) => outline(4, [3.5, 3.5, 0.5], [(block - 2) * 3.7, 0.5, 0])),
    ...[1, 2, 3, 4].map((link) => outline(4, [0.2, 0.2, 0.2], [(link - 2.5) * 3.7, 0.5, 0])),
  ];
}
