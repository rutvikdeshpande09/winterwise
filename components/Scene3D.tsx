"use client";
import { useEffect, useRef } from "react";
import { buildConifer } from "./treeGeometry";
import {
  AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, CanvasTexture, Color, DirectionalLight,
  DoubleSide, Float32BufferAttribute, FogExp2, Group, HemisphereLight, InstancedMesh, Material, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, Object3D, PerspectiveCamera, PlaneGeometry, Points, RepeatWrapping, Scene,
  ShaderMaterial, SphereGeometry, SRGBColorSpace, Vector2, Vector3, WebGLRenderer,
} from "three";

export type SceneStatus = "GO" | "CAUTION" | "STAY IN" | "IDLE";
export interface SceneParams {
  status: SceneStatus;
  windKmh: number;
  snow: number; // 0..1 how snowy
  fog: boolean;
  feelsC: number;
  isDay: boolean;
}
export type SceneFailReason = "unsupported" | "software";

const TINT: Record<SceneStatus, number> = { GO: 0x7ce8b0, CAUTION: 0xffd36b, "STAY IN": 0xff9c9c, IDLE: 0x8fd3f4 };

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

// ---- procedural noise + terrain -------------------------------------------
const hash = (x: number, z: number) => {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
function vnoise(x: number, z: number) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const a = hash(xi, zi), b = hash(xi + 1, zi), c = hash(xi, zi + 1), d = hash(xi + 1, zi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x: number, z: number, oct = 4) {
  let a = 0.5, f = 1, sum = 0;
  for (let i = 0; i < oct; i++) { sum += a * vnoise(x * f, z * f); f *= 2; a *= 0.5; }
  return sum;
}
function terrainHeight(x: number, z: number): number {
  const r = Math.hypot(x, z);
  let h = (fbm(x * 0.035, z * 0.035) - 0.5) * 7;
  h += (fbm(x * 0.12 + 11, z * 0.09 - 7, 3) - 0.5) * 1.4;
  h += Math.sin(z * 0.9 + fbm(x * 0.08, z * 0.08) * 6) * 0.07 + Math.sin(x * 0.35 + z * 0.15) * 0.05; // wind ripples
  h *= 0.45 + 0.55 * smoothstep(10, 45, r);
  const ridge = Math.abs(fbm(x * 0.018 + 3, z * 0.018 - 5, 5) * 2 - 1);
  h += smoothstep(55, 140, r) * (10 + 38 * (1 - ridge)); // distant mountains
  return h;
}

// ---- GLSL -----------------------------------------------------------------
// three.js colours are linear. Built-in materials convert them to sRGB on output; a custom shader has to
// do it itself with <colorspace_fragment>, or the sky ends up darker than the fog it should blend into.
const FLAKE_VERT = `
attribute vec4 aRand;
uniform float uTime, uBase, uPR, uFall, uIntensity, uSize;
uniform vec2 uWind; uniform vec3 uCam; uniform vec3 uBox;
varying float vAlpha;
void main(){
  float spd = 0.7 + aRand.x * 0.9;
  vec3 p = position * uBox;
  p.y = p.y + uBase - uTime * uFall * spd;
  float sway = 0.5 + 0.5 * aRand.y;
  float drift = 0.55 + aRand.y * 0.9;
  p.x += uTime * uWind.x * drift + sin(uTime * 0.8 + aRand.z * 40.0) * 0.5 * sway;
  p.z += uTime * uWind.y * drift + cos(uTime * 0.7 + aRand.z * 55.0) * 0.5 * sway;
  p.x = mod(p.x - uCam.x + uBox.x * 0.5, uBox.x) - uBox.x * 0.5 + uCam.x;
  p.z = mod(p.z - uCam.z + uBox.z * 0.5, uBox.z) - uBox.z * 0.5 + uCam.z;
  p.y = uBase + mod(p.y - uBase, uBox.y);
  vec4 mv = viewMatrix * vec4(p, 1.0);
  float dist = -mv.z;
  gl_Position = projectionMatrix * mv;
  float on = step(aRand.w, uIntensity);
  gl_PointSize = on * clamp(uSize * (0.5 + aRand.x) * uPR * 28.0 / max(dist, 0.5), 0.0, 36.0);
  vAlpha = on * smoothstep(0.6, 5.0, dist) * (1.0 - smoothstep(35.0, 62.0, dist)) * (0.55 + 0.45 * aRand.y);
}`;
const FLAKE_FRAG = `
uniform vec3 uColor; varying float vAlpha;
void main(){
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float a = (1.0 - smoothstep(0.3, 1.0, d)) * vAlpha;
  if (a < 0.01) discard;
  gl_FragColor = vec4(uColor, a);
  #include <colorspace_fragment>
}`;
const GLINT_VERT = `
attribute float aSeed; uniform float uTime, uPR; varying float vTw;
void main(){
  float tw = pow(0.5 + 0.5 * sin(uTime * (1.5 + aSeed * 4.0) + aSeed * 60.0), 10.0);
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  float dist = -mv.z;
  gl_Position = projectionMatrix * mv;
  gl_PointSize = clamp((1.5 + tw * 5.0) * uPR * 26.0 / max(dist, 1.0), 0.0, 14.0);
  vTw = tw * (1.0 - smoothstep(30.0, 70.0, dist));
}`;
const GLINT_FRAG = `
uniform vec3 uColor; varying float vTw;
void main(){
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float a = (1.0 - smoothstep(0.0, 1.0, d)) * vTw;
  if (a < 0.02) discard;
  gl_FragColor = vec4(uColor, a);
  #include <colorspace_fragment>
}`;
const SKY_VERT = `varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const SKY_FRAG = `
#include <common>
#include <dithering_pars_fragment>
varying vec3 vDir; uniform vec3 uTop, uHorizon, uTint; uniform float uTintAmt;
void main(){
  float h = normalize(vDir).y;
  float t = smoothstep(-0.05, 0.8, h);
  vec3 col = mix(uHorizon, uTop, pow(t, 0.7));
  col += uTint * exp(-abs(h) * 6.0) * uTintAmt;
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
  #include <dithering_fragment>
}`;
const AURORA_VERT = `varying vec2 vUv; uniform float uTime;
void main(){ vUv = uv; vec3 p = position; p.y += sin(p.x*0.12 + uTime*0.3)*3.0; p.z += sin(p.x*0.07 + uTime*0.2)*5.0;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.0); }`;
const AURORA_FRAG = `varying vec2 vUv; uniform float uTime; uniform vec3 uA; uniform vec3 uB; uniform float uI;
void main(){
  float curtain = smoothstep(0.0,0.22,vUv.y) * (1.0 - smoothstep(0.3,1.0,vUv.y)) * smoothstep(0.0,0.18,vUv.x) * (1.0 - smoothstep(0.82,1.0,vUv.x));
  float bands = 0.55 + 0.45*sin(vUv.x*20.0 + uTime*0.6 + sin(vUv.x*5.0 + uTime*0.2)*2.0);
  gl_FragColor = vec4(mix(uA, uB, vUv.y), curtain*bands*uI); // left unconverted on purpose: the deeper colour keeps GO / CAUTION / STAY IN readable in the glow
}`;
const MIST_VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const MIST_FRAG = `
varying vec2 vUv; uniform float uTime, uAmt, uAspect; uniform vec2 uWind; uniform vec3 uColor;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(h(i),h(i+vec2(1.0,0.0)),f.x), mix(h(i+vec2(0.0,1.0)),h(i+vec2(1.0,1.0)),f.x), f.y); }
float fbm(vec2 p){ float a=0.5,s=0.0; for(int i=0;i<4;i++){ s+=a*n(p); p*=2.02; a*=0.5; } return s; }
void main(){
  vec2 uv = vUv * vec2(uAspect, 1.0) * 2.5;
  vec2 w = uWind * uTime * 0.05;
  float f = fbm(uv + vec2(w.x, uTime * 0.02));
  float g = fbm(uv * 1.7 - w * 1.4 + 7.3);
  float m = smoothstep(0.38, 0.85, f * 0.6 + g * 0.5);
  float vert = mix(0.5, 1.0, 1.0 - vUv.y);
  gl_FragColor = vec4(uColor, m * uAmt * vert * 0.45);
  #include <colorspace_fragment>
}`;

// fine snow grain normal map, generated once
function makeGrainNormal(): CanvasTexture {
  const N = 128;
  const hgt = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) hgt[y * N + x] = hash(x * 1.7, y * 2.3) * 0.6 + vnoise(x * 0.35, y * 0.35) * 0.4;
  const cv = document.createElement("canvas");
  cv.width = cv.height = N;
  const g = cv.getContext("2d")!;
  const img = g.createImageData(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const l = hgt[y * N + ((x + N - 1) % N)], r = hgt[y * N + ((x + 1) % N)];
    const u = hgt[((y + N - 1) % N) * N + x], d = hgt[((y + 1) % N) * N + x];
    const nx = (l - r) * 2.2, ny = (u - d) * 2.2, len = Math.hypot(nx, ny, 1);
    const i = (y * N + x) * 4;
    img.data[i] = ((nx / len) * 0.5 + 0.5) * 255;
    img.data[i + 1] = ((ny / len) * 0.5 + 0.5) * 255;
    img.data[i + 2] = ((1 / len) * 0.5 + 0.5) * 255;
    img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new CanvasTexture(cv);
  t.wrapS = t.wrapT = RepeatWrapping;
  return t;
}

const NIGHT = { top: new Color(0x040a14), horizon: new Color(0x16263c), hemiSky: new Color(0x7ea6d9), hemiGround: new Color(0x0b1626), hemiI: 0.85, dir: new Color(0xcfe0ff), dirI: 1.6, tintAmt: 0.035 };
const DAY = { top: new Color(0x6d8cac), horizon: new Color(0xc3d3e1), hemiSky: new Color(0xdbe8f4), hemiGround: new Color(0x7e92a8), hemiI: 1.25, dir: new Color(0xfff2dc), dirI: 1.5, tintAmt: 0.05 };
const WHITEOUT = new Color(0xaab6c2);

export default function Scene3D({ params, onFail }: { params: SceneParams; onFail: (r: SceneFailReason) => void }) {
  const mount = useRef<HTMLDivElement>(null);
  const scrimRef = useRef<HTMLDivElement>(null);
  const paramsRef = useRef(params);
  const redraw = useRef<() => void>(() => {});

  useEffect(() => {
    paramsRef.current = params;
    redraw.current();
  }, [params]);

  useEffect(() => {
    const el = mount.current;
    if (!el) return;
    let cancelled = false;
    let teardown: (() => void) | null = null;
    const tick = () => new Promise<void>((r) => setTimeout(r, 0));

    const init = async () => {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const small = window.innerWidth < 700;

      let renderer: WebGLRenderer;
      try {
        renderer = new WebGLRenderer({ antialias: !small, powerPreference: "high-performance" });
      } catch {
        onFail("unsupported");
        return;
      }
      let pixelRatio = Math.min(window.devicePixelRatio || 1, small ? 1.25 : 2);
      let w = el.clientWidth || window.innerWidth;
      let h = el.clientHeight || window.innerHeight;
      renderer.setPixelRatio(pixelRatio);
      renderer.setSize(w, h);
      renderer.outputColorSpace = SRGBColorSpace;
      renderer.domElement.style.display = "block";
      el.appendChild(renderer.domElement);
      const abort = () => {
        renderer.dispose();
        renderer.forceContextLoss();
        renderer.domElement.remove();
      };
      {
        const gl = renderer.getContext();
        const dbg = gl.getExtension("WEBGL_debug_renderer_info");
        const gpu = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : "";
        const forced = new URLSearchParams(window.location.search).has("force3d") || window.localStorage.getItem("winterwise.force3d") === "1";
        if (/swiftshader|llvmpipe|software/i.test(gpu) && !forced) {
          abort();
          onFail("software");
          return;
        }
      }

      const scene = new Scene();
      const skyColor = new Color(0x16263c);
      scene.background = skyColor;
      const fog = new FogExp2(0x16263c, 0.012);
      scene.fog = fog;
      const camera = new PerspectiveCamera(small ? 62 : 54, w / h, 0.1, 600);
      scene.add(camera);

      const hemi = new HemisphereLight(0x7ea6d9, 0x0b1626, 0.85);
      scene.add(hemi);
      const sun = new DirectionalLight(0xcfe0ff, 1.6);
      // Low sun behind the trees, so their shadows fall toward the viewer. Nothing that casts a shadow moves
      // (branch sway is tiny), so the shadow map is drawn once and reused instead of every frame.
      sun.target.position.set(0, 0, -20);
      sun.position.set(-40, 45, -75);
      renderer.shadowMap.enabled = true;
      sun.castShadow = true;
      sun.shadow.mapSize.setScalar(small ? 1024 : 2048);
      sun.shadow.camera.left = -60; sun.shadow.camera.right = 60;
      sun.shadow.camera.top = 45; sun.shadow.camera.bottom = -45;
      sun.shadow.camera.near = 1; sun.shadow.camera.far = 180;
      sun.shadow.normalBias = 0.06;
      sun.shadow.bias = -0.0005;
      sun.shadow.autoUpdate = false;
      sun.shadow.needsUpdate = true;
      scene.add(sun, sun.target);
      const rim = new DirectionalLight(TINT.IDLE, 0.35);
      rim.position.set(10, 14, -60);
      scene.add(rim);

      // ---- terrain: dense grid near the camera, coarse far away ----
      const half = small ? 48 : 90;
      const side = half * 2 + 1;
      const axis = (i: number) => Math.sign(i - half) * 150 * Math.pow(Math.abs(i - half) / half, 2.1);
      const posArr = new Float32Array(side * side * 3);
      const uvArr = new Float32Array(side * side * 2);
      for (let iz = 0; iz < side; iz++) for (let ix = 0; ix < side; ix++) {
        const x = axis(ix), z = axis(iz), k = iz * side + ix;
        posArr[k * 3] = x; posArr[k * 3 + 1] = terrainHeight(x, z); posArr[k * 3 + 2] = z;
        uvArr[k * 2] = x / 7; uvArr[k * 2 + 1] = z / 7;
      }
      const idx = new (side * side > 65535 ? Uint32Array : Uint16Array)((side - 1) * (side - 1) * 6);
      let q = 0;
      for (let iz = 0; iz < side - 1; iz++) for (let ix = 0; ix < side - 1; ix++) {
        const a = iz * side + ix, b = a + 1, c = a + side, d = c + 1;
        idx[q++] = a; idx[q++] = c; idx[q++] = b; idx[q++] = b; idx[q++] = c; idx[q++] = d;
      }
      const terrainGeo = new BufferGeometry();
      terrainGeo.setAttribute("position", new BufferAttribute(posArr, 3));
      terrainGeo.setAttribute("uv", new BufferAttribute(uvArr, 2));
      terrainGeo.setIndex(new BufferAttribute(idx, 1));
      terrainGeo.computeVertexNormals();
      const nrm = terrainGeo.attributes.normal;
      const col = new Float32Array(side * side * 3);
      const snowLight = new Color(0xeef5fb), snowShade = new Color(0xa9bdd4), rock = new Color(0x4a5568), c = new Color();
      for (let k = 0; k < side * side; k++) {
        const y = posArr[k * 3 + 1], ny = nrm.getY(k);
        c.copy(snowShade).lerp(snowLight, smoothstep(-3.5, 3, y));
        const rockMix = smoothstep(0.62, 0.38, ny) * smoothstep(6, 16, y);
        c.lerp(rock, rockMix * 0.85);
        col.set([c.r, c.g, c.b], k * 3);
      }
      terrainGeo.setAttribute("color", new BufferAttribute(col, 3));
      const grain = makeGrainNormal();
      grain.anisotropy = 4;
      const terrainMat = new MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0, normalMap: grain, normalScale: new Vector2(0.55, 0.55) });
      const terrain = new Mesh(terrainGeo, terrainMat);
      terrain.receiveShadow = true;
      scene.add(terrain);
      await tick();
      if (cancelled) return abort();

      // ---- pines (snow-laden), instanced ----
      const treeMax = small ? 45 : 200;
      const spots: { x: number; z: number; s: number; r: number }[] = [];
      for (let tries = 0; tries < 2500 && spots.length < treeMax; tries++) {
        const x = (Math.random() - 0.5) * 190, z = (Math.random() - 0.5) * 190, rr = Math.hypot(x, z + 10);
        if (rr < 9 || rr > 95) continue;
        if (Math.abs(x) < 7 && z > -30) continue;
        if (fbm(x * 0.03 + 9, z * 0.03 - 4, 3) < 0.52) continue;
        spots.push({ x, z, s: 0.85 + Math.random() * 1.0, r: Math.random() * 6 });
      }
      const treeMeshes: InstancedMesh[] = [];
      const dummy = new Object3D();
      const treeU = { uTime: { value: 0 }, uSway: { value: 0.3 } };
      const treeMat = new MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0 });
      treeMat.onBeforeCompile = (sh) => {
        sh.uniforms.uTime = treeU.uTime;
        sh.uniforms.uSway = treeU.uSway;
        sh.vertexShader = sh.vertexShader
          .replace("#include <common>", "#include <common>\nuniform float uTime; uniform float uSway;")
          .replace(
            "#include <begin_vertex>",
            `#include <begin_vertex>
            float hh = clamp(position.y / 7.0, 0.0, 1.2);
            vec4 ip = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
            float ph = ip.x * 0.11 + ip.z * 0.17;
            float sw = (sin(uTime * 1.1 + ph) * 0.6 + sin(uTime * 2.3 + ph * 1.7 + position.x) * 0.25) * uSway;
            transformed.x += sw * hh * hh * 0.35;
            transformed.z += sw * hh * hh * 0.12;
            transformed.y += sin(uTime * 1.7 + position.x * 3.0 + ph) * uSway * 0.015 * hh * length(position.xz);`,
          );
      };
      const shapes = [
        { height: 6.2, radius: 1.75, whorls: 14, perWhorl: 9, droop: 0.5, snow: 0.72, seed: 11 }, // tall spruce
        { height: 4.6, radius: 2.1, whorls: 11, perWhorl: 9, droop: 0.38, snow: 0.6, seed: 23 }, // broad fir
        { height: 5.4, radius: 1.45, whorls: 13, perWhorl: 7, droop: 0.62, snow: 0.42, seed: 37 }, // sparse, heavy drooping
      ];
      const geos = shapes.map((sh) => buildConifer(small ? { ...sh, whorls: sh.whorls - 3, perWhorl: sh.perWhorl - 2 } : sh));
      const groups: typeof spots[] = [[], [], []];
      spots.forEach((sp, i) => groups[i % 3].push(sp));
      // small saplings between the big trees, reusing the same geometry
      const sap: typeof spots = [];
      for (let tries = 0; tries < 400 && sap.length < (small ? 15 : 70); tries++) {
        const x = (Math.random() - 0.5) * 110, z = (Math.random() - 0.5) * 110 - 10;
        if (Math.hypot(x, z + 10) < 10 || (Math.abs(x) < 6 && z > -25)) continue;
        sap.push({ x, z, s: 0.22 + Math.random() * 0.22, r: Math.random() * 6 });
      }
      geos.forEach((geo, gi) => {
        // the camera starts at z = 16 and only walks forward, so trees behind it are never seen
        const list = [...groups[gi], ...sap.filter((_, i) => i % 3 === gi)].filter((sp) => sp.z < 22);
        const mesh = new InstancedMesh(geo, treeMat, list.length);
        list.forEach((sp, i) => {
          dummy.position.set(sp.x, terrainHeight(sp.x, sp.z) - 0.05, sp.z);
          dummy.rotation.set((Math.random() - 0.5) * 0.06, sp.r, (Math.random() - 0.5) * 0.06);
          const sy = sp.s * (0.95 + Math.random() * 0.2);
          dummy.scale.set(sp.s, sy, sp.s);
          dummy.updateMatrix();
          mesh.setMatrixAt(i, dummy.matrix);
        });
        mesh.frustumCulled = false;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        scene.add(mesh);
        treeMeshes.push(mesh);
      });
      await tick();
      if (cancelled) return abort();

      // ---- sky (follows the camera): dome, stars, moon/sun, aurora ----
      const sky = new Group();
      const skyMat = new ShaderMaterial({
        side: BackSide, depthWrite: false, fog: false, dithering: true,
        uniforms: { uTop: { value: new Color() }, uHorizon: { value: new Color() }, uTint: { value: new Color(TINT.IDLE) }, uTintAmt: { value: 0.3 } },
        vertexShader: SKY_VERT, fragmentShader: SKY_FRAG,
      });
      const dome = new Mesh(new SphereGeometry(300, 24, 16), skyMat);
      dome.renderOrder = -10;
      sky.add(dome);
      const starCount = small ? 260 : 520;
      const sp = new Float32Array(starCount * 3);
      for (let i = 0; i < starCount; i++) {
        const th = Math.random() * Math.PI * 2, ph = Math.acos(0.1 + Math.random() * 0.9);
        sp.set([280 * Math.sin(ph) * Math.cos(th), 280 * Math.cos(ph), 280 * Math.sin(ph) * Math.sin(th)], i * 3);
      }
      const starGeo = new BufferGeometry();
      starGeo.setAttribute("position", new Float32BufferAttribute(sp, 3));
      const starMat = new ShaderMaterial({
        transparent: true, depthWrite: false, fog: false, uniforms: { uO: { value: 0.8 } },
        vertexShader: "void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_PointSize = 1.6 + fract(sin(dot(position.xy, vec2(12.9898,78.233)))*43758.5453)*1.8; }",
        fragmentShader: "uniform float uO; void main(){ float d = length(gl_PointCoord-0.5)*2.0; gl_FragColor = vec4(0.85,0.92,1.0,(1.0-smoothstep(0.2,1.0,d))*uO); }",
      });
      sky.add(new Points(starGeo, starMat));
      const glowTex = (() => {
        const cv = document.createElement("canvas");
        cv.width = cv.height = 64;
        const g = cv.getContext("2d")!;
        const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
        grad.addColorStop(0, "rgba(255,255,255,1)");
        grad.addColorStop(0.25, "rgba(255,255,255,0.45)");
        grad.addColorStop(1, "rgba(255,255,255,0)");
        g.fillStyle = grad;
        g.fillRect(0, 0, 64, 64);
        return new CanvasTexture(cv);
      })();
      const moonMat = new MeshBasicMaterial({ map: glowTex, color: 0xdfeaff, transparent: true, opacity: 0.9, blending: AdditiveBlending, depthWrite: false, fog: false });
      const moon = new Mesh(new PlaneGeometry(70, 70), moonMat);
      moon.position.set(-110, 95, -200);
      moon.lookAt(0, 0, 0);
      sky.add(moon);
      const auroraMat = new ShaderMaterial({
        transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide, forceSinglePass: true, fog: false,
        uniforms: { uTime: { value: 0 }, uA: { value: new Color(TINT.IDLE) }, uB: { value: new Color(0x6fe3c1) }, uI: { value: 0.5 } },
        vertexShader: AURORA_VERT, fragmentShader: AURORA_FRAG,
      });
      const auroraGeo = new PlaneGeometry(260, 70, 80, 1);
      const a1 = new Mesh(auroraGeo, auroraMat); a1.position.set(0, 95, -210);
      const a2 = new Mesh(auroraGeo, auroraMat); a2.position.set(-120, 85, -150); a2.rotation.y = 0.6; a2.scale.set(0.8, 0.8, 1);
      sky.add(a1, a2);
      scene.add(sky);

      // ---- falling snow (GPU) ----
      const BOX = new Vector3(64, 30, 64);
      const maxFlakes = small ? 4500 : 16000;
      const fpos = new Float32Array(maxFlakes * 3), frand = new Float32Array(maxFlakes * 4);
      for (let i = 0; i < maxFlakes; i++) {
        fpos.set([Math.random(), Math.random(), Math.random()], i * 3);
        frand.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4);
      }
      const flakeGeo = new BufferGeometry();
      flakeGeo.setAttribute("position", new Float32BufferAttribute(fpos, 3));
      flakeGeo.setAttribute("aRand", new Float32BufferAttribute(frand, 4));
      const flakeMat = new ShaderMaterial({
        transparent: true, depthWrite: false,
        uniforms: {
          uTime: { value: 0 }, uBase: { value: 0 }, uPR: { value: pixelRatio }, uFall: { value: 1.4 }, uIntensity: { value: 0.3 },
          uSize: { value: 1.0 }, uWind: { value: new Vector2() }, uCam: { value: new Vector3() }, uBox: { value: BOX }, uColor: { value: new Color(0xffffff) },
        },
        vertexShader: FLAKE_VERT, fragmentShader: FLAKE_FRAG,
      });
      const flakes = new Points(flakeGeo, flakeMat);
      flakes.frustumCulled = false;
      scene.add(flakes);

      // ---- glints on the snow ----
      const glintN = small ? 350 : 900;
      const gp = new Float32Array(glintN * 3), gs = new Float32Array(glintN);
      for (let i = 0; i < glintN; i++) {
        const x = (Math.random() - 0.5) * 80, z = -45 + Math.random() * 80;
        gp.set([x, terrainHeight(x, z) + 0.06, z], i * 3);
        gs[i] = Math.random();
      }
      const glintGeo = new BufferGeometry();
      glintGeo.setAttribute("position", new Float32BufferAttribute(gp, 3));
      glintGeo.setAttribute("aSeed", new Float32BufferAttribute(gs, 1));
      const glintMat = new ShaderMaterial({
        transparent: true, depthWrite: false, blending: AdditiveBlending,
        uniforms: { uTime: { value: 0 }, uPR: { value: pixelRatio }, uColor: { value: new Color(0xffffff) } },
        vertexShader: GLINT_VERT, fragmentShader: GLINT_FRAG,
      });
      scene.add(new Points(glintGeo, glintMat));

      // ---- squall haze overlay (child of camera) ----
      const mistMat = new ShaderMaterial({
        transparent: true, depthTest: false, depthWrite: false,
        uniforms: { uTime: { value: 0 }, uAmt: { value: 0.3 }, uAspect: { value: w / h }, uWind: { value: new Vector2() }, uColor: { value: new Color(0xdbe6f1) } },
        vertexShader: MIST_VERT, fragmentShader: MIST_FRAG,
      });
      const mist = new Mesh(new PlaneGeometry(1, 1), mistMat);
      mist.renderOrder = 20;
      mist.position.z = -1;
      mist.frustumCulled = false;
      camera.add(mist);
      const fitMist = () => {
        const hh = 2 * Math.tan((camera.fov * Math.PI) / 360) * 1.05;
        mist.scale.set(hh * (w / h), hh, 1);
        mistMat.uniforms.uAspect.value = w / h;
      };
      fitMist();

      await tick();
      if (cancelled) return abort();
      await renderer.compileAsync(scene, camera);
      if (cancelled) return abort();

      // ---- state ----
      const tint = new Color(TINT.IDLE), tintTarget = new Color(TINT.IDLE);
      const cTop = new Color(), cHor = new Color(), cTmp = new Color();
      const ptr = { x: 0, y: 0, tx: 0, ty: 0 };
      let t = 0, last = performance.now(), raf = 0, frames = 0, acc = 0, adapted = false;
      let dayMix = paramsRef.current.isDay ? 1 : 0, snowNow = 0.3, windNow = 1, fogDensity = 0.012, gust = 0, intensityScale = 1;
      let camX = 0, camY = 3, camZ = 16;

      const scrollProgress = () => {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        return max > 0 ? clamp(window.scrollY / max, 0, 1) : 0;
      };

      const update = (dt: number) => {
        const p = paramsRef.current;
        const k = 1 - Math.exp(-dt * 2.5);
        tintTarget.set(TINT[p.status]);
        tint.lerp(tintTarget, k);
        dayMix += ((p.isDay ? 1 : 0) - dayMix) * k;
        const snowTarget = clamp(p.snow, 0, 1);
        snowNow += (snowTarget - snowNow) * k;
        const windTarget = clamp(p.windKmh / 10, 0, 7);
        windNow += (windTarget - windNow) * k;
        gust *= Math.exp(-dt * 0.9);

        const whiteout = clamp(snowNow * 0.55 + (p.fog ? 0.4 : 0) + windNow * 0.03, 0, 0.8);
        const cold = clamp(-p.feelsC / 28, 0, 1);

        // sky & light palette (night <-> day, whiteout, cold)
        cTop.copy(NIGHT.top).lerp(DAY.top, dayMix).lerp(WHITEOUT, whiteout * 0.7);
        cHor.copy(NIGHT.horizon).lerp(DAY.horizon, dayMix).lerp(WHITEOUT, whiteout * 0.85);
        cHor.lerp(cTmp.set(0x7fa8ff), cold * 0.12);
        skyMat.uniforms.uTop.value.copy(cTop);
        skyMat.uniforms.uHorizon.value.copy(cHor);
        skyMat.uniforms.uTint.value.copy(tint);
        skyMat.uniforms.uTintAmt.value = (NIGHT.tintAmt + (DAY.tintAmt - NIGHT.tintAmt) * dayMix) * (1 - whiteout);
        skyColor.copy(cHor);
        fog.color.copy(cHor);
        fogDensity += ((0.011 + (p.fog ? 0.022 : 0) + snowNow * 0.013 + windNow * 0.0012) - fogDensity) * k;
        fog.density = fogDensity;
        hemi.color.copy(NIGHT.hemiSky).lerp(DAY.hemiSky, dayMix);
        hemi.groundColor.copy(NIGHT.hemiGround).lerp(DAY.hemiGround, dayMix);
        hemi.intensity = NIGHT.hemiI + (DAY.hemiI - NIGHT.hemiI) * dayMix;
        sun.color.copy(NIGHT.dir).lerp(DAY.dir, dayMix);
        sun.intensity = (NIGHT.dirI + (DAY.dirI - NIGHT.dirI) * dayMix) * (1 - whiteout * 0.5);
        sun.shadow.intensity = 0.85 * (1 - whiteout); // heavy snow and fog scatter the light, so shadows fade
        rim.color.copy(tint);
        rim.intensity = 0.35 * (1 - dayMix * 0.5);

        starMat.uniforms.uO.value = (1 - dayMix) * (1 - whiteout) * 0.9;
        moonMat.color.set(0xdfeaff).lerp(cTmp.set(0xfff0d8), dayMix);
        moonMat.opacity = (0.9 - dayMix * 0.55) * (1 - whiteout);
        const aur = (1 - dayMix) * (1 - whiteout) * (p.status === "STAY IN" ? 0.4 : 0.6);
        auroraMat.uniforms.uA.value.copy(tint);
        auroraMat.uniforms.uTime.value = t;
        auroraMat.uniforms.uI.value = aur;

        // snow, wind
        const gustWave = 1 + 0.35 * Math.sin(t * 0.37) + 0.25 * Math.sin(t * 0.91 + 1.3) + gust * 1.5;
        const windX = -(windNow + 0.4 + ptr.x * 0.8) * gustWave;
        const windZ = (windNow * 0.25 + ptr.y * 0.3) * gustWave;
        treeU.uTime.value = t;
        treeU.uSway.value = 0.25 + windNow * 0.22 + gust * 0.5;
        flakeMat.uniforms.uTime.value = t;
        flakeMat.uniforms.uWind.value.set(windX, windZ);
        flakeMat.uniforms.uFall.value = 1.2 + snowNow * 0.9;
        flakeMat.uniforms.uIntensity.value = (0.1 + snowNow * 0.9) * intensityScale;
        flakeMat.uniforms.uSize.value = 0.9 + snowNow * 0.5;
        flakeMat.uniforms.uColor.value.copy(cTmp.set(0xffffff).lerp(cHor, 0.15));
        glintMat.uniforms.uTime.value = t;
        glintMat.uniforms.uColor.value.set(0xffffff).lerp(tint, 0.3);
        mistMat.uniforms.uTime.value = t;
        mistMat.uniforms.uWind.value.set(windX, windZ);
        mistMat.uniforms.uAmt.value = clamp(0.12 + snowNow * 0.45 + windNow * 0.05 + gust * 0.25, 0, 1);
        mistMat.uniforms.uColor.value.copy(cHor).lerp(cTmp.set(0xffffff), 0.35);

        // camera: pointer look, scroll walks forward over the snow
        ptr.x += (ptr.tx - ptr.x) * k;
        ptr.y += (ptr.ty - ptr.y) * k;
        const s = scrollProgress();
        const gz = 16 - 24 * s, gx = Math.sin(t * 0.05) * 1.5 + ptr.x * 1.2;
        camX += (gx - camX) * k; camZ += (gz - camZ) * k;
        const ground = terrainHeight(camX, camZ);
        camY += (ground + 2.3 + Math.sin(t * 0.5) * 0.05 - camY) * k;
        camera.position.set(camX, camY, camZ);
        const yaw = -ptr.x * 0.2 + Math.sin(t * 0.07) * 0.04;
        const pitch = -0.06 + ptr.y * 0.06;
        camera.lookAt(camX + Math.sin(yaw) * 30, camY + Math.tan(pitch) * 30, camZ - Math.cos(yaw) * 30);
        flakeMat.uniforms.uCam.value.copy(camera.position);
        flakeMat.uniforms.uBase.value = camY - 7;
        sky.position.copy(camera.position);

        if (scrimRef.current) scrimRef.current.style.opacity = String(0.05 + 0.5 * s + 0.1 * dayMix);
      };

      const draw = () => renderer.render(scene, camera);
      const frame = (now: number) => {
        raf = requestAnimationFrame(frame);
        if (now - last < 14) return;
        const dt = Math.min(0.05, (now - last) / 1000);
        acc += now - last;
        last = now;
        t += dt;
        update(dt);
        draw();
        if (!adapted && ++frames === 90) {
          adapted = true;
          if (acc / frames > 28) {
            pixelRatio = 1;
            renderer.setPixelRatio(1);
            renderer.setSize(w, h);
            flakeMat.uniforms.uPR.value = 1;
            glintMat.uniforms.uPR.value = 1;
            intensityScale = 0.5;
          }
        }
      };
      const resize = () => {
        w = el.clientWidth || window.innerWidth;
        h = el.clientHeight || window.innerHeight;
        renderer.setSize(w, h);
        camera.aspect = w / h;
        camera.fov = w / h < 0.8 ? 62 : 54;
        camera.updateProjectionMatrix();
        fitMist();
        if (reduce) redraw.current();
      };
      const onPointer = (e: PointerEvent) => {
        ptr.tx = (e.clientX / window.innerWidth - 0.5) * 2;
        ptr.ty = -(e.clientY / window.innerHeight - 0.5) * 2;
      };
      const onDown = () => { gust = Math.min(gust + 1, 2); };
      const onVis = () => {
        cancelAnimationFrame(raf);
        if (!document.hidden && !reduce) { last = performance.now(); raf = requestAnimationFrame(frame); }
      };
      const onScroll = () => { if (reduce) redraw.current(); };
      // phones can drop the graphics context; the one-off shadow map has to be drawn again afterwards
      const onRestored = () => { sun.shadow.needsUpdate = true; if (reduce) redraw.current(); };
      window.addEventListener("resize", resize);
      window.addEventListener("pointermove", onPointer, { passive: true });
      window.addEventListener("pointerdown", onDown, { passive: true });
      window.addEventListener("scroll", onScroll, { passive: true });
      document.addEventListener("visibilitychange", onVis);
      renderer.domElement.addEventListener("webglcontextrestored", onRestored);
      camera.updateProjectionMatrix();

      if (reduce) {
        t = 6;
        redraw.current = () => { update(3); draw(); };
        redraw.current();
      } else {
        redraw.current = () => {};
        raf = requestAnimationFrame(frame);
      }

      teardown = () => {
        cancelAnimationFrame(raf);
        window.removeEventListener("resize", resize);
        window.removeEventListener("pointermove", onPointer);
        window.removeEventListener("pointerdown", onDown);
        window.removeEventListener("scroll", onScroll);
        document.removeEventListener("visibilitychange", onVis);
        renderer.domElement.removeEventListener("webglcontextrestored", onRestored);
        sun.dispose();
        redraw.current = () => {};
        scene.traverse((obj) => {
          const m = obj as Mesh;
          m.geometry?.dispose?.();
          const mat = m.material as Material | Material[] | undefined;
          if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
          else mat?.dispose?.();
        });
        grain.dispose();
        glowTex.dispose();
        treeMeshes.forEach((m) => m.dispose());
        renderer.dispose();
        renderer.forceContextLoss();
        renderer.domElement.remove();
      };
    };
    void init();
    return () => {
      cancelled = true;
      teardown?.();
    };
  }, [onFail]);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0">
      <div ref={mount} className="absolute inset-0" />
      <div ref={scrimRef} className="absolute inset-0 bg-night-950" style={{ opacity: 0.08 }} />
    </div>
  );
}
