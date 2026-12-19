"use client";
import { useEffect, useRef } from "react";
import {
  AdditiveBlending, BoxGeometry, BufferGeometry, CanvasTexture, CircleGeometry, Color, DirectionalLight,
  DoubleSide, Float32BufferAttribute, FogExp2, Group, HemisphereLight, InstancedMesh, Material, Mesh,
  MeshBasicMaterial, MeshLambertMaterial, Object3D, PerspectiveCamera, PlaneGeometry, PointLight, Points,
  PointsMaterial, Scene, ShaderMaterial, SRGBColorSpace, Vector3, WebGLRenderer,
} from "three";

export type SceneStatus = "GO" | "CAUTION" | "STAY IN" | "IDLE";
export interface SceneParams {
  status: SceneStatus;
  windKmh: number;
  snow: number; // 0..1
  fog: boolean;
}

const TINT: Record<SceneStatus, number> = {
  GO: 0x7ce8b0,
  CAUTION: 0xffd36b,
  "STAY IN": 0xff9c9c,
  IDLE: 0x8fd3f4,
};

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

function terrainHeight(x: number, z: number): number {
  const d = Math.hypot(x, z);
  const flat = smoothstep(5, 13, d);
  let h =
    Math.sin(x * 0.18) * 1.6 + Math.cos(z * 0.21) * 1.4 +
    Math.sin((x + z) * 0.07) * 3.2 + Math.sin(x * 0.5 + z * 0.4) * 0.35;
  h *= flat * (0.3 + 0.7 * smoothstep(16, 40, d));
  h += Math.max(0, d - 24) * 0.3 * (1.2 + Math.sin(Math.atan2(z, x) * 3));
  return h;
}

const DOOR = 0.7; // radians: the direction the igloo's door faces

export default function Scene3D({ params, onFail }: { params: SceneParams; onFail: () => void }) {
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
      renderer = new WebGLRenderer({ antialias: !small, powerPreference: "low-power" });
    } catch {
      onFail();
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
    // Software-only WebGL (no real GPU) would be slow for real people, so use the light fallback instead.
    {
      const gl = renderer.getContext();
      const dbg = gl.getExtension("WEBGL_debug_renderer_info");
      const gpu = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : "";
      if (/swiftshader|llvmpipe|software/i.test(gpu) && !new URLSearchParams(window.location.search).has("force3d")) {
        abort();
        onFail();
        return;
      }
    }

    const scene = new Scene();
    scene.background = new Color(0x08111d);
    const fog = new FogExp2(0x0b1626, 0.028);
    scene.fog = fog;
    const camera = new PerspectiveCamera(48, w / h, 0.1, 220);
    camera.position.set(14, 6, 10);

    // Lights
    scene.add(new HemisphereLight(0xb4d2ee, 0x0f1c2e, 1.25));
    const moon = new DirectionalLight(0xdcebff, 1.7);
    moon.position.set(-10, 14, 6);
    scene.add(moon);

    // Terrain (low-poly, vertex-coloured)
    const terrainGeo = new PlaneGeometry(100, 100, small ? 56 : 100, small ? 56 : 100);
    terrainGeo.rotateX(-Math.PI / 2);
    const pos = terrainGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setY(i, terrainHeight(pos.getX(i), pos.getZ(i)));
    terrainGeo.computeVertexNormals();
    const nrm = terrainGeo.attributes.normal;
    const colors = new Float32Array(pos.count * 3);
    const low = new Color(0x1b2f48), high = new Color(0x86a3bf), near = new Color(0x9fb9d1), c = new Color();
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i), d = Math.hypot(pos.getX(i), pos.getZ(i));
      c.copy(low).lerp(high, clamp((y + 2) / 9, 0, 1));
      c.lerp(near, (1 - smoothstep(5, 13, d)) * 0.7);
      c.multiplyScalar(nrm.getY(i) < 0.8 ? 0.8 : 1);
      colors.set([c.r, c.g, c.b], i * 3);
    }
    terrainGeo.setAttribute("color", new Float32BufferAttribute(colors, 3));
    const terrainMat = new MeshLambertMaterial({ vertexColors: true, flatShading: true });
    scene.add(new Mesh(terrainGeo, terrainMat));

    const tex = (() => {
      const cv = document.createElement("canvas");
      cv.width = cv.height = 32;
      const g = cv.getContext("2d")!;
      const grad = g.createRadialGradient(16, 16, 0, 16, 16, 16);
      grad.addColorStop(0, "rgba(255,255,255,1)");
      grad.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = grad;
      g.fillRect(0, 0, 32, 32);
      return new CanvasTexture(cv);
    })();

    await tick();
    if (cancelled) return abort();

    // Igloo: instanced stone blocks in rings, with a doorway and a short tunnel
    const igloo = new Group();
    const R = 3.2, rings = 7;
    const slots: { x: number; y: number; z: number; ry: number; tilt: number; sw: number; sh: number }[] = [];
    for (let i = 0; i < rings; i++) {
      const phi = ((i + 0.5) / rings) * (Math.PI / 2) * 0.97;
      const r = R * Math.cos(phi), y = R * Math.sin(phi);
      const bh = ((R * Math.PI) / 2 / rings) * 1.02;
      const n = Math.max(5, Math.floor((2 * Math.PI * r) / (bh * 1.5)));
      for (let j = 0; j < n; j++) {
        const a = (2 * Math.PI * j) / n + (i % 2) * (Math.PI / n);
        let da = Math.abs(((a - DOOR + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
        da = Math.abs(Math.PI - da);
        if (i < 2 && da < 0.34) continue; // doorway
        slots.push({ x: r * Math.cos(a), y, z: r * Math.sin(a), ry: -a, tilt: phi, sw: ((2 * Math.PI * r) / n) * 0.96, sh: bh });
      }
    }
    for (let k = 0; k < 3; k++) {
      for (let m = 0; m <= 6; m++) {
        const a = (Math.PI * m) / 6;
        const side = Math.cos(a) * 0.95, up = Math.sin(a) * 0.95 + 0.05;
        const dist = R + 0.35 + k * 0.78;
        slots.push({
          x: Math.cos(DOOR) * dist - Math.sin(DOOR) * side, y: up, z: Math.sin(DOOR) * dist + Math.cos(DOOR) * side,
          ry: -DOOR, tilt: a - Math.PI / 2 > 0 ? 0 : 0, sw: 0.7, sh: 0.6,
        });
      }
    }
    const blockGeo = new BoxGeometry(0.6, 1, 1);
    const blockMat = new MeshLambertMaterial({ color: 0xeaf3fb, flatShading: true, emissive: new Color(0x000000) });
    const blocks = new InstancedMesh(blockGeo, blockMat, slots.length);
    const o = new Object3D();
    const jitter = new Color();
    slots.forEach((s, i) => {
      o.position.set(s.x, s.y, s.z);
      o.rotation.set(0, s.ry, 0);
      o.rotateZ(s.tilt);
      o.scale.set(1, s.sh, s.sw);
      o.updateMatrix();
      blocks.setMatrixAt(i, o.matrix);
      const v = 0.86 + ((i * 7919) % 13) / 13 * 0.2;
      blocks.setColorAt(i, jitter.setRGB(v, v, v));
    });
    igloo.add(blocks);
    const shadow = new Mesh(
      new CircleGeometry(R + 1.1, 40),
      new MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.38 }),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.03;
    igloo.add(shadow);
    const doorMat = new MeshBasicMaterial({ color: TINT.IDLE, transparent: true, opacity: 0.9, blending: AdditiveBlending, depthWrite: false });
    const door = new Mesh(new CircleGeometry(0.95, 24), doorMat);
    door.scale.set(0.95, 1.25, 1);
    door.position.set(Math.cos(DOOR) * (R - 0.2), 0.85, Math.sin(DOOR) * (R - 0.2));
    door.rotation.y = Math.PI / 2 - DOOR;
    igloo.add(door);
    const haloMat = new MeshBasicMaterial({ map: tex, color: TINT.IDLE, transparent: true, opacity: 0.75, blending: AdditiveBlending, depthWrite: false });
    const halo = new Mesh(new PlaneGeometry(9, 9), haloMat);
    halo.position.set(Math.cos(DOOR) * (R + 1.2), 1.0, Math.sin(DOOR) * (R + 1.2));
    halo.rotation.y = Math.PI / 2 - DOOR;
    igloo.add(halo);
    const doorLight = new PointLight(TINT.IDLE, 14, 9, 1.4);
    doorLight.position.set(Math.cos(DOOR) * (R + 1.8), 0.9, Math.sin(DOOR) * (R + 1.8));
    igloo.add(doorLight);
    scene.add(igloo);

    await tick();
    if (cancelled) return abort();

    // Aurora curtains
    const auroraMat = new ShaderMaterial({
      transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide,
      uniforms: { uTime: { value: 0 }, uA: { value: new Color(TINT.IDLE) }, uB: { value: new Color(0x6fe3c1) }, uI: { value: 0.5 } },
      vertexShader: `varying vec2 vUv; uniform float uTime;
        void main(){ vUv = uv; vec3 p = position; p.y += sin(p.x*0.15 + uTime*0.3)*2.2; p.z += sin(p.x*0.09 + uTime*0.2)*3.0;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.0); }`,
      fragmentShader: `varying vec2 vUv; uniform float uTime; uniform vec3 uA; uniform vec3 uB; uniform float uI;
        void main(){
          float curtain = smoothstep(0.0,0.22,vUv.y) * (1.0 - smoothstep(0.3,1.0,vUv.y));
          float bands = 0.55 + 0.45*sin(vUv.x*18.0 + uTime*0.6 + sin(vUv.x*5.0 + uTime*0.2)*2.0);
          vec3 col = mix(uA, uB, vUv.y);
          gl_FragColor = vec4(col, curtain*bands*uI);
        }`,
    });
    const auroraGeo = new PlaneGeometry(80, 24, 80, 1);
    const a1 = new Mesh(auroraGeo, auroraMat); a1.position.set(0, 17, -40);
    const a2 = new Mesh(auroraGeo, auroraMat); a2.position.set(-22, 15, -30); a2.rotation.y = 0.55; a2.scale.set(0.8, 0.8, 1);
    scene.add(a1, a2);

    // Stars
    const starCount = small ? 220 : 420;
    const sp = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const th = Math.random() * Math.PI * 2, ph = Math.acos(0.12 + Math.random() * 0.88);
      sp.set([90 * Math.sin(ph) * Math.cos(th), 90 * Math.cos(ph), 90 * Math.sin(ph) * Math.sin(th)], i * 3);
    }
    const starGeo = new BufferGeometry();
    starGeo.setAttribute("position", new Float32BufferAttribute(sp, 3));
    scene.add(new Points(starGeo, new PointsMaterial({ size: 0.45, color: 0xcfe3ff, fog: false, transparent: true, opacity: 0.8 })));

    // Snow
    let maxFlakes = small ? 700 : 1800;
    const flakeGeo = new BufferGeometry();
    const fp = new Float32Array(maxFlakes * 3);
    const fv = new Float32Array(maxFlakes);
    for (let i = 0; i < maxFlakes; i++) {
      fp.set([(Math.random() - 0.5) * 50, Math.random() * 22, (Math.random() - 0.5) * 50], i * 3);
      fv[i] = 0.6 + Math.random() * 1.2;
    }
    flakeGeo.setAttribute("position", new Float32BufferAttribute(fp, 3));
    const flakeMat = new PointsMaterial({ size: 0.22, map: tex, transparent: true, depthWrite: false, opacity: 0.9, color: 0xffffff });
    const flakes = new Points(flakeGeo, flakeMat);
    flakes.frustumCulled = false;
    scene.add(flakes);

    await tick();
    if (cancelled) return abort();
    await renderer.compileAsync(scene, camera);
    if (cancelled) return abort();

    // State
    const tint = new Color(TINT.IDLE), tintTarget = new Color(TINT.IDLE);
    const ptr = { x: 0, y: 0, tx: 0, ty: 0 };
    const camGoal = new Vector3();
    let t = 0, last = performance.now(), raf = 0, frames = 0, acc = 0, adapted = false;
    let drift = 0, fogDensity = 0.028, snowNow = 0.3;

    const scrollProgress = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      return max > 0 ? clamp(window.scrollY / max, 0, 1) : 0;
    };

    const update = (dt: number) => {
      const p = paramsRef.current;
      const k = 1 - Math.exp(-dt * 3);
      tintTarget.set(TINT[p.status]);
      tint.lerp(tintTarget, k);
      doorMat.color.copy(tint);
      haloMat.color.copy(tint);
      doorLight.color.copy(tint);
      blockMat.emissive.copy(tint).multiplyScalar(0.16);
      auroraMat.uniforms.uA.value.copy(tint);
      auroraMat.uniforms.uTime.value = t;
      auroraMat.uniforms.uI.value = p.status === "STAY IN" ? 0.35 : 0.55;
      haloMat.opacity = 0.65 + Math.sin(t * 1.6) * 0.1;

      snowNow += (clamp(0.2 + p.snow * 0.8, 0.2, 1) - snowNow) * k;
      flakeGeo.setDrawRange(0, Math.floor(maxFlakes * snowNow));
      const windTarget = clamp(p.windKmh / 40, 0, 1.6) * 2.4;
      drift += (windTarget - drift) * k;
      const fogTarget = 0.026 + (p.fog ? 0.03 : 0) + p.snow * 0.012;
      fogDensity += (fogTarget - fogDensity) * k;
      fog.density = fogDensity;

      const arr = flakeGeo.attributes.position.array as Float32Array;
      const n = Math.floor(maxFlakes * snowNow);
      for (let i = 0; i < n; i++) {
        const ix = i * 3;
        arr[ix + 1] -= fv[i] * dt * 1.6;
        arr[ix] -= drift * dt * (0.6 + fv[i] * 0.4);
        arr[ix + 2] += Math.sin(t * 0.7 + i) * dt * 0.15;
        if (arr[ix + 1] < 0 || arr[ix] < -25) {
          arr[ix + 1] = 18 + Math.random() * 4;
          arr[ix] = (Math.random() - 0.5) * 50 + (arr[ix] < -25 ? 25 : 0);
        }
      }
      flakeGeo.attributes.position.needsUpdate = true;

      // Camera: scroll dollies in; pointer parallax; gentle idle sway
      ptr.x += (ptr.tx - ptr.x) * k;
      ptr.y += (ptr.ty - ptr.y) * k;
      const s = scrollProgress();
      const aspect = w / h;
      const rad = (14.5 - 4 * s) * (aspect < 0.8 ? 1.75 : 1);
      const height = 5 - 1.6 * s + ptr.y * 1.1;
      const az = DOOR + 0.15 + ptr.x * 0.45 + Math.sin(t * 0.12) * 0.12 - s * 0.3;
      camera.position.lerp(camGoal.set(Math.cos(az) * rad, height, Math.sin(az) * rad), k);
      camera.lookAt(0, 1.5 + s * 0.4, 0);
      const off = 1 - s;
      if (aspect >= 1) camera.setViewOffset(w, h, -w * 0.17 * off, 0, w, h);
      else camera.setViewOffset(w, h, 0, h * 0.27 * off, w, h);
      if (scrimRef.current) scrimRef.current.style.opacity = String(0.08 + 0.52 * s);
      camera.updateProjectionMatrix();
    };

    const draw = () => renderer.render(scene, camera);
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (now - last < 30) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      acc += now - last;
      last = now;
      t += dt;
      update(dt);
      draw();
      if (!adapted && ++frames === 90) {
        adapted = true;
        if (acc / frames > 30) {
          pixelRatio = 1;
          renderer.setPixelRatio(1);
          renderer.setSize(w, h);
          maxFlakes = Math.floor(maxFlakes / 2);
        }
      }
    };

    const resize = () => {
      w = el.clientWidth || window.innerWidth;
      h = el.clientHeight || window.innerHeight;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      if (reduce) redraw.current();
    };
    const onPointer = (e: PointerEvent) => {
      ptr.tx = (e.clientX / window.innerWidth - 0.5) * 2;
      ptr.ty = -(e.clientY / window.innerHeight - 0.5) * 2;
    };
    const onVis = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden && !reduce) { last = performance.now(); raf = requestAnimationFrame(frame); }
    };
    const onScroll = () => { if (reduce) redraw.current(); };

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("visibilitychange", onVis);

    if (reduce) {
      redraw.current = () => { update(2); draw(); };
      redraw.current();
    } else {
      redraw.current = () => {};
      raf = requestAnimationFrame(frame);
    }

    teardown = () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", onVis);
      redraw.current = () => {};
      scene.traverse((obj) => {
        const m = obj as Mesh;
        m.geometry?.dispose?.();
        const mat = m.material as Material | Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
        else mat?.dispose?.();
      });
      tex.dispose();
      blocks.dispose();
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
