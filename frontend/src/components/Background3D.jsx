import { Canvas, useFrame } from "@react-three/fiber";
import { Float, MeshDistortMaterial, Sphere } from "@react-three/drei";
import { useRef } from "react";

function Orb({ position, color, scale, speed }) {
  const ref = useRef();

  useFrame((state) => {
    const t = state.clock.getElapsedTime() * speed;
    ref.current.rotation.x = t * 0.2;
    ref.current.rotation.y = t * 0.3;
  });

  return (
    <Float speed={speed * 2} rotationIntensity={0.6} floatIntensity={1.4}>
      <Sphere ref={ref} args={[1, 64, 64]} position={position} scale={scale}>
        <MeshDistortMaterial
          color={color}
          attach="material"
          distort={0.4}
          speed={1.5}
          roughness={0.15}
          metalness={0.3}
          transparent
          opacity={0.75}
        />
      </Sphere>
    </Float>
  );
}

export default function Background3D({ dark = false }) {
  const colors = dark
    ? ["#6D5DFC", "#3E7CB1", "#8E5572"]
    : ["#F97362", "#4E9F3D", "#3E7CB1"];

  return (
    <div className="absolute inset-0 -z-10">
      <Canvas camera={{ position: [0, 0, 8], fov: 45 }}>
        <ambientLight intensity={0.6} />
        <directionalLight position={[5, 5, 5]} intensity={1.2} />
        <Orb position={[-2.5, 1.2, 0]} color={colors[0]} scale={1.6} speed={0.4} />
        <Orb position={[2.8, -1, -2]} color={colors[1]} scale={2.1} speed={0.3} />
        <Orb position={[0.5, 2.2, -3]} color={colors[2]} scale={1.2} speed={0.5} />
      </Canvas>
    </div>
  );
}
