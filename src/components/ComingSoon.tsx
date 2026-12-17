import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber';
import { ArrowUpRight } from 'lucide-react';
import { SceneErrorBoundary } from './MothScene';

const INSTAGRAM_URL = 'https://www.instagram.com/moth.liive/';
const SPRITE_ASPECT = 675 / 358;

const rnd = (i: number, k: number) => {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/* -------------------------------------------------------------------------- */
/*  Shared state                                                               */
/* -------------------------------------------------------------------------- */

interface World {
  light: THREE.Vector2; // px from the canvas centre, y up
  press: number; // 0..1, smoothed
}

/* -------------------------------------------------------------------------- */
/*  A flock of agents that are drawn toward the light                          */
/* -------------------------------------------------------------------------- */

class Swarm {
  n: number;
  x: Float32Array;
  y: Float32Array;
  vx: Float32Array;
  vy: Float32Array;
  ph: Float32Array;
  rad: Float32Array;
  dir: Float32Array;
  spd: Float32Array;

  constructor(n: number, salt: number, w: number, h: number, radMax: number, spin: number) {
    this.n = n;
    this.x = new Float32Array(n);
    this.y = new Float32Array(n);
    this.vx = new Float32Array(n);
    this.vy = new Float32Array(n);
    this.ph = new Float32Array(n);
    this.rad = new Float32Array(n);
    this.dir = new Float32Array(n);
    this.spd = new Float32Array(n);
    const edge = Math.hypot(w, h) * 0.5;
    for (let i = 0; i < n; i++) {
      // everything starts outside the screen and flies in
      const a = rnd(i + salt, 1) * Math.PI * 2;
      const r = edge * (1.05 + rnd(i + salt, 2) * 0.6);
      this.x[i] = Math.cos(a) * r;
      this.y[i] = Math.sin(a) * r;
      this.ph[i] = rnd(i + salt, 3) * Math.PI * 2;
      this.rad[i] = 14 + Math.pow(rnd(i + salt, 4), 0.8) * radMax;
      this.dir[i] = rnd(i + salt, 5) > 0.5 ? 1 : -1;
      this.spd[i] = spin * (0.5 + rnd(i + salt, 6));
    }
  }

  step(dt: number, t: number, lx: number, ly: number, tight: number) {
    const damp = Math.exp(-dt * 1.8);
    for (let i = 0; i < this.n; i++) {
      const dx = lx - this.x[i];
      const dy = ly - this.y[i];
      const d = Math.hypot(dx, dy) + 0.001;
      const nx = dx / d;
      const ny = dy / d;
      const want = this.rad[i] * tight;
      const pull = clamp(d - want, -want, 300) * 6;
      const swirl = this.spd[i] * this.dir[i] * (0.65 + 0.35 * Math.sin(t * 0.8 + this.ph[i]));
      const ax = nx * pull - ny * swirl + Math.sin(t * 2.1 + this.ph[i] * 3) * 70;
      const ay = ny * pull + nx * swirl + Math.cos(t * 1.7 + this.ph[i] * 2) * 70;
      this.vx[i] = (this.vx[i] + ax * dt) * damp;
      this.vy[i] = (this.vy[i] + ay * dt) * damp;
      this.x[i] += this.vx[i] * dt;
      this.y[i] += this.vy[i] * dt;
    }
  }
}

/* -------------------------------------------------------------------------- */
/*  Pieces of the scene                                                        */
/* -------------------------------------------------------------------------- */

function makeTextTexture(compact: boolean) {
  const W = compact ? 1600 : 2400;
  const H = compact ? 1000 : 600;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const x = c.getContext('2d') as CanvasRenderingContext2D & { letterSpacing?: string };
  const lines = compact ? ['COMING', 'SOON'] : ['COMING SOON'];
  let size = compact ? 440 : 470;
  const font = () => {
    x.font = `500 ${size}px "Space Grotesk", sans-serif`;
    x.letterSpacing = `${-size * 0.04}px`;
  };
  font();
  while (size > 60 && Math.max(...lines.map((l) => x.measureText(l).width)) > W * 0.94) {
    size -= 10;
    font();
  }
  x.fillStyle = '#ffffff';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  const lh = size * 0.94;
  lines.forEach((l, k) => x.fillText(l, W / 2, H / 2 + (k - (lines.length - 1) / 2) * lh + size * 0.04));
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return { tex, W, H };
}

function TextPlane({ world, compact, width }: { world: World; compact: boolean; width: number }) {
  const made = useMemo(() => makeTextTexture(compact), [compact]);
  useEffect(() => () => made.tex.dispose(), [made]);
  const mat = useRef<THREE.ShaderMaterial>(null);
  const uniforms = useMemo(
    () => ({ map: { value: made.tex }, light: { value: new THREE.Vector2() }, sigma: { value: 260 } }),
    [made],
  );
  useFrame(() => {
    uniforms.light.value.copy(world.light);
    uniforms.sigma.value = 240 + world.press * 120;
  });
  const height = (width * made.H) / made.W;
  return (
    <mesh renderOrder={0}>
      <planeGeometry args={[width, height]} />
      <shaderMaterial
        ref={mat}
        uniforms={uniforms}
        transparent
        depthTest={false}
        depthWrite={false}
        vertexShader={`varying vec2 vUv; varying vec2 vWorld;
          void main(){ vUv=uv; vWorld=(modelMatrix*vec4(position,1.0)).xy; gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.0); }`}
        fragmentShader={`uniform sampler2D map; uniform vec2 light; uniform float sigma; varying vec2 vUv; varying vec2 vWorld;
          void main(){
            float a = texture2D(map, vUv).a;
            float d = distance(vWorld, light);
            float lit = exp(-(d*d)/(2.0*sigma*sigma));
            vec3 col = mix(vec3(0.95,0.94,0.92), vec3(1.0,0.74,0.30), smoothstep(0.15,1.0,lit)*0.55);
            float k = 0.1 + 1.0*lit;
            gl_FragColor = vec4(col*k, a*min(1.0,k));
          }`}
      />
    </mesh>
  );
}

function glowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d')!;
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,214,140,1)');
  g.addColorStop(0.2, 'rgba(240,160,40,0.45)');
  g.addColorStop(1, 'rgba(229,154,36,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

function Lantern({ world, glow }: { world: World; glow: THREE.Texture }) {
  const big = useRef<THREE.Sprite>(null);
  const core = useRef<THREE.Sprite>(null);
  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    const fl = 1 + Math.sin(t * 7.3) * 0.04 + Math.sin(t * 19.1) * 0.02;
    if (big.current) {
      big.current.position.set(world.light.x, world.light.y, 0);
      big.current.scale.setScalar((560 + world.press * 260) * fl);
    }
    if (core.current) {
      core.current.position.set(world.light.x, world.light.y, 0);
      core.current.scale.setScalar(70 * fl);
    }
  });
  return (
    <>
      <sprite ref={big} renderOrder={1}>
        <spriteMaterial map={glow} transparent opacity={0.55} depthTest={false} depthWrite={false} blending={THREE.AdditiveBlending} />
      </sprite>
      <sprite ref={core} renderOrder={5}>
        <spriteMaterial map={glow} transparent depthTest={false} depthWrite={false} blending={THREE.AdditiveBlending} />
      </sprite>
    </>
  );
}

function Fireflies({ count, world, size, glow }: { count: number; world: World; size: { width: number; height: number }; glow: THREE.Texture }) {
  const sim = useMemo(() => new Swarm(count, 9000, size.width, size.height, 520, 150), [count, size.width, size.height]);
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    return g;
  }, [count]);
  useEffect(() => () => geo.dispose(), [geo]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.getElapsedTime();
    sim.step(dt, t, world.light.x, world.light.y, 1 - world.press * 0.5);
    const p = geo.attributes.position as THREE.BufferAttribute;
    const c = geo.attributes.color as THREE.BufferAttribute;
    for (let i = 0; i < count; i++) {
      p.setXYZ(i, sim.x[i], sim.y[i], 0);
      const tw = 0.35 + 0.65 * Math.max(0, Math.sin(t * (1.5 + (i % 7) * 0.4) + sim.ph[i] * 5));
      c.setXYZ(i, 1.0 * tw, 0.72 * tw, 0.28 * tw);
    }
    p.needsUpdate = true;
    c.needsUpdate = true;
  });

  return (
    <points geometry={geo} renderOrder={2} frustumCulled={false}>
      <pointsMaterial
        map={glow}
        size={11}
        sizeAttenuation={false}
        vertexColors
        transparent
        depthTest={false}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

function Moths({ count, world, size }: { count: number; world: World; size: { width: number; height: number } }) {
  const base = import.meta.env.BASE_URL;
  const tex = useLoader(THREE.TextureLoader, `${base}moth/moth-sprite.png`);
  useMemo(() => {
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
  }, [tex]);
  const sim = useMemo(() => new Swarm(count, 0, size.width, size.height, 460, 260), [count, size.width, size.height]);
  const sf = clamp(size.width / 1440, 0.6, 1);
  const mesh = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const col = useMemo(() => new THREE.Color(), []);
  const heading = useMemo(() => new Float32Array(count), [count]);

  useEffect(() => {
    const m = mesh.current;
    if (!m) return;
    for (let i = 0; i < count; i++) m.setColorAt(i, col.setRGB(1, 0.9, 0.75));
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [count, col]);

  useFrame((state, delta) => {
    const m = mesh.current;
    if (!m) return;
    const dt = Math.min(delta, 0.05);
    const t = state.clock.getElapsedTime();
    const lx = world.light.x;
    const ly = world.light.y;
    sim.step(dt, t, lx, ly, 1 - world.press * 0.65);
    for (let i = 0; i < count; i++) {
      const vx = sim.vx[i];
      const vy = sim.vy[i];
      if (vx * vx + vy * vy > 400) {
        const want = Math.atan2(vy, vx) - Math.PI / 2;
        const diff = ((want - heading[i] + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
        heading[i] += diff * Math.min(1, dt * 7);
      }
      const w = (13 + rnd(i, 21) * 24) * sf;
      const flap = 0.3 + 0.7 * Math.abs(Math.cos(t * (11 + rnd(i, 22) * 9) + sim.ph[i]));
      dummy.position.set(sim.x[i], sim.y[i], 0);
      dummy.rotation.set(0, 0, heading[i]);
      dummy.scale.set(w * flap, w / SPRITE_ASPECT, 1);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
      const d = Math.hypot(lx - sim.x[i], ly - sim.y[i]);
      const k = (0.3 + 0.7 * Math.exp(-d / 300)) * (0.55 + 0.45 * rnd(i, 23));
      m.setColorAt(i, col.setRGB(1.0 * k, 0.9 * k, 0.74 * k));
    }
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, count]} frustumCulled={false} renderOrder={4} key={count}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial map={tex} transparent depthTest={false} depthWrite={false} toneMapped={false} />
    </instancedMesh>
  );
}

/* -------------------------------------------------------------------------- */
/*  Scene                                                                      */
/* -------------------------------------------------------------------------- */

function Controller({ world, textW, textH, reduced }: { world: World; textW: number; textH: number; reduced: boolean }) {
  const { gl } = useThree();
  const input = useRef({ x: 0, y: 0, last: -10, down: false });
  const clock = useRef(0);

  useEffect(() => {
    const el = gl.domElement;
    const place = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return false;
      input.current.x = e.clientX - r.left - r.width / 2;
      input.current.y = -(e.clientY - r.top - r.height / 2);
      input.current.last = clock.current;
      return true;
    };
    const move = (e: PointerEvent) => void place(e);
    const down = (e: PointerEvent) => {
      if (place(e)) input.current.down = true;
    };
    const up = () => {
      input.current.down = false;
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerdown', down);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerdown', down);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
  }, [gl]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.getElapsedTime();
    clock.current = t;
    const inp = input.current;
    let tx: number;
    let ty: number;
    if (t - inp.last < 3) {
      tx = inp.x;
      ty = inp.y;
    } else {
      // idle: the light drifts back and forth across the words
      const s = reduced ? 0.12 : 0.3;
      tx = Math.sin(t * s) * textW * 0.4;
      ty = Math.sin(t * s * 2.3 + 1) * textH * 0.3;
    }
    const k = 1 - Math.exp(-dt * (t - inp.last < 3 ? 7 : 1.6));
    world.light.x += (tx - world.light.x) * k;
    world.light.y += (ty - world.light.y) * k;
    world.press += ((inp.down ? 1 : 0) - world.press) * (1 - Math.exp(-dt * 5));
  });
  return null;
}

function Scene({ reduced }: { reduced: boolean }) {
  const size = useThree((s) => s.size);
  const compact = size.width < 640;
  const textW = clamp(size.width * 0.88, 280, 1500);
  const textH = compact ? (textW * 1000) / 1600 : (textW * 600) / 2400;
  const world = useMemo<World>(() => ({ light: new THREE.Vector2(0, 0), press: 0 }), []);
  const glow = useMemo(() => glowTexture(), []);
  useEffect(() => () => glow.dispose(), [glow]);
  const mothCount = reduced ? 120 : compact ? 450 : 1100;
  const flyCount = reduced ? 60 : compact ? 140 : 320;

  return (
    <>
      <color attach="background" args={['#050505']} />
      <Controller world={world} textW={textW} textH={textH} reduced={reduced} />
      <TextPlane world={world} compact={compact} width={textW} />
      <Lantern world={world} glow={glow} />
      <Fireflies count={flyCount} world={world} size={size} glow={glow} />
      <Suspense fallback={null}>
        <Moths count={mothCount} world={world} size={size} />
      </Suspense>
    </>
  );
}

/* -------------------------------------------------------------------------- */
/*  Section                                                                    */
/* -------------------------------------------------------------------------- */

export const ComingSoon: React.FC = () => {
  const ref = useRef<HTMLElement>(null);
  const [fontsReady, setFontsReady] = useState(false);
  const [visible, setVisible] = useState(true);
  const reduced = useMemo(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    [],
  );

  useEffect(() => {
    let dead = false;
    Promise.race([
      Promise.all([document.fonts.load('500 120px "Space Grotesk"')]),
      new Promise((r) => setTimeout(r, 2500)),
    ])
      .catch(() => null)
      .then(() => !dead && setFontsReady(true));
    return () => {
      dead = true;
    };
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section
      ref={ref}
      id="soon"
      className="relative w-full overflow-hidden bg-[#050505]"
      style={{ height: '100svh', minHeight: 560 }}
    >
      <h2 className="sr-only">Coming soon</h2>

      <div className="absolute inset-0" aria-hidden="true" style={{ touchAction: 'pan-y' }}>
        <SceneErrorBoundary>
          {fontsReady && (
            <Canvas
              orthographic
              dpr={[1, 2]}
              frameloop={visible ? 'always' : 'never'}
              camera={{ zoom: 1, position: [0, 0, 100], near: 0.1, far: 1000 }}
              gl={{ antialias: true, powerPreference: 'high-performance' }}
            >
              <Scene reduced={reduced} />
            </Canvas>
          )}
        </SceneErrorBoundary>
      </div>

      <div className="pointer-events-none absolute inset-x-0 top-0 pt-20 px-5 sm:px-8 max-w-7xl mx-auto flex items-center justify-between gap-4 font-mono-tech text-[11px] uppercase tracking-[0.2em] text-[#8E8B84]">
        <span className="flex items-center gap-2.5">
          <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#E59A24]" />
          TRANSMISSION // 001 IN PLANNING
        </span>
        <span className="hidden sm:inline">HIP-HOP // ELECTRONIC</span>
      </div>

      <div className="absolute inset-x-0 bottom-0 px-5 sm:px-8 pb-8 max-w-7xl mx-auto left-0 right-0 flex flex-col items-center gap-5">
        <p className="pointer-events-none font-mono-tech text-[11px] uppercase tracking-[0.2em] text-[#8E8B84] text-center">
          MOVE THE LIGHT // PRESS TO PULL THEM IN
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <a
            href={INSTAGRAM_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 bg-[#F2F0EB] text-[#050505] font-mono-tech text-xs font-bold uppercase tracking-[0.2em] px-6 py-3.5 hover:bg-[#E59A24] transition-colors"
          >
            <span>@MOTH.LIIVE</span>
            <ArrowUpRight className="w-4 h-4" />
          </a>
          <a
            href="#access"
            className="inline-flex items-center gap-2 border border-[#F2F0EB]/25 bg-[#050505]/60 text-[#F2F0EB] font-mono-tech text-xs uppercase tracking-[0.2em] px-6 py-3.5 hover:border-[#F2F0EB]/70 transition-colors"
          >
            Join Dispatch
          </a>
        </div>
      </div>
    </section>
  );
};
