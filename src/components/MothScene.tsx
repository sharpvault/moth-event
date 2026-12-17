import React, { Suspense, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';

interface SceneErrorBoundaryState {
  hasError: boolean;
}

export class SceneErrorBoundary extends React.Component<
  { children: React.ReactNode },
  SceneErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): SceneErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="w-full h-full flex items-center justify-center bg-[#050505] border border-[#F2F0EB]/15 font-mono-tech text-xs uppercase tracking-[0.2em] text-[#8E8B84]">
          // NOCTURNAL FIELD STANDBY
        </div>
      );
    }
    return this.props.children;
  }
}

// Photo-based moth: three cut-outs of a real owlet moth (see public/moth/*.png).
// Pixel measurements below refer to the original 976x970 source image.
export const PX_SPAN = 655; // wingtip to wingtip, in source pixels
export const WING_W = 338;
export const WING_H = 310;
export const BODY_W = 167;
export const BODY_H = 305;

export function makeWingGeometry(w: number, h: number, meshX: number, span: number, bend = 0.14) {
  const geo = new THREE.PlaneGeometry(w, h, 12, 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    // distance from the hinge -> wings sweep slightly away from the camera
    const d = Math.abs(pos.getX(i) + meshX) / (span / 2);
    pos.setZ(i, -bend * d * d);
  }
  geo.computeVertexNormals();
  return geo;
}

function ArticulatedMoth() {
  const rootRef = useRef<THREE.Group>(null);
  const leftWingRef = useRef<THREE.Group>(null);
  const rightWingRef = useRef<THREE.Group>(null);

  const base = import.meta.env.BASE_URL;
  const [leftTex, rightTex, bodyTex] = useLoader(THREE.TextureLoader, [
    `${base}moth/wing-left.png`,
    `${base}moth/wing-right.png`,
    `${base}moth/body.png`,
  ]);
  useMemo(() => {
    [leftTex, rightTex, bodyTex].forEach((t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
    });
  }, [leftTex, rightTex, bodyTex]);

  // Fit to the canvas width so the wingtips are never cropped
  const viewportWidth = useThree((s) => s.viewport.width);
  const span = Math.min(3.1, viewportWidth * 0.8);
  const s = span / PX_SPAN; // world units per source pixel

  const wingW = WING_W * s;
  const wingH = WING_H * s;
  const leftX = -169 * s;
  const rightX = 168.5 * s;
  const wingY = 20 * s;

  const leftGeo = useMemo(() => makeWingGeometry(wingW, wingH, leftX, span), [wingW, wingH, leftX, span]);
  const rightGeo = useMemo(() => makeWingGeometry(wingW, wingH, rightX, span), [wingW, wingH, rightX, span]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.getElapsedTime();

    // Wingbeat: a flat photo gets thin when turned edge-on, so keep it modest
    const flap = 0.12 + Math.sin(t * 5.2) * 0.3 + Math.sin(t * 10.4) * 0.05;
    if (leftWingRef.current) leftWingRef.current.rotation.y = flap;
    if (rightWingRef.current) rightWingRef.current.rotation.y = -flap;

    if (rootRef.current) {
      const targetX = state.pointer.x * 0.3;
      const targetY = state.pointer.y * 0.18 + Math.sin(t * 1.2) * 0.06;
      const targetRotY = state.pointer.x * 0.28 + Math.sin(t * 0.55) * 0.05;
      const targetRotX = -state.pointer.y * 0.18;
      const r = rootRef.current;
      r.position.x = THREE.MathUtils.lerp(r.position.x, targetX, dt * 4);
      r.position.y = THREE.MathUtils.lerp(r.position.y, targetY, dt * 4);
      r.rotation.y = THREE.MathUtils.lerp(r.rotation.y, targetRotY, dt * 4);
      r.rotation.x = THREE.MathUtils.lerp(r.rotation.x, targetRotX, dt * 4);
    }
  });

  // Warm tint so the grey photo reads as lit by the tungsten bulb
  const tint = '#F6E4C8';

  return (
    <group ref={rootRef} position={[0, -0.1, 0]}>
      <group ref={leftWingRef}>
        <mesh geometry={leftGeo} position={[leftX, wingY, 0]} renderOrder={1}>
          <meshBasicMaterial map={leftTex} color={tint} transparent depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
        </mesh>
      </group>
      <group ref={rightWingRef}>
        <mesh geometry={rightGeo} position={[rightX, wingY, 0]} renderOrder={1}>
          <meshBasicMaterial map={rightTex} color={tint} transparent depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
        </mesh>
      </group>
      <mesh position={[0.5 * s, -37.5 * s, 0.02]} renderOrder={2}>
        <planeGeometry args={[BODY_W * s, BODY_H * s]} />
        <meshBasicMaterial map={bodyTex} color={tint} transparent depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  );
}

function TungstenSource() {
  const lightRef = useRef<THREE.PointLight>(null);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (lightRef.current) {
      const flicker = 1 + Math.sin(t * 7.3) * 0.04 + Math.sin(t * 19.1) * 0.02;
      lightRef.current.intensity = 6.5 * flicker;
    }
  });

  return (
    <group position={[0, 1.55, -0.6]}>
      {/* Cord */}
      <mesh position={[0, 1.4, 0]}>
        <cylinderGeometry args={[0.012, 0.012, 2.8, 8]} />
        <meshStandardMaterial color="#1A1A1A" roughness={0.8} />
      </mesh>
      {/* Socket */}
      <mesh position={[0, 0.08, 0]}>
        <cylinderGeometry args={[0.09, 0.11, 0.22, 16]} />
        <meshStandardMaterial color="#242424" metalness={0.7} roughness={0.35} />
      </mesh>
      {/* Glowing Bulb */}
      <mesh position={[0, -0.14, 0]}>
        <sphereGeometry args={[0.16, 20, 20]} />
        <meshBasicMaterial color="#F5B041" />
      </mesh>
      <pointLight
        ref={lightRef}
        position={[0, -0.2, 0.2]}
        color="#E59A24"
        intensity={6.5}
        distance={11}
        decay={2}
      />
    </group>
  );
}

function AmbientParticles({ count = 180 }: { count?: number }) {
  const pointsRef = useRef<THREE.Points>(null);

  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 8;
      arr[i * 3 + 1] = (Math.random() - 0.5) * 5;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 6;
    }
    return arr;
  }, [count]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    if (pointsRef.current) {
      pointsRef.current.rotation.y += dt * 0.03;
      pointsRef.current.position.y = Math.sin(state.clock.getElapsedTime() * 0.4) * 0.08;
    }
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={count}
          array={positions}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.025}
        color="#E59A24"
        transparent
        opacity={0.55}
        sizeAttenuation
      />
    </points>
  );
}

export const MothScene: React.FC<{ className?: string }> = ({ className = '' }) => {
  const [contextLost, setContextLost] = useState(false);

  return (
    <SceneErrorBoundary>
      <div className={`relative w-full h-full ${className}`}>
        {contextLost ? (
          <div className="w-full h-full flex items-center justify-center bg-[#050505] font-mono-tech text-xs uppercase tracking-[0.2em] text-[#8E8B84]">
            // CONTEXT PAUSED — RELOAD TO RESUME
          </div>
        ) : (
          <Canvas
            dpr={[1, 2]}
            camera={{ position: [0, 0.15, 4.4], fov: 38, near: 0.1, far: 40 }}
            gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
            onCreated={({ gl }) => {
              const canvas = gl.domElement;
              const onLost = (e: Event) => {
                e.preventDefault();
                setContextLost(true);
              };
              const onRestored = () => setContextLost(false);
              canvas.addEventListener('webglcontextlost', onLost, false);
              canvas.addEventListener('webglcontextrestored', onRestored, false);
            }}
          >
            <color attach="background" args={['#050505']} />
            <fog attach="fog" args={['#050505', 4.5, 12]} />

            <ambientLight intensity={0.22} color="#F2F0EB" />
            <directionalLight position={[2.5, 3, 3]} intensity={1.1} color="#F2F0EB" />
            <directionalLight position={[-3, -1, 2]} intensity={0.45} color="#8E8B84" />

            <Environment resolution={128}>
              <Lightformer
                form="rect"
                intensity={1.5}
                color="#E59A24"
                position={[0, 4, -2]}
                scale={[6, 2, 1]}
              />
              <Lightformer
                form="circle"
                intensity={0.8}
                color="#F2F0EB"
                position={[4, 1, 3]}
                scale={2}
              />
            </Environment>

            <TungstenSource />
            <Suspense fallback={null}>
              <ArticulatedMoth />
            </Suspense>
            <AmbientParticles />
          </Canvas>
        )}
      </div>
    </SceneErrorBoundary>
  );
};