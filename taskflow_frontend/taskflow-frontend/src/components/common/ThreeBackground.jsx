import { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, MeshDistortMaterial, Sphere } from "@react-three/drei";

function FloatingOrb({ position, color, scale = 1, speed = 2, distort = 0.35 }) {
  const meshRef = useRef();
  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.rotation.x = state.clock.elapsedTime * 0.15;
      meshRef.current.rotation.y = state.clock.elapsedTime * 0.2;
    }
  });
  return (
    <Float speed={speed} rotationIntensity={0.6} floatIntensity={1.2}>
      <Sphere ref={meshRef} args={[1, 48, 48]} scale={scale} position={position}>
        <MeshDistortMaterial
          color={color}
          attach="material"
          distort={distort}
          speed={1.5}
          roughness={0.2}
          metalness={0.75}
        />
      </Sphere>
    </Float>
  );
}

export default function ThreeBackground({ className = "" }) {
  return (
    <div className={`pointer-events-none select-none ${className}`}>
      <Canvas camera={{ position: [0, 0, 7], fov: 45 }} dpr={[1, 1.5]}>
        <ambientLight intensity={0.45} />
        <directionalLight position={[5, 5, 5]} intensity={1.4} color="#a78bfa" />
        <pointLight position={[-5, -4, 3]} intensity={1.2} color="#06b6d4" />
        <FloatingOrb position={[0, 0.2, 0]} color="#7c3aed" scale={1.7} speed={1.8} distort={0.42} />
        <FloatingOrb position={[2.6, -1.5, -1.5]} color="#06b6d4" scale={0.75} speed={2.5} distort={0.25} />
        <FloatingOrb position={[-2.5, 1.6, -2]} color="#4f46e5" scale={0.9} speed={2.1} distort={0.3} />
      </Canvas>
    </div>
  );
}
