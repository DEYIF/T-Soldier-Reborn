import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../game/store';
import { LEVEL_THEMES } from '../levels/themes';

export const FogOfWar3D: React.FC = () => {
  const parsedLevel = useGameStore((s) => s.parsedLevel);
  const theme = LEVEL_THEMES[parsedLevel.def.theme];
  const cloudRefs = useRef<(THREE.Group | null)[]>([]);

  const cells = useMemo(() => {
    const arr: { x: number; z: number; seed: number }[] = [];
    for (let z = 0; z < parsedLevel.rows; z++) {
      for (let x = 0; x < parsedLevel.cols; x++) {
        arr.push({ x, z, seed: (x * 7 + z * 13) % 11 });
      }
    }
    return arr;
  }, [parsedLevel]);

  useFrame(({ clock }) => {
    if (!parsedLevel.def.fogOfWar) return;
    const t = clock.getElapsedTime();
    const revealed = useGameStore.getState().runtime.revealed;

    cells.forEach((cell, idx) => {
      const grp = cloudRefs.current[idx];
      if (!grp) return;
      const isRev = revealed[cell.z]?.[cell.x] ?? true;
      const targetScale = isRev ? 0.001 : 1;
      const s = THREE.MathUtils.lerp(grp.scale.x, targetScale, 0.14);
      grp.scale.setScalar(s);
      grp.visible = s > 0.02;
      if (grp.visible) {
        grp.position.y = 0.72 + Math.sin(t * 1.4 + cell.seed) * 0.07;
      }
    });
  });

  if (!parsedLevel.def.fogOfWar) return null;

  return (
    <group>
      {cells.map((cell, idx) => (
        <group
          key={`${cell.x}-${cell.z}`}
          ref={(el) => {
            cloudRefs.current[idx] = el;
          }}
          position={[cell.x, 0.72, cell.z]}
        >
          {/* 三球组成蓬松黏土云团 */}
          <mesh position={[0, 0.05, 0]} castShadow>
            <sphereGeometry args={[0.42, 12, 10]} />
            <meshPhysicalMaterial color={theme.cloudColor} roughness={0.7} clearcoat={0.1} />
          </mesh>
          <mesh position={[-0.22, -0.04, 0.14]} castShadow>
            <sphereGeometry args={[0.28, 10, 8]} />
            <meshPhysicalMaterial color={theme.cloudColor} roughness={0.72} />
          </mesh>
          <mesh position={[0.23, -0.02, -0.12]} castShadow>
            <sphereGeometry args={[0.3, 10, 8]} />
            <meshPhysicalMaterial color={theme.cloudColor} roughness={0.72} />
          </mesh>
        </group>
      ))}
    </group>
  );
};
