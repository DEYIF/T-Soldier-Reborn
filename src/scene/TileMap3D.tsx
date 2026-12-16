import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../game/store';
import { LEVEL_THEMES } from '../levels/themes';
import type { TileKind } from '../levels/types';

export const TileMap3D: React.FC = () => {
  const parsedLevel = useGameStore((s) => s.parsedLevel);
  const theme = LEVEL_THEMES[parsedLevel.def.theme];

  const chestLidRef = useRef<THREE.Group>(null);
  const mopPickupRef = useRef<THREE.Group>(null);
  const marineRef = useRef<THREE.Group>(null);
  const torchLightRefs = useRef<(THREE.PointLight | null)[]>([]);

  const { cols, rows, tiles } = parsedLevel;

  const tileEntries = useMemo(() => {
    const list: { x: number; z: number; kind: TileKind; idx: number }[] = [];
    let idx = 0;
    for (let z = 0; z < rows; z++) {
      for (let x = 0; x < cols; x++) {
        list.push({ x, z, kind: tiles[z][x], idx: idx++ });
      }
    }
    return list;
  }, [cols, rows, tiles]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const rt = useGameStore.getState().runtime;

    if (chestLidRef.current) {
      const targetRot = rt.chestOpened ? -1.45 : 0;
      chestLidRef.current.rotation.x = THREE.MathUtils.lerp(
        chestLidRef.current.rotation.x,
        targetRot,
        0.14
      );
    }

    if (mopPickupRef.current) {
      mopPickupRef.current.visible = !rt.mopPicked;
      mopPickupRef.current.rotation.y = t * 1.4;
      mopPickupRef.current.position.y = 0.55 + Math.sin(t * 2.8) * 0.08;
    }

    if (marineRef.current) {
      marineRef.current.position.y = Math.sin(t * 2.2) * 0.03;
      const dx = rt.playerX - marineRef.current.position.x;
      const dz = rt.playerZ - marineRef.current.position.z;
      if (dx * dx + dz * dz < 16) {
        const targetYaw = Math.atan2(dx, dz);
        marineRef.current.rotation.y = THREE.MathUtils.lerp(
          marineRef.current.rotation.y,
          targetYaw,
          0.08
        );
      }
    }

    torchLightRefs.current.forEach((light, i) => {
      if (!light) return;
      light.intensity = 3.2 + Math.sin(t * 8 + i * 2.1) * 0.55 + Math.cos(t * 13 + i) * 0.25;
    });
  });

  const boardCenterX = (cols - 1) / 2;
  const boardCenterZ = (rows - 1) / 2;
  let torchCounter = 0;

  return (
    <group>
      {/* 微缩桌面木制底座 (Diorama Plinth) */}
      <mesh position={[boardCenterX, -0.58, boardCenterZ]} receiveShadow>
        <boxGeometry args={[cols + 1.1, 0.9, rows + 1.1]} />
        <meshStandardMaterial color={theme.plinthColor} roughness={0.78} />
      </mesh>
      <mesh position={[boardCenterX, -0.11, boardCenterZ]} receiveShadow>
        <boxGeometry args={[cols + 0.6, 0.14, rows + 0.6]} />
        <meshStandardMaterial color={theme.plinthTrimColor} roughness={0.62} />
      </mesh>

      {tileEntries.map(({ x, z, kind }) => {
        const checker = (x + z) % 2 === 0;
        const groundColor = checker ? theme.soilColorA : theme.soilColorB;

        if (kind === 'hole') {
          return (
            <group key={`${x}-${z}`} position={[x, 0, z]}>
              {/* 深坑边框与黑洞 */}
              <mesh position={[0, -0.04, 0]} receiveShadow>
                <boxGeometry args={[0.96, 0.12, 0.96]} />
                <meshStandardMaterial color={theme.holeRimColor} roughness={0.85} />
              </mesh>
              <mesh position={[0, -0.02, 0]}>
                <boxGeometry args={[0.74, 0.18, 0.74]} />
                <meshStandardMaterial color={theme.holeVoidColor} roughness={0.95} />
              </mesh>
            </group>
          );
        }

        const tIdx = kind === 'torch' ? torchCounter++ : -1;

        return (
          <group key={`${x}-${z}`} position={[x, 0, z]}>
            {/* 基础黏土砖块 */}
            <mesh position={[0, -0.05, 0]} receiveShadow>
              <boxGeometry args={[0.96, 0.14, 0.96]} />
              <meshPhysicalMaterial
                color={groundColor}
                roughness={0.65}
                clearcoat={0.12}
                clearcoatRoughness={0.6}
              />
            </mesh>

            {/* 草丛 */}
            {kind === 'grass' && (
              <group position={[0, 0.03, 0]}>
                {[
                  [-0.18, 0.14, -0.12, 0.13],
                  [0.16, 0.16, 0.12, 0.15],
                  [0, 0.18, 0.02, 0.17],
                  [-0.08, 0.12, 0.2, 0.12],
                ].map(([gx, gy, gz, gr], idx) => (
                  <mesh key={idx} position={[gx, gy, gz]} castShadow receiveShadow>
                    <coneGeometry args={[gr, gr * 2.2, 7]} />
                    <meshPhysicalMaterial
                      color={theme.grassColor}
                      roughness={0.55}
                      clearcoat={0.18}
                    />
                  </mesh>
                ))}
              </group>
            )}

            {/* 黏土巨石 */}
            {kind === 'stone' && (
              <group position={[0, 0.02, 0]}>
                <mesh position={[0, 0.34, 0]} scale={[0.42, 0.34, 0.4]} castShadow receiveShadow>
                  <dodecahedronGeometry args={[1, 1]} />
                  <meshPhysicalMaterial
                    color={theme.stoneColor}
                    roughness={0.58}
                    clearcoat={0.15}
                  />
                </mesh>
                <mesh position={[0.2, 0.18, 0.18]} scale={[0.2, 0.16, 0.2]} castShadow>
                  <dodecahedronGeometry args={[1, 1]} />
                  <meshPhysicalMaterial color={theme.stoneColor} roughness={0.62} />
                </mesh>
              </group>
            )}

            {/* 宝箱 */}
            {kind === 'chest' && (
              <group position={[0, 0.04, 0]}>
                <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
                  <boxGeometry args={[0.64, 0.38, 0.48]} />
                  <meshPhysicalMaterial color="#b4692e" roughness={0.5} clearcoat={0.2} />
                </mesh>
                <mesh position={[0, 0.22, 0.25]}>
                  <boxGeometry args={[0.16, 0.16, 0.05]} />
                  <meshStandardMaterial
                    color="#fbbf24"
                    metalness={0.5}
                    roughness={0.3}
                    emissive="#f59e0b"
                    emissiveIntensity={0.35}
                  />
                </mesh>
                <group ref={chestLidRef} position={[0, 0.41, -0.22]}>
                  <mesh position={[0, 0.08, 0.22]} castShadow>
                    <boxGeometry args={[0.66, 0.16, 0.5]} />
                    <meshPhysicalMaterial color="#ca7a39" roughness={0.48} clearcoat={0.22} />
                  </mesh>
                </group>
                <pointLight position={[0, 0.9, 0]} color="#38bdf8" intensity={1.8} distance={3.2} />
              </group>
            )}

            {/* 拖把拾取台 */}
            {kind === 'mop' && (
              <group position={[0, 0.02, 0]}>
                <mesh position={[0, 0.08, 0]} receiveShadow>
                  <cylinderGeometry args={[0.35, 0.4, 0.12, 16]} />
                  <meshPhysicalMaterial color="#facc15" roughness={0.45} clearcoat={0.3} />
                </mesh>
                <group ref={mopPickupRef} position={[0, 0.55, 0]}>
                  <mesh position={[0, 0.2, 0]} rotation={[0, 0, 0.25]} castShadow>
                    <cylinderGeometry args={[0.045, 0.045, 0.85, 10]} />
                    <meshPhysicalMaterial color="#d97706" roughness={0.45} />
                  </mesh>
                  <mesh position={[-0.1, -0.22, 0]} rotation={[0, 0, 0.25]} castShadow>
                    <cylinderGeometry args={[0.16, 0.22, 0.22, 12]} />
                    <meshPhysicalMaterial
                      color="#f8fafc"
                      roughness={0.5}
                      emissive="#fef08a"
                      emissiveIntensity={0.2}
                    />
                  </mesh>
                </group>
              </group>
            )}

            {/* 路牌 */}
            {kind === 'sign' && (
              <group position={[0, 0.02, 0]}>
                <mesh position={[0, 0.24, 0]} castShadow>
                  <cylinderGeometry args={[0.06, 0.07, 0.44, 10]} />
                  <meshPhysicalMaterial color="#784723" roughness={0.65} />
                </mesh>
                <mesh position={[0, 0.48, 0]} rotation={[-0.12, 0, 0]} castShadow>
                  <boxGeometry args={[0.56, 0.34, 0.09]} />
                  <meshPhysicalMaterial color="#b97b42" roughness={0.55} clearcoat={0.15} />
                </mesh>
                <mesh position={[0, 0.5, 0.05]} rotation={[-0.12, 0, 0]}>
                  <boxGeometry args={[0.36, 0.05, 0.02]} />
                  <meshStandardMaterial color="#fef3c7" />
                </mesh>
              </group>
            )}

            {/* 火把柱 */}
            {kind === 'torch' && (
              <group position={[0, 0.02, 0]}>
                <mesh position={[0, 0.36, 0]} castShadow receiveShadow>
                  <cylinderGeometry args={[0.18, 0.24, 0.72, 10]} />
                  <meshPhysicalMaterial color={theme.stoneColor} roughness={0.6} />
                </mesh>
                <mesh position={[0, 0.84, 0]}>
                  <sphereGeometry args={[0.14, 12, 12]} />
                  <meshStandardMaterial
                    color="#fb923c"
                    emissive="#f97316"
                    emissiveIntensity={2.4}
                  />
                </mesh>
                <pointLight
                  ref={(el) => {
                    if (tIdx >= 0) torchLightRefs.current[tIdx] = el;
                  }}
                  position={[0, 1.15, 0]}
                  color="#ff9b42"
                  intensity={3.2}
                  distance={6}
                  decay={1.8}
                />
              </group>
            )}

            {/* 马琳公主 */}
            {kind === 'marine' && (
              <group ref={marineRef} position={[0, 0, 0]}>
                {/* 裙摆 */}
                <mesh position={[0, 0.32, 0]} castShadow receiveShadow>
                  <coneGeometry args={[0.28, 0.56, 16]} />
                  <meshPhysicalMaterial color="#f472b6" roughness={0.45} clearcoat={0.25} />
                </mesh>
                {/* 上衣 */}
                <mesh position={[0, 0.55, 0]} castShadow>
                  <capsuleGeometry args={[0.15, 0.14, 6, 12]} />
                  <meshPhysicalMaterial color="#fbcfe8" roughness={0.45} clearcoat={0.2} />
                </mesh>
                {/* 头部 */}
                <mesh position={[0, 0.86, 0]} castShadow>
                  <sphereGeometry args={[0.22, 18, 16]} />
                  <meshPhysicalMaterial color="#fde0c6" roughness={0.48} clearcoat={0.2} />
                </mesh>
                {/* 金发与小皇冠 */}
                <mesh position={[0, 0.94, -0.04]} castShadow>
                  <sphereGeometry args={[0.23, 16, 14]} />
                  <meshPhysicalMaterial color="#fbbf24" roughness={0.45} clearcoat={0.25} />
                </mesh>
                <mesh position={[0, 1.13, 0]}>
                  <cylinderGeometry args={[0.09, 0.11, 0.08, 8]} />
                  <meshStandardMaterial
                    color="#fde047"
                    emissive="#facc15"
                    emissiveIntensity={0.45}
                    metalness={0.3}
                    roughness={0.3}
                  />
                </mesh>
                {/* 眼睛 */}
                <mesh position={[-0.07, 0.86, 0.2]}>
                  <sphereGeometry args={[0.028, 8, 8]} />
                  <meshStandardMaterial color="#1e293b" />
                </mesh>
                <mesh position={[0.07, 0.86, 0.2]}>
                  <sphereGeometry args={[0.028, 8, 8]} />
                  <meshStandardMaterial color="#1e293b" />
                </mesh>
              </group>
            )}
          </group>
        );
      })}
    </group>
  );
};
