import { useRef, useMemo, useEffect, Suspense } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useGLTF, ContactShadows, Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';

function BlenderParcelModel() {
  const { scene } = useGLTF('/models/smart_parcel.glb');

  const { scale, position } = useMemo(() => {
    scene.position.set(0, 0, 0);
    scene.scale.set(1, 1, 1);
    scene.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(scene);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const maxHoriz = Math.max(size.x, size.z) || 1;
    const targetSpan = 4.5;
    const s = targetSpan / maxHoriz;

    return {
      scale: s,
      position: [-center.x * s, -box.min.y * s - 0.18, -center.z * s],
    };
  }, [scene]);

  useEffect(() => {
    scene.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        if (child.material) {
          child.material.side = THREE.DoubleSide;
        }
      }
    });
  }, [scene]);

  return (
    <group scale={scale} position={position}>
      <primitive object={scene} />
    </group>
  );
}

/** Architectural survey rings & subtle axes beneath the parcel so it feels grounded. */
function SurveyGround({ scrollRef }) {
  const ringRef = useRef();

  useFrame(({ clock }) => {
    if (!ringRef.current) return;
    const p = scrollRef.current;
    ringRef.current.rotation.z = clock.elapsedTime * 0.03 + p * 0.4;
  });

  return (
    <group position={[0, -0.22, 0]}>
      {/* Concentric topographic survey rings */}
      <group ref={ringRef} rotation={[-Math.PI / 2, 0, 0]}>
        {[3.2, 4.3, 5.6].map((r, i) => (
          <mesh key={r}>
            <ringGeometry args={[r, r + 0.015, 96]} />
            <meshBasicMaterial
              color="#10B981"
              transparent
              opacity={0.22 - i * 0.055}
              side={THREE.DoubleSide}
            />
          </mesh>
        ))}
        {/* Cardinal survey ticks */}
        {[0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].map((angle, i) => (
          <mesh
            key={i}
            position={[Math.cos(angle) * 4.95, Math.sin(angle) * 4.95, 0]}
            rotation={[0, 0, angle]}
          >
            <planeGeometry args={[0.55, 0.018]} />
            <meshBasicMaterial color="#059669" transparent opacity={0.28} side={THREE.DoubleSide} />
          </mesh>
        ))}
      </group>

      {/* Soft studio contact shadow */}
      <ContactShadows
        position={[0, 0.01, 0]}
        opacity={0.32}
        scale={11}
        blur={2.4}
        far={3.5}
        color="#064E3B"
      />
    </group>
  );
}

function GpsBoundaries({ scrollRef }) {
  const groupRef = useRef();
  const corners = [
    [-2.25, -2.25],
    [2.25, -2.25],
    [2.25, 2.25],
    [-2.25, 2.25],
  ];

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const p = scrollRef.current;
    const active = Math.max(0, Math.min(1, 1 - Math.abs(p - 0.25) / 0.17));
    groupRef.current.scale.setScalar(0.92 + active * 0.08);
    groupRef.current.position.y = 0.28 + Math.sin(clock.elapsedTime * 2) * 0.03 * active;
    groupRef.current.visible = active > 0.02;
  });

  return (
    <group ref={groupRef}>
      <mesh position={[0, 0.04, -2.25]}>
        <boxGeometry args={[4.54, 0.025, 0.025]} />
        <meshStandardMaterial color="#10B981" emissive="#10B981" emissiveIntensity={1.2} />
      </mesh>
      <mesh position={[0, 0.04, 2.25]}>
        <boxGeometry args={[4.54, 0.025, 0.025]} />
        <meshStandardMaterial color="#10B981" emissive="#10B981" emissiveIntensity={1.2} />
      </mesh>
      <mesh position={[-2.25, 0.04, 0]}>
        <boxGeometry args={[0.025, 0.025, 4.54]} />
        <meshStandardMaterial color="#10B981" emissive="#10B981" emissiveIntensity={1.2} />
      </mesh>
      <mesh position={[2.25, 0.04, 0]}>
        <boxGeometry args={[0.025, 0.025, 4.54]} />
        <meshStandardMaterial color="#10B981" emissive="#10B981" emissiveIntensity={1.2} />
      </mesh>

      {corners.map(([x, z], i) => (
        <group key={i} position={[x, 0.24, z]}>
          <mesh>
            <octahedronGeometry args={[0.11, 0]} />
            <meshStandardMaterial color="#34D399" emissive="#10B981" emissiveIntensity={1.5} />
          </mesh>
          <mesh position={[0, -0.16, 0]}>
            <cylinderGeometry args={[0.015, 0.015, 0.24, 8]} />
            <meshStandardMaterial color="#10B981" emissive="#10B981" emissiveIntensity={0.8} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function WeatherBeacon({ scrollRef }) {
  const beaconRef = useRef();
  const ringRef = useRef();

  useFrame(({ clock }) => {
    const p = scrollRef.current;
    const active = Math.max(0, Math.min(1, 1 - Math.abs(p - 0.5) / 0.18));
    if (beaconRef.current) {
      beaconRef.current.visible = active > 0.02;
      beaconRef.current.position.y = 1.15 + Math.sin(clock.elapsedTime * 2.4) * 0.08;
      beaconRef.current.rotation.y = clock.elapsedTime * 1.2;
    }
    if (ringRef.current) {
      const s = 1 + ((clock.elapsedTime * 1.1) % 1) * 1.4;
      ringRef.current.scale.set(s, s, 1);
      ringRef.current.material.opacity = (1 - ((clock.elapsedTime * 1.1) % 1)) * 0.75 * active;
    }
  });

  return (
    <group position={[1.1, 0, -0.9]}>
      <group ref={beaconRef}>
        <mesh castShadow>
          <dodecahedronGeometry args={[0.15, 0]} />
          <meshStandardMaterial color="#F59E0B" emissive="#D97706" emissiveIntensity={1.4} />
        </mesh>
      </group>
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.35, 0]}>
        <ringGeometry args={[0.22, 0.27, 32]} />
        <meshBasicMaterial color="#F59E0B" transparent opacity={0.6} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

function ProfitabilityBars({ scrollRef }) {
  const groupRef = useRef();
  const bars = useMemo(
    () => [
      { x: -1.3, z: 1.35, h: 1.05, color: '#10B981' },
      { x: -0.8, z: 1.35, h: 0.45, color: '#EA580C' },
      { x: 0.05, z: 1.35, h: 1.45, color: '#15803D' },
      { x: 0.55, z: 1.35, h: 0.58, color: '#EA580C' },
      { x: 1.3, z: 1.35, h: 1.75, color: '#10B981' },
    ],
    []
  );

  useFrame(() => {
    if (!groupRef.current) return;
    const p = scrollRef.current;
    const active = Math.max(0, Math.min(1, 1 - Math.abs(p - 0.72) / 0.16));
    groupRef.current.visible = active > 0.02;
    groupRef.current.scale.y = THREE.MathUtils.lerp(
      groupRef.current.scale.y,
      Math.max(0.01, active),
      0.12
    );
  });

  return (
    <group ref={groupRef} position={[0, 0.28, 0]}>
      {bars.map((b, idx) => (
        <mesh key={idx} position={[b.x, b.h / 2, b.z]} castShadow>
          <boxGeometry args={[0.26, b.h, 0.26]} />
          <meshStandardMaterial color={b.color} roughness={0.35} metalness={0.15} />
        </mesh>
      ))}
    </group>
  );
}

function AtmosphericParticles() {
  const pointsRef = useRef();
  const positions = useMemo(() => {
    const arr = new Float32Array(90 * 3);
    for (let i = 0; i < 90; i++) {
      arr[i * 3] = ((Math.sin(i * 12.9898) * 43758.5453) % 1) * 7 - 3.5;
      arr[i * 3 + 1] = Math.abs((Math.sin(i * 78.233) * 19341.12) % 1) * 2.8 + 0.6;
      arr[i * 3 + 2] = ((Math.cos(i * 39.425) * 28411.77) % 1) * 7 - 3.5;
    }
    return arr;
  }, []);

  useFrame(({ clock }) => {
    if (!pointsRef.current) return;
    pointsRef.current.rotation.y = clock.elapsedTime * 0.04;
    pointsRef.current.position.y = Math.sin(clock.elapsedTime * 0.6) * 0.08;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial size={0.045} color="#10B981" transparent opacity={0.45} sizeAttenuation />
    </points>
  );
}

/**
 * Continuous keyframe camera rig (replaces abrupt threshold jumps with smooth
 * eased interpolation across scroll progress).
 */
const CAMERA_KEYS = [
  { p: 0.0, pos: [4.6, 3.3, 6.4], look: [-1.55, 0.35, 0.65] }, // Hero: parcel framed cleanly on the right
  { p: 0.25, pos: [0.6, 5.8, 4.9], look: [0.85, 0.15, 0.0] },   // Parcelles & GPS: top-down angle, parcel framed left
  { p: 0.5, pos: [-3.4, 2.3, 4.1], look: [0.15, 0.45, -0.2] },  // Météo & Cultures: close macro angle
  { p: 0.72, pos: [3.8, 3.4, 4.7], look: [-0.2, 0.55, 0.5] },   // Rentabilité: bars angle
  { p: 1.0, pos: [0.0, 4.2, 7.6], look: [0.0, 0.25, 0.0] },     // Closing: wide overview
];

function CameraRig({ scrollRef, mouseRef }) {
  const { camera } = useThree();
  const lookTarget = useRef(new THREE.Vector3(-1.55, 0.35, 0.65));
  const desiredPos = useRef(new THREE.Vector3());
  const desiredLook = useRef(new THREE.Vector3());

  useFrame(() => {
    const p = Math.max(0, Math.min(1, scrollRef.current));
    const mx = mouseRef.current.x * 0.32;
    const my = mouseRef.current.y * 0.18;

    let idx = 0;
    while (idx < CAMERA_KEYS.length - 2 && p > CAMERA_KEYS[idx + 1].p) idx++;
    const a = CAMERA_KEYS[idx];
    const b = CAMERA_KEYS[idx + 1];
    const span = Math.max(0.0001, b.p - a.p);
    const raw = Math.max(0, Math.min(1, (p - a.p) / span));
    const t = raw * raw * (3 - 2 * raw); // smoothstep

    desiredPos.current.set(
      THREE.MathUtils.lerp(a.pos[0], b.pos[0], t) + mx,
      THREE.MathUtils.lerp(a.pos[1], b.pos[1], t) + my,
      THREE.MathUtils.lerp(a.pos[2], b.pos[2], t)
    );
    desiredLook.current.set(
      THREE.MathUtils.lerp(a.look[0], b.look[0], t),
      THREE.MathUtils.lerp(a.look[1], b.look[1], t),
      THREE.MathUtils.lerp(a.look[2], b.look[2], t)
    );

    camera.position.lerp(desiredPos.current, 0.07);
    lookTarget.current.lerp(desiredLook.current, 0.07);
    camera.lookAt(lookTarget.current);
  });

  return null;
}

function ParcelDiorama({ scrollRef, mouseRef }) {
  const groupRef = useRef();

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const p = scrollRef.current;
    groupRef.current.position.y = Math.sin(clock.elapsedTime * 0.9) * 0.035;
    groupRef.current.rotation.y = p * Math.PI * 0.55 + mouseRef.current.x * 0.07;
  });

  return (
    <group ref={groupRef}>
      <Suspense fallback={null}>
        <BlenderParcelModel />
      </Suspense>
      <SurveyGround scrollRef={scrollRef} />
      <GpsBoundaries scrollRef={scrollRef} />
      <WeatherBeacon scrollRef={scrollRef} />
      <ProfitabilityBars scrollRef={scrollRef} />
      <AtmosphericParticles />
    </group>
  );
}

useGLTF.preload('/models/smart_parcel.glb');

export default function SmartParcelScene({ scrollRef, mouseRef }) {
  return (
    <div className="fixed inset-0 z-0 pointer-events-none">
      <Canvas
        shadows
        dpr={[1, 2]}
        gl={{
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.08,
        }}
        camera={{ position: [4.6, 3.3, 6.4], fov: 40 }}
      >
        <color attach="background" args={['#F4F7F4']} />
        <fog attach="fog" args={['#F4F7F4', 12, 25]} />

        <ambientLight intensity={0.68} />
        <hemisphereLight args={['#F0FDF4', '#92400E', 0.8]} />
        <directionalLight
          position={[7, 10, 6]}
          intensity={2.05}
          color="#FFF5E0"
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-camera-near={1}
          shadow-camera-far={25}
          shadow-camera-left={-5}
          shadow-camera-right={5}
          shadow-camera-top={5}
          shadow-camera-bottom={-5}
        />
        <directionalLight position={[-5, 4, -4]} intensity={0.65} color="#6EE7B7" />

        {/* Procedural studio environment — zero external HDR fetch */}
        <Environment resolution={128}>
          <Lightformer form="rect" intensity={1.8} position={[0, 8, 0]} scale={[12, 12, 1]} rotation={[Math.PI / 2, 0, 0]} color="#FFFDF8" />
          <Lightformer form="circle" intensity={1.2} position={[-6, 3, -4]} scale={5} color="#D1FAE5" />
          <Lightformer form="circle" intensity={0.9} position={[6, 2, 4]} scale={4} color="#FEF3C7" />
        </Environment>

        <CameraRig scrollRef={scrollRef} mouseRef={mouseRef} />
        <ParcelDiorama scrollRef={scrollRef} mouseRef={mouseRef} />
      </Canvas>
    </div>
  );
}
