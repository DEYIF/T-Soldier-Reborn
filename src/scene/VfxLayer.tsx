import React, { useState } from 'react';
import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useGameStore } from '../game/store';

export const VfxLayer: React.FC = () => {
  const [tick, setTick] = useState(0);
  const frameCounter = React.useRef(0);

  useFrame((_, delta) => {
    const rt = useGameStore.getState().runtime;
    const dt = Math.min(delta, 0.05);

    if (rt.particles.length > 0) {
      for (let i = rt.particles.length - 1; i >= 0; i--) {
        const p = rt.particles[i];
        p.life -= dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        p.vy -= 7.5 * dt;
        if (p.y < 0.05) {
          p.y = 0.05;
          p.vy *= -0.35;
        }
        if (p.life <= 0) {
          rt.particles.splice(i, 1);
        }
      }
    }

    if (rt.popups.length > 0) {
      for (let i = rt.popups.length - 1; i >= 0; i--) {
        const pop = rt.popups[i];
        pop.life -= dt;
        pop.y += 0.9 * dt;
        if (pop.life <= 0) {
          rt.popups.splice(i, 1);
        }
      }
    }

    frameCounter.current++;
    if (
      (rt.particles.length > 0 || rt.popups.length > 0 || frameCounter.current % 4 === 0) &&
      frameCounter.current % 2 === 0
    ) {
      setTick((v) => v + 1);
    }
  });

  const rt = useGameStore.getState().runtime;
  void tick;

  return (
    <group>
      {rt.particles.map((p) => (
        <mesh key={p.id} position={[p.x, p.y, p.z]} scale={p.size * Math.max(0.2, p.life / p.maxLife)}>
          <sphereGeometry args={[1, 8, 8]} />
          <meshStandardMaterial color={p.color} roughness={0.4} emissive={p.color} emissiveIntensity={0.25} />
        </mesh>
      ))}

      {rt.popups.map((pop) => (
        <Html
          key={pop.id}
          position={[pop.x, pop.y, pop.z]}
          center
          style={{
            pointerEvents: 'none',
            opacity: Math.min(1, pop.life * 2),
          }}
        >
          <div
            className="whitespace-nowrap font-mono text-xs font-extrabold drop-shadow-[0_2px_3px_rgba(0,0,0,0.85)]"
            style={{ color: pop.color }}
          >
            {pop.text}
          </div>
        </Html>
      ))}
    </group>
  );
};
