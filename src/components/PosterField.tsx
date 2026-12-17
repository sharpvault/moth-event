import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, ThreeEvent, useFrame, useLoader, useThree } from '@react-three/fiber';
import { ArrowUpRight, X } from 'lucide-react';
import {
  SceneErrorBoundary,
  makeWingGeometry,
  PX_SPAN,
  WING_W,
  WING_H,
  BODY_W,
  BODY_H,
} from './MothScene';

/* -------------------------------------------------------------------------- */
/*  Poster content (all copy comes from the page's own sections)               */
/* -------------------------------------------------------------------------- */

interface PosterSpec {
  tag: string;
  title: string[];
  size: number;
  foot: string[];
  body: string;
  details?: [string, string][];
  cta?: boolean;
  invert?: boolean;
  glow: [number, number];
}

const POSTERS: PosterSpec[] = [
  {
    tag: 'FIRST EDITION // DEC 2026',
    title: ['TRANSMISSION', '001'],
    size: 110,
    foot: ['HIP-HOP // ELECTRONIC', 'AFTER DARK'],
    body: 'Debut rollout. A controlled environment: unhurried, intentional, and acoustically heavy.',
    details: [
      ['Window', 'December 2026 // After Dark'],
      ['Frequency', 'Hip-Hop, heavy electronic, late-night bass & curated selectors'],
      ['Location', 'Disclosed solely to confirmed list holders prior to doors'],
      ['Attire', 'Monochrome, dark tailoring, architectural silhouettes, movement-ready'],
    ],
    glow: [0.8, 0.18],
  },
  {
    tag: '01 / ACOUSTICS',
    title: ['SUB-BASS', 'FIRST'],
    size: 130,
    foot: ['TACTILE ROOM PRESSURE', 'NOT BACKGROUND CHATTER'],
    body: 'Curated Hip-Hop and Electronic selections built for tactile room pressure rather than background chatter.',
    glow: [0.2, 0.78],
  },
  {
    tag: '02 / SPATIAL',
    title: ['360°', 'PROXIMITY'],
    size: 130,
    foot: ['NO ELEVATED EGO STAGES', 'SOUND SITS AT THE CENTER'],
    body: 'No elevated ego stages or roped-off bottle sections. The sound sits at the center of the room.',
    invert: true,
    glow: [0.5, 0.4],
  },
  {
    tag: '03 / PRESENCE',
    title: ['NO PHONE', 'SCREENS'],
    size: 130,
    foot: ['WHAT HAPPENS INSIDE', 'STAYS INSIDE'],
    body: 'What happens inside stays inside. No flash photography, no endless vertical recording—just the room.',
    glow: [0.5, 0.12],
  },
  {
    tag: 'RULE // 01',
    title: ["DON'T KILL", 'THE GLOW'],
    size: 124,
    foot: ['SCREENS STAY DOWN'],
    body: 'Bright screens ruin low-light rooms and pull people out of the moment. Keep your lens away from the floor and the booth.',
    glow: [0.5, 0.55],
  },
  {
    tag: 'RULE // 02',
    title: ['CAPACITY', 'IS FINAL'],
    size: 130,
    foot: ['ONCE THE ROOM IS FULL,', 'ENTRY CLOSES'],
    body: 'Once the room reaches its intended density, entry closes. Being on a list is a request—confirmation is final.',
    invert: true,
    glow: [0.15, 0.2],
  },
  {
    tag: '04 / ACCESS',
    title: ['ENTER THE', 'FREQUENCY'],
    size: 124,
    foot: ['LOCATION DISCLOSED SOLELY', 'TO CONFIRMED LIST HOLDERS'],
    body: 'Leave your email for TRANSMISSION // 001 dispatches, private RSVP windows, and location coordinates. No spam. Only signal.',
    cta: true,
    glow: [0.5, 0.5],
  },
];

const N = POSTERS.length;
const POSTER_W = 2;
const POSTER_H = 2.83;

/* -------------------------------------------------------------------------- */
/*  Poster artwork, drawn to canvas so the page needs no image files           */
/* -------------------------------------------------------------------------- */

type Ctx = CanvasRenderingContext2D & { letterSpacing?: string };

function drawPoster(spec: PosterSpec, index: number, logo: HTMLImageElement | null): HTMLCanvasElement {
  const W = 768;
  const H = 1086;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const x = c.getContext('2d') as Ctx;
  const inv = !!spec.invert;
  const bg = inv ? '#EDEAE2' : '#0C0C0C';
  const fg = inv ? '#0A0A0A' : '#F2F0EB';
  const mute = inv ? '#5E5A50' : '#8E8B84';
  const amber = inv ? '#A8660A' : '#E59A24';
  const ls = (v: string) => {
    x.letterSpacing = v;
  };

  x.fillStyle = bg;
  x.fillRect(0, 0, W, H);

  // tungsten glow
  const gx = spec.glow[0] * W;
  const gy = spec.glow[1] * H;
  const g = x.createRadialGradient(gx, gy, 0, gx, gy, W * 0.9);
  g.addColorStop(0, inv ? 'rgba(229,154,36,0.6)' : 'rgba(229,154,36,0.4)');
  g.addColorStop(1, 'rgba(229,154,36,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, W, H);

  // grain
  let seed = index * 9301 + 49297;
  const rnd = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
  x.fillStyle = inv ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.05)';
  for (let i = 0; i < 7000; i++) x.fillRect(rnd() * W, rnd() * H, 1.5, 1.5);

  // frame
  x.strokeStyle = inv ? 'rgba(10,10,10,0.28)' : 'rgba(242,240,235,0.22)';
  x.lineWidth = 2;
  x.strokeRect(34, 34, W - 68, H - 68);

  // header row
  x.textBaseline = 'alphabetic';
  x.fillStyle = fg;
  x.font = '400 22px "Space Mono", monospace';
  ls('5px');
  x.textAlign = 'left';
  x.fillText('MT // C', 72, 96);
  x.textAlign = 'right';
  x.fillText(`NO. 0${index + 1} / 0${N}`, W - 72, 96);
  x.textAlign = 'left';

  // title, shrunk until the longest line fits
  let size = spec.size;
  const fit = () => {
    x.font = `500 ${size}px "Space Grotesk", sans-serif`;
    ls(`${-size * 0.04}px`);
  };
  fit();
  while (size > 40 && Math.max(...spec.title.map((t) => x.measureText(t).width)) > W - 144) {
    size -= 4;
    fit();
  }
  const top = H * 0.44;
  x.fillStyle = amber;
  x.font = '400 24px "Space Mono", monospace';
  ls('4px');
  x.fillText(spec.tag, 72, top - 28);
  x.fillStyle = fg;
  fit();
  spec.title.forEach((line, k) => x.fillText(line, 66, top + size * 0.82 + k * size * 0.92));

  // footer lines + date
  x.fillStyle = mute;
  x.font = '400 20px "Space Mono", monospace';
  ls('1px');
  spec.foot.forEach((line, k) => {
    x.fillText(line, 72, H - 72 - 52 - (spec.foot.length - 1 - k) * 32);
  });
  x.fillStyle = fg;
  ls('5px');
  x.fillText('DEC 2026', 72, H - 72);

  // logo, recoloured to suit the poster
  if (logo) {
    const lw = 230;
    const lh = (lw * 483) / 701;
    const t = document.createElement('canvas');
    t.width = lw;
    t.height = Math.round(lh);
    const tx = t.getContext('2d')!;
    tx.drawImage(logo, 0, 0, lw, lh);
    tx.globalCompositeOperation = 'source-in';
    tx.fillStyle = fg;
    tx.fillRect(0, 0, lw, lh);
    x.drawImage(t, W - 72 - lw, H - 72 - lh);
  }
  return c;
}

function usePosterTextures() {
  const [textures, setTextures] = useState<THREE.CanvasTexture[] | null>(null);
  useEffect(() => {
    let dead = false;
    let made: THREE.CanvasTexture[] = [];
    const logo = new Image(701, 483);
    const logoReady = new Promise<HTMLImageElement | null>((res) => {
      logo.onload = () => res(logo);
      logo.onerror = () => res(null);
    });
    logo.src = `${import.meta.env.BASE_URL}logo.svg`;
    const fontsReady = Promise.race([
      Promise.all([
        document.fonts.load('500 80px "Space Grotesk"'),
        document.fonts.load('400 22px "Space Mono"'),
      ]),
      new Promise((r) => setTimeout(r, 2500)),
    ]).catch(() => null);
    Promise.all([logoReady, fontsReady]).then(([lg]) => {
      if (dead) return;
      made = POSTERS.map((spec, i) => {
        const tex = new THREE.CanvasTexture(drawPoster(spec, i, lg));
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 8;
        return tex;
      });
      setTextures(made);
    });
    return () => {
      dead = true;
      made.forEach((t) => t.dispose());
    };
  }, []);
  return textures;
}

/* -------------------------------------------------------------------------- */
/*  Shared scene state                                                         */
/* -------------------------------------------------------------------------- */

interface World {
  progress: number;
  ptr: THREE.Vector2;
  lantern: THREE.Vector3;
  hover: boolean;
  sel: { pos: THREE.Vector3; quat: THREE.Quaternion; scale: number };
}
interface Drag {
  yaw: number;
  pitch: number;
  active: boolean;
  moved: number;
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));

function layoutFor(i: number, compact: boolean) {
  const side = i % 2 === 0 ? -1 : 1;
  const last = i === N - 1;
  const ys = [0.15, -0.25, 0.3, -0.1, 0.25, -0.2, 0];
  return {
    x: last ? 0 : side * (compact ? 1.45 : 2.15),
    y: ys[i],
    z: -2 - i * 5.4,
    rotY: last ? 0 : -side * 0.38,
    rotZ: last ? 0 : side * 0.03 * ((i % 3) + 1),
    scale: compact ? 0.85 : 1,
  };
}

/* -------------------------------------------------------------------------- */
/*  Camera rig: scroll flight, drag-to-look, lantern, selection target         */
/* -------------------------------------------------------------------------- */

function Rig({
  sectionRef,
  world,
  drag,
  selected,
  onIndex,
  compact,
  reduced,
}: {
  sectionRef: React.RefObject<HTMLElement>;
  world: World;
  drag: React.MutableRefObject<Drag>;
  selected: number | null;
  onIndex: (i: number) => void;
  compact: boolean;
  reduced: boolean;
}) {
  const { camera, gl } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const lastIdx = useRef(-1);
  const tmp = useMemo(() => new THREE.Vector3(), []);
  const euler = useMemo(() => new THREE.Euler(0, 0, 0, 'YXZ'), []);
  const selectedRef = useRef(selected);
  selectedRef.current = selected;

  useEffect(() => {
    const el = gl.domElement;
    let lx = 0;
    let ly = 0;
    let sx = 0;
    let sy = 0;
    const down = (e: PointerEvent) => {
      drag.current.active = true;
      drag.current.moved = 0;
      lx = sx = e.clientX;
      ly = sy = e.clientY;
      el.style.cursor = 'grabbing';
    };
    const move = (e: PointerEvent) => {
      if (!drag.current.active) return;
      const d = drag.current;
      d.moved = Math.max(d.moved, Math.hypot(e.clientX - sx, e.clientY - sy));
      if (selectedRef.current === null) {
        d.yaw = clamp(d.yaw + (e.clientX - lx) * 0.003, -0.9, 0.9);
        d.pitch = clamp(d.pitch + (e.clientY - ly) * 0.002, -0.35, 0.35);
      }
      lx = e.clientX;
      ly = e.clientY;
    };
    const up = () => {
      drag.current.active = false;
    };
    el.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      el.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
  }, [gl, drag]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const d = drag.current;

    // scroll -> progress
    const el = sectionRef.current;
    if (el) {
      const r = el.getBoundingClientRect();
      const total = Math.max(1, r.height - window.innerHeight);
      world.progress = damp(world.progress, clamp(-r.top / total, 0, 1), reduced ? 14 : 5, dt);
    }
    world.ptr.x = damp(world.ptr.x, state.pointer.x, 6, dt);
    world.ptr.y = damp(world.ptr.y, state.pointer.y, 6, dt);

    // spring the look-around back when released
    if (!d.active || selectedRef.current !== null) {
      d.yaw = damp(d.yaw, 0, 2.5, dt);
      d.pitch = damp(d.pitch, 0, 2.5, dt);
    }
    if (!d.active) gl.domElement.style.cursor = world.hover ? 'pointer' : 'grab';

    // flight path
    const z0 = 7;
    const z1 = layoutFor(N - 1, compact).z + 5.2;
    const p = world.progress;
    cam.position.set(
      (reduced ? 0 : Math.sin(p * Math.PI * 3) * 0.35) + world.ptr.x * 0.4,
      (reduced ? 0 : Math.cos(p * Math.PI * 2.2) * 0.15) + world.ptr.y * 0.22,
      z0 + (z1 - z0) * p,
    );
    euler.set(d.pitch + world.ptr.y * 0.04, -d.yaw - world.ptr.x * 0.05, 0);
    cam.quaternion.setFromEuler(euler);
    cam.updateMatrixWorld();

    // lantern follows the pointer, a little ahead of the camera
    const dist = 3.4;
    const vh = 2 * dist * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    const vw = vh * cam.aspect;
    tmp.set(world.ptr.x * vw * 0.42, world.ptr.y * vh * 0.35 - 0.1, -dist);
    cam.localToWorld(tmp);
    world.lantern.lerp(tmp, 1 - Math.exp(-dt * 5));

    // where a selected poster should sit (camera space)
    const sd = 4;
    const svh = 2 * sd * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    const svw = svh * cam.aspect;
    const desktop = cam.aspect > 1.15;
    const maxH = desktop ? svh * 0.8 : svh * 0.4;
    const maxW = desktop ? svw * 0.4 : svw * 0.8;
    world.sel.scale = Math.min(maxH / POSTER_H, maxW / POSTER_W);
    tmp.set(desktop ? -svw * 0.17 : 0, desktop ? 0 : svh * 0.17, -sd);
    cam.localToWorld(tmp);
    world.sel.pos.copy(tmp);
    world.sel.quat.copy(cam.quaternion);

    // which poster is nearest the middle of the view
    let best = 0;
    let bestD = Infinity;
    for (let i = 0; i < N; i++) {
      const dz = Math.abs(layoutFor(i, compact).z - (cam.position.z - 4.5));
      if (dz < bestD) {
        bestD = dz;
        best = i;
      }
    }
    if (best !== lastIdx.current) {
      lastIdx.current = best;
      onIndex(best);
    }
  });

  return null;
}

/* -------------------------------------------------------------------------- */
/*  Poster                                                                     */
/* -------------------------------------------------------------------------- */

function Poster({
  index,
  texture,
  compact,
  reduced,
  selected,
  onSelect,
  world,
  drag,
}: {
  index: number;
  texture: THREE.Texture;
  compact: boolean;
  reduced: boolean;
  selected: number | null;
  onSelect: (i: number | null) => void;
  world: World;
  drag: React.MutableRefObject<Drag>;
}) {
  const group = useRef<THREE.Group>(null);
  const mat = useRef<THREE.MeshStandardMaterial>(null);
  const hov = useRef(false);
  const L = layoutFor(index, compact);
  const targetPos = useMemo(() => new THREE.Vector3(), []);
  const targetQuat = useMemo(() => new THREE.Quaternion(), []);
  const euler = useMemo(() => new THREE.Euler(), []);
  const startPos = useMemo(() => new THREE.Vector3(L.x, L.y, L.z), [L.x, L.y, L.z]);

  useFrame((state, delta) => {
    const g = group.current;
    const m = mat.current;
    if (!g || !m) return;
    const dt = Math.min(delta, 0.05);
    const t = state.clock.getElapsedTime();
    const isSel = selected === index;
    const other = selected !== null && !isSel;
    const k = 1 - Math.exp(-dt * (isSel ? 6 : 8));

    let scale: number;
    if (isSel) {
      targetPos.copy(world.sel.pos);
      targetQuat.copy(world.sel.quat);
      scale = world.sel.scale;
    } else {
      const bob = reduced ? 0 : Math.sin(t * 0.6 + index * 1.7) * 0.08;
      targetPos.set(L.x, L.y + bob, L.z);
      const h = hov.current && selected === null;
      euler.set(
        (h ? -world.ptr.y * 0.25 : 0) + (reduced ? 0 : Math.sin(t * 0.5 + index) * 0.03),
        L.rotY + (h ? world.ptr.x * 0.3 : 0),
        L.rotZ,
      );
      targetQuat.setFromEuler(euler);
      scale = L.scale * (h ? 1.06 : 1);
    }
    g.position.lerp(targetPos, k);
    g.quaternion.slerp(targetQuat, k);
    g.scale.setScalar(THREE.MathUtils.lerp(g.scale.x, scale, k));

    const emissive = isSel ? 0.85 : hov.current && selected === null ? 0.6 : other ? 0.03 : 0.22;
    m.emissiveIntensity = THREE.MathUtils.lerp(m.emissiveIntensity, emissive, k);
    const dim = other ? 0.4 : 1;
    m.color.setScalar(THREE.MathUtils.lerp(m.color.r, dim, k));
  });

  return (
    <group
      ref={group}
      position={startPos}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        hov.current = true;
        world.hover = true;
      }}
      onPointerOut={() => {
        hov.current = false;
        world.hover = false;
      }}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        if (drag.current.moved > 6) return;
        e.stopPropagation();
        onSelect(selected === index ? null : index);
      }}
    >
      <mesh>
        <planeGeometry args={[POSTER_W, POSTER_H]} />
        <meshStandardMaterial
          ref={mat}
          map={texture}
          emissiveMap={texture}
          emissive="#ffffff"
          emissiveIntensity={0.22}
          roughness={0.92}
          metalness={0}
        />
      </mesh>
      <mesh rotation={[0, Math.PI, 0]} position={[0, 0, -0.004]}>
        <planeGeometry args={[POSTER_W, POSTER_H]} />
        <meshStandardMaterial color="#111111" roughness={1} />
      </mesh>
    </group>
  );
}

/* -------------------------------------------------------------------------- */
/*  Lantern + small moths                                                      */
/* -------------------------------------------------------------------------- */

function glowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d')!;
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,200,110,0.95)');
  g.addColorStop(0.25, 'rgba(229,154,36,0.35)');
  g.addColorStop(1, 'rgba(229,154,36,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

function Lantern({ world }: { world: World }) {
  const group = useRef<THREE.Group>(null);
  const light = useRef<THREE.PointLight>(null);
  const glow = useMemo(() => glowTexture(), []);
  useEffect(() => () => glow.dispose(), [glow]);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    group.current?.position.copy(world.lantern);
    if (light.current) {
      light.current.intensity = 34 * (1 + Math.sin(t * 7.3) * 0.04 + Math.sin(t * 19.1) * 0.02);
    }
  });

  return (
    <group ref={group}>
      <mesh>
        <sphereGeometry args={[0.07, 16, 16]} />
        <meshBasicMaterial color="#F5B041" toneMapped={false} fog={false} />
      </mesh>
      <sprite scale={[1.5, 1.5, 1]}>
        <spriteMaterial map={glow} transparent depthWrite={false} blending={THREE.AdditiveBlending} fog={false} />
      </sprite>
      <pointLight ref={light} color="#E59A24" intensity={34} distance={13} decay={2} />
    </group>
  );
}

const rnd = (i: number, k: number) => {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

interface MothParts {
  left: THREE.BufferGeometry;
  right: THREE.BufferGeometry;
  body: THREE.BufferGeometry;
  mats: THREE.MeshBasicMaterial[];
}

function SmallMoth({ seed, parts, world, reduced }: { seed: number; parts: MothParts; world: World; reduced: boolean }) {
  const root = useRef<THREE.Group>(null);
  const lw = useRef<THREE.Group>(null);
  const rw = useRef<THREE.Group>(null);
  const st = useRef({ pos: new THREE.Vector3(), heading: 0, ready: false });
  const target = useMemo(() => new THREE.Vector3(), []);
  const prev = useMemo(() => new THREE.Vector3(), []);

  const span = 0.13 + rnd(seed, 1) * 0.17;
  const rad = 0.4 + rnd(seed, 2) * 1.5;
  const speed = (0.45 + rnd(seed, 3) * 0.8) * (rnd(seed, 4) > 0.5 ? 1 : -1);
  const phase = rnd(seed, 5) * Math.PI * 2;
  const flapHz = 15 + rnd(seed, 6) * 9;
  const follow = 1.4 + rnd(seed, 7) * 1.6;
  const s = 1 / PX_SPAN;

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.getElapsedTime();
    const o = st.current;
    const L = world.lantern;
    const a = t * speed + phase;
    const r = rad * (1 + 0.25 * Math.sin(t * 0.7 + phase * 2));
    target.set(L.x + Math.cos(a) * r, L.y + Math.sin(a * 1.3) * r * 0.7, L.z + Math.sin(a) * r * 0.8);
    if (!o.ready) {
      o.pos.copy(target);
      o.ready = true;
    }
    prev.copy(o.pos);
    o.pos.lerp(target, 1 - Math.exp(-dt * follow));
    const vx = o.pos.x - prev.x;
    const vy = o.pos.y - prev.y;
    if (vx * vx + vy * vy > 1e-8) {
      const want = Math.atan2(vy, vx) - Math.PI / 2;
      const diff = ((want - o.heading + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
      o.heading += diff * Math.min(1, dt * 6);
    }
    if (root.current) {
      root.current.position.copy(o.pos);
      root.current.rotation.set(-0.25, 0, o.heading);
    }
    const flap = reduced ? 0.4 : 0.25 + Math.sin(t * flapHz + phase) * 0.85;
    if (lw.current) lw.current.rotation.y = flap;
    if (rw.current) rw.current.rotation.y = -flap;
  });

  return (
    <group ref={root} scale={span}>
      <group ref={lw}>
        <mesh geometry={parts.left} material={parts.mats[0]} position={[-169 * s, 20 * s, 0]} renderOrder={1} />
      </group>
      <group ref={rw}>
        <mesh geometry={parts.right} material={parts.mats[1]} position={[168.5 * s, 20 * s, 0]} renderOrder={1} />
      </group>
      <mesh geometry={parts.body} material={parts.mats[2]} position={[0.5 * s, -37.5 * s, 0.01]} renderOrder={2} />
    </group>
  );
}

function Moths({ count, world, reduced }: { count: number; world: World; reduced: boolean }) {
  const base = import.meta.env.BASE_URL;
  const [lt, rt, bt] = useLoader(THREE.TextureLoader, [
    `${base}moth/wing-left.png`,
    `${base}moth/wing-right.png`,
    `${base}moth/body.png`,
  ]);
  const parts = useMemo<MothParts>(() => {
    const s = 1 / PX_SPAN;
    [lt, rt, bt].forEach((t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
    });
    const mk = (map: THREE.Texture) =>
      new THREE.MeshBasicMaterial({
        map,
        color: '#F6E4C8',
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false,
      });
    return {
      left: makeWingGeometry(WING_W * s, WING_H * s, -169 * s, 1, 0.045),
      right: makeWingGeometry(WING_W * s, WING_H * s, 168.5 * s, 1, 0.045),
      body: new THREE.PlaneGeometry(BODY_W * s, BODY_H * s),
      mats: [mk(lt), mk(rt), mk(bt)],
    };
  }, [lt, rt, bt]);
  useEffect(
    () => () => {
      parts.left.dispose();
      parts.right.dispose();
      parts.body.dispose();
      parts.mats.forEach((m) => m.dispose());
    },
    [parts],
  );

  return (
    <>
      {Array.from({ length: count }, (_, i) => (
        <SmallMoth key={i} seed={i + 1} parts={parts} world={world} reduced={reduced} />
      ))}
    </>
  );
}

function Dust() {
  const positions = useMemo(() => {
    const n = 220;
    const a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      a[i * 3] = (rnd(i, 11) - 0.5) * 12;
      a[i * 3 + 1] = (rnd(i, 12) - 0.5) * 6;
      a[i * 3 + 2] = 8 - rnd(i, 13) * 46;
    }
    return a;
  }, []);
  return (
    <points>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={positions.length / 3} array={positions} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial size={0.025} color="#E59A24" transparent opacity={0.5} sizeAttenuation />
    </points>
  );
}

/* -------------------------------------------------------------------------- */
/*  Scene                                                                      */
/* -------------------------------------------------------------------------- */

function Scene({
  sectionRef,
  textures,
  selected,
  onSelect,
  onIndex,
  reduced,
}: {
  sectionRef: React.RefObject<HTMLElement>;
  textures: THREE.Texture[];
  selected: number | null;
  onSelect: (i: number | null) => void;
  onIndex: (i: number) => void;
  reduced: boolean;
}) {
  const size = useThree((s) => s.size);
  const compact = size.width / size.height < 0.9;
  const world = useMemo<World>(
    () => ({
      progress: 0,
      ptr: new THREE.Vector2(),
      lantern: new THREE.Vector3(0, 0, 3.6),
      hover: false,
      sel: { pos: new THREE.Vector3(), quat: new THREE.Quaternion(), scale: 1 },
    }),
    [],
  );
  const drag = useRef<Drag>({ yaw: 0, pitch: 0, active: false, moved: 0 });
  const mothCount = reduced ? 8 : compact ? 10 : 18;

  return (
    <>
      <color attach="background" args={['#050505']} />
      <fog attach="fog" args={['#050505', 5, 22]} />
      <ambientLight intensity={0.3} color="#F2F0EB" />
      <directionalLight position={[2, 3, 4]} intensity={0.35} color="#F2F0EB" />

      <Rig
        sectionRef={sectionRef}
        world={world}
        drag={drag}
        selected={selected}
        onIndex={onIndex}
        compact={compact}
        reduced={reduced}
      />
      <Lantern world={world} />
      <Dust />

      {textures.map((tex, i) => (
        <Poster
          key={i}
          index={i}
          texture={tex}
          compact={compact}
          reduced={reduced}
          selected={selected}
          onSelect={onSelect}
          world={world}
          drag={drag}
        />
      ))}

      <Suspense fallback={null}>
        <Moths count={mothCount} world={world} reduced={reduced} />
      </Suspense>

      {/* a click on empty space closes an open poster (unless it was a drag) */}
      <mesh
        position={[0, 0, -60]}
        visible={false}
        onClick={() => {
          if (drag.current.moved <= 6) onSelect(null);
        }}
      >
        <planeGeometry args={[400, 400]} />
      </mesh>
    </>
  );
}

/* -------------------------------------------------------------------------- */
/*  Section                                                                    */
/* -------------------------------------------------------------------------- */

export const PosterField: React.FC = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const textures = usePosterTextures();
  const [selected, setSelected] = useState<number | null>(null);
  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(true);
  const reduced = useMemo(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    [],
  );

  // pause rendering while the section is off screen
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: '200px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelected(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (selected !== null) closeRef.current?.focus();
  }, [selected]);

  const sel = selected !== null ? POSTERS[selected] : null;

  return (
    <section
      id="field"
      ref={sectionRef}
      className="relative border-t border-[#F2F0EB]/15"
      style={{ height: '420vh' }}
      aria-label="Poster field"
    >
      <div className="sticky top-0 h-screen w-full overflow-hidden bg-[#050505]">
        <div className="absolute inset-0" style={{ touchAction: 'pan-y' }}>
          <SceneErrorBoundary>
            {textures && (
              <Canvas
                dpr={[1, 2]}
                frameloop={visible ? 'always' : 'never'}
                camera={{ position: [0, 0, 7], fov: 50, near: 0.1, far: 60 }}
                gl={{ antialias: true, powerPreference: 'high-performance' }}
              >
                <Scene
                  sectionRef={sectionRef}
                  textures={textures}
                  selected={selected}
                  onSelect={setSelected}
                  onIndex={setIndex}
                  reduced={reduced}
                />
              </Canvas>
            )}
          </SceneErrorBoundary>
        </div>

        {/* labels */}
        <div className="pointer-events-none absolute inset-x-0 top-0 pt-20 px-5 sm:px-8 flex items-start justify-between font-mono-tech text-[11px] uppercase tracking-[0.2em] text-[#8E8B84]">
          <span>FIELD // POSTER ARCHIVE</span>
          <span className="text-[#F2F0EB]">
            0{index + 1} / 0{N}
          </span>
        </div>

        {/* hint + index */}
        <div className="absolute inset-x-0 bottom-0 px-5 sm:px-8 pb-5 flex flex-col items-center gap-3">
          <div className={`pointer-events-none font-mono-tech text-[10px] sm:text-[11px] uppercase tracking-[0.2em] text-[#8E8B84] text-center transition-opacity ${sel ? 'opacity-0' : 'opacity-100'}`}>
            SCROLL TO FLY // DRAG TO LOOK // CLICK A POSTER
          </div>
          <div className="flex items-center gap-2">
            {POSTERS.map((p, i) => (
              <button
                key={p.tag}
                type="button"
                onClick={() => setSelected(selected === i ? null : i)}
                aria-label={`Open poster ${i + 1}: ${p.title.join(' ')}`}
                aria-pressed={selected === i}
                className={`h-8 w-8 border font-mono-tech text-[10px] tracking-[0.1em] transition-colors ${
                  selected === i
                    ? 'border-[#E59A24] text-[#E59A24]'
                    : index === i
                      ? 'border-[#F2F0EB]/60 text-[#F2F0EB]'
                      : 'border-[#F2F0EB]/20 text-[#8E8B84] hover:border-[#F2F0EB]/60 hover:text-[#F2F0EB]'
                }`}
              >
                0{i + 1}
              </button>
            ))}
          </div>
        </div>

        {/* detail panel */}
        {sel && (
          <div className="pointer-events-none absolute inset-x-0 bottom-16 sm:bottom-0 sm:left-auto sm:right-0 sm:inset-y-0 sm:w-[min(440px,42vw)] flex sm:items-center p-4 sm:p-8 z-20">
            <div
              role="dialog"
              aria-labelledby="poster-title"
              className="panel-in pointer-events-auto w-full max-h-[42vh] sm:max-h-[78vh] overflow-y-auto border border-[#F2F0EB]/20 bg-[#050505]/90 backdrop-blur-md p-5 sm:p-7"
            >
              <div className="flex items-start justify-between gap-4">
                <span className="font-mono-tech text-xs uppercase tracking-[0.22em] text-[#E59A24]">{sel.tag}</span>
                <button
                  ref={closeRef}
                  type="button"
                  onClick={() => setSelected(null)}
                  aria-label="Close poster"
                  className="border border-[#F2F0EB]/20 p-1.5 text-[#8E8B84] hover:text-[#F2F0EB] hover:border-[#F2F0EB]/60 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <h3
                id="poster-title"
                className="mt-3 text-2xl sm:text-3xl font-medium uppercase tracking-[-0.03em] leading-[1]"
              >
                {sel.title.join(' ')}
              </h3>
              <p className="mt-3 text-sm text-[#F2F0EB]/80 leading-relaxed">{sel.body}</p>
              {sel.details && (
                <dl className="mt-5 space-y-3 border-t border-[#F2F0EB]/15 pt-4">
                  {sel.details.map(([k, v]) => (
                    <div key={k}>
                      <dt className="font-mono-tech text-[10px] uppercase tracking-[0.2em] text-[#8E8B84]">{k}</dt>
                      <dd className="mt-1 text-sm text-[#F2F0EB]/90">{v}</dd>
                    </div>
                  ))}
                </dl>
              )}
              {sel.cta && (
                <a
                  href="#access"
                  onClick={() => setSelected(null)}
                  className="mt-6 inline-flex items-center gap-2 bg-[#F2F0EB] text-[#050505] font-mono-tech text-xs font-bold uppercase tracking-[0.2em] px-6 py-3.5 hover:bg-[#E59A24] transition-colors"
                >
                  <span>Join Dispatch</span>
                  <ArrowUpRight className="w-4 h-4" />
                </a>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
