import { BufferGeometry, Float32BufferAttribute, Vector3 } from "three";

export interface TreeShape {
  height: number; // trunk height
  radius: number; // max branch reach at the bottom whorl
  whorls: number;
  perWhorl: number;
  droop: number; // how much branches hang
  snow: number; // 0..1 how much snow settles on upward faces
  seed: number;
}

/** Small seeded RNG so every variant is stable between runs. */
function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const NEEDLE_DARK = [0.035, 0.12, 0.1];
const NEEDLE_MID = [0.07, 0.24, 0.17];
const NEEDLE_TIP = [0.17, 0.36, 0.24];
const BARK = [0.16, 0.1, 0.07];
const SNOW_LIGHT = [0.93, 0.96, 1.0];
const SNOW_SHADE = [0.62, 0.72, 0.86];

const mix = (a: number[], b: number[], t: number) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/**
 * One conifer: a tapered trunk plus whorls of drooping, zig-zag-edged branches (triangular prisms),
 * with leader spike. Vertex colours carry the look: shaded dark inside, lighter at the tips,
 * and snow on every surface that faces up. Winding is fixed against each branch's own centre,
 * so normals are always outward.
 */
export function buildConifer(shape: TreeShape): BufferGeometry {
  const r = rng(shape.seed);
  const pos: number[] = [];
  const col: number[] = [];
  const meta: { y: number; reach: number; tip: number; bark: boolean }[] = [];

  const A = new Vector3(), B = new Vector3(), C = new Vector3(), N = new Vector3(), M = new Vector3();
  const tri = (a: number[], b: number[], c: number[], center: number[], y: number, reach: number, tip: number, bark = false) => {
    A.set(a[0], a[1], a[2]); B.set(b[0], b[1], b[2]); C.set(c[0], c[1], c[2]);
    N.subVectors(B, A).cross(M.subVectors(C, A));
    M.copy(A).add(B).add(C).multiplyScalar(1 / 3).sub(new Vector3(center[0], center[1], center[2]));
    const flip = N.dot(M) < 0;
    const p = flip ? [a, c, b] : [a, b, c];
    for (const v of p) pos.push(v[0], v[1], v[2]);
    for (let i = 0; i < 3; i++) meta.push({ y, reach, tip, bark });
  };

  // ---- trunk ----
  const TS = 6;
  const trunkTop = shape.height * 0.97;
  for (let s = 0; s < TS; s++) {
    const a0 = (s / TS) * Math.PI * 2, a1 = ((s + 1) / TS) * Math.PI * 2;
    const rb = 0.2, rt = 0.03;
    const b0 = [Math.cos(a0) * rb, -0.2, Math.sin(a0) * rb], b1 = [Math.cos(a1) * rb, -0.2, Math.sin(a1) * rb];
    const t0 = [Math.cos(a0) * rt, trunkTop, Math.sin(a0) * rt], t1 = [Math.cos(a1) * rt, trunkTop, Math.sin(a1) * rt];
    const c = [0, shape.height * 0.4, 0];
    tri(b0, b1, t1, c, 0.1, 0, 0, true);
    tri(b0, t1, t0, c, 0.1, 0, 0, true);
  }

  // ---- branch whorls ----
  const RINGS = 5; // spine points per branch
  for (let w = 0; w < shape.whorls; w++) {
    const t = w / (shape.whorls - 1); // 0 bottom .. 1 top
    const y0 = shape.height * (0.1 + 0.86 * t);
    const reach = shape.radius * Math.pow(1 - t * 0.96, 0.92) + 0.12;
    const count = Math.max(4, Math.round(shape.perWhorl * (1 - t * 0.5)));
    const twist = r() * Math.PI * 2;
    for (let k = 0; k < count; k++) {
      const ang = twist + (k / count) * Math.PI * 2 + (r() - 0.5) * 0.5;
      const L = reach * (0.82 + r() * 0.36);
      const dx = Math.cos(ang), dz = Math.sin(ang);
      const droop = shape.droop * (0.7 + r() * 0.6) * (1 - t * 0.35);
      const lift = 0.1 + r() * 0.2; // branches rise slightly then hang
      const width = Math.max(0.1, L * 0.34) * (0.85 + r() * 0.3);
      const spine: number[][] = [];
      const ringsPts: number[][][] = [];
      for (let i = 0; i < RINGS; i++) {
        const u = i / (RINGS - 1);
        const d = L * u;
        const yy = y0 + lift * L * Math.sin(u * 2.4) * 0.5 - droop * L * u * u;
        spine.push([dx * d, yy, dz * d]);
      }
      for (let i = 0; i < RINGS; i++) {
        const u = i / (RINGS - 1);
        const zig = i % 2 === 0 ? 1 : 0.62; // jagged needle edge
        const wd = width * Math.pow(1 - u, 0.65) * zig + 0.01;
        const th = wd * 0.38;
        const px = -dz, pz = dx; // perpendicular, horizontal
        const s = spine[i];
        // top ridge, left, right, underside
        ringsPts.push([
          [s[0], s[1] + th, s[2]],
          [s[0] + px * wd, s[1] - th * 0.35, s[2] + pz * wd],
          [s[0] - px * wd, s[1] - th * 0.35, s[2] - pz * wd],
          [s[0], s[1] - th * 0.95, s[2]],
        ]);
      }
      for (let i = 0; i < RINGS - 1; i++) {
        const a = ringsPts[i], b = ringsPts[i + 1];
        const cen = [(spine[i][0] + spine[i + 1][0]) / 2, (spine[i][1] + spine[i + 1][1]) / 2, (spine[i][2] + spine[i + 1][2]) / 2];
        const u = (i + 0.5) / (RINGS - 1);
        // faces: top-left, top-right, bottom-left, bottom-right
        const sides: [number, number][] = [[0, 1], [0, 2], [1, 3], [2, 3]];
        for (const [p, q] of sides) {
          tri(a[p], a[q], b[q], cen, y0, t, u);
          tri(a[p], b[q], b[p], cen, y0, t, u);
        }
      }
      // tip cap
      const last = ringsPts[RINGS - 1];
      const tipP = [spine[RINGS - 1][0] + dx * 0.12, spine[RINGS - 1][1] - 0.05, spine[RINGS - 1][2] + dz * 0.12];
      const cen = spine[RINGS - 1];
      tri(last[0], last[1], tipP, cen, y0, t, 1);
      tri(last[0], tipP, last[2], cen, y0, t, 1);
      tri(last[1], last[3], tipP, cen, y0, t, 1);
      tri(last[3], last[2], tipP, cen, y0, t, 1);
    }
  }

  // ---- leader spike ----
  const base = shape.height * 0.9, topY = shape.height * 1.12, sr = 0.17;
  const ring: number[][] = [];
  for (let i = 0; i < 5; i++) ring.push([Math.cos((i / 5) * 6.2832) * sr, base, Math.sin((i / 5) * 6.2832) * sr]);
  for (let i = 0; i < 5; i++) tri(ring[i], ring[(i + 1) % 5], [0, topY, 0], [0, base, 0], base, 0, 1);

  // ---- colours from the (final) face normals ----
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  const n = g.getAttribute("normal");
  for (let i = 0; i < pos.length / 3; i++) {
    const m = meta[i];
    const ny = n.getY(i);
    let c: number[];
    if (m.bark) c = BARK;
    else {
      const tipLight = smooth(0.0, 1.0, m.tip);
      c = mix(mix(NEEDLE_DARK, NEEDLE_MID, smooth(0, 0.5, m.tip)), NEEDLE_TIP, tipLight * 0.6);
      // darker toward the bottom of the tree and under branches
      c = mix(c, NEEDLE_DARK, (1 - clamp01(m.y / shape.height)) * 0.35 + (ny < -0.2 ? 0.45 : 0));
      const upness = smooth(0.12, 0.62, ny);
      const cover = clamp01(shape.snow * upness * (0.55 + 0.55 * (1 - m.tip * 0.3)));
      const snow = mix(SNOW_SHADE, SNOW_LIGHT, smooth(0.3, 0.95, ny));
      c = mix(c, snow, cover);
    }
    col.push(c[0], c[1], c[2]);
  }
  g.setAttribute("color", new Float32BufferAttribute(col, 3));
  return g;
}
