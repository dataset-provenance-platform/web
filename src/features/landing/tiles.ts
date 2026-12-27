/** The letter tiles: one picture with all characters, the shaders, and the mesh of moving tiles. */
import * as THREE from "three";

import { TILES } from "./formations";
import { GEEZ, LATIN, LATIN_START } from "./letters";

/** All characters on one picture of 16 by 8 cells: Ge'ez first, Latin letters and digits after. */
export function createGlyphSheet(anisotropy: number, redraw: () => void) {
  const canvas = document.createElement("canvas");
  canvas.width = 2_048;
  canvas.height = 1_024;
  const context = canvas.getContext("2d")!;
  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = anisotropy;

  const fonts = {
    geez: '600 76px "Noto Sans Ethiopic Variable", sans-serif',
    latin: '500 92px "Geist Mono Variable", monospace',
  };
  const write = (characters: string[], start: number, font: string) => {
    context.font = font;
    characters.forEach((character, index) => {
      const cell = start + index;
      context.fillText(character, (cell % 16) * 128 + 64, Math.floor(cell / 16) * 128 + 68);
    });
  };
  const paint = () => {
    context.fillStyle = "#000";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = "#fff";
    context.textAlign = "center";
    context.textBaseline = "middle";
    write(GEEZ, 0, fonts.geez);
    write(LATIN, LATIN_START, fonts.latin);
    texture.needsUpdate = true;
    redraw();
  };
  paint();
  // The first picture may use substitute fonts, until the real ones are loaded.
  void Promise.all([
    document.fonts.load(fonts.geez, GEEZ.join("")),
    document.fonts.load(fonts.latin, LATIN.join("")),
  ]).then(paint, () => undefined);
  return { texture };
}

const vertexShader = /* glsl */ `
  attribute float glyph;
  attribute float color;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying float vGlyph, vColor, vGlow, vFront, vDistance;

  void main() {
    vUv = uv;
    vGlyph = glyph;
    vColor = color;
    vGlow = 0.0;
    vFront = step(0.5, normal.z);
    vNormal = normalize(mat3(modelViewMatrix) * mat3(instanceMatrix) * normal);
    vec4 viewed = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
    vDistance = -viewed.z;
    gl_Position = projectionMatrix * viewed;
  }
`;

/** Shared by the moving tiles and the ground. */
export const fragmentShader = /* glsl */ `
  uniform sampler2D sheet;
  uniform vec2 fog;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying float vGlyph, vColor, vGlow, vFront, vDistance;

  void main() {
    vec3 pale = vec3(0.945, 0.957, 0.976);
    vec3 blue = vec3(0.04, 0.325, 0.847);
    vec3 dark = vec3(0.08, 0.086, 0.102);
    vec3 base = vColor < 0.5 ? pale : vColor < 1.5 ? blue : dark;
    vec3 letter = vColor < 0.5 ? dark : vec3(1.0);
    base = mix(base, blue, vGlow);
    letter = mix(letter, vec3(1.0), vGlow);

    vec3 light = normalize(vec3(-0.35, 0.6, 0.75));
    vec3 result = base * (0.62 + 0.42 * max(dot(normalize(vNormal), light), 0.0));

    if (vFront > 0.5) {
      vec2 edge = min(vUv, 1.0 - vUv);
      result = mix(base * 0.78, result, smoothstep(0.015, 0.05, min(edge.x, edge.y)));
      if (vGlyph > -0.5) {
        float index = floor(vGlyph + 0.5);
        vec2 cell = vec2(mod(index, 16.0), 7.0 - floor(index / 16.0));
        result = mix(result, letter, texture2D(sheet, (cell + vUv) / vec2(16.0, 8.0)).r);
      }
    }
    // Far tiles fade into the white page.
    result = mix(result, vec3(1.0), smoothstep(fog.x, fog.y, vDistance));
    gl_FragColor = vec4(result, 1.0);
  }
`;

/** All tiles are one mesh, so the browser draws them in a single call. */
export function createTiles(sheet: THREE.Texture) {
  const geometry = new THREE.BoxGeometry(0.46, 0.46, 0.1);
  const glyph = new THREE.InstancedBufferAttribute(new Float32Array(TILES), 1);
  const color = new THREE.InstancedBufferAttribute(new Float32Array(TILES), 1);
  geometry.setAttribute("glyph", glyph);
  geometry.setAttribute("color", color);
  const fog = new THREE.Vector2(20, 34);
  const material = new THREE.ShaderMaterial({
    uniforms: { sheet: { value: sheet }, fog: { value: fog } },
    vertexShader,
    fragmentShader,
  });
  const mesh = new THREE.InstancedMesh(geometry, material, TILES);
  mesh.frustumCulled = false;
  const dispose = () => {
    mesh.dispose();
    geometry.dispose();
    material.dispose();
  };
  return { mesh, glyph, color, fog, dispose };
}
