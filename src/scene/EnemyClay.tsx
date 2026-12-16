import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../game/store';

export const EnemyClay: React.FC = () => {
  const parsedLevel = useGameStore((s) => s.parsedLevel);
  const enemiesMeta = parsedLevel.def.enemies;

  const groupRefs = useRef<(THREE.Group | null)[]>([]);
  const aliveRefs = useRef<(THREE.Group | null)[]>([]);
  const gooRefs = useRef<(THREE.Group | null)[]>([]);
  const telegraphRefs = useRef<(THREE.Mesh | null)[]>([]);
  const hpBarRefs = useRef<(THREE.Mesh | null)[]>([]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const enemies = useGameStore.getState().runtime.enemies;

    enemies.forEach((enemy, idx) => {
      const root = groupRefs.current[idx];
      const alive = aliveRefs.current[idx];
      const goo = gooRefs.current[idx];
      const tele = telegraphRefs.current[idx];
      const hpBar = hpBarRefs.current[idx];
      if (!root) return;

      if (enemy.cleaned) {
        root.visible = false;
        return;
      }

      root.visible = true;
      root.position.set(enemy.x, 0, enemy.z);

      if (alive) {
        alive.visible = !enemy.defeated;
        if (!enemy.defeated) {
          alive.rotation.y = enemy.facing;
          const hop = Math.abs(Math.sin(t * 5 + idx)) * 0.08;
          alive.position.y = hop;
          const flashScale = enemy.hitFlash > 0 ? 1.18 : 1;
          alive.scale.setScalar(flashScale);
        }
      }

      if (tele) {
        tele.visible = !enemy.defeated && enemy.attackWindup > 0;
        if (tele.visible) {
          const pulse = 0.75 + Math.sin(t * 28) * 0.15;
          tele.scale.set(pulse, pulse, 1);
        }
      }

      if (hpBar && !enemy.defeated) {
        const ratio = Math.max(0.01, enemy.hp / enemy.maxHp);
        hpBar.scale.x = ratio;
        hpBar.position.x = -(1 - ratio) * 0.3;
      }

      if (goo) {
        goo.visible = enemy.defeated && !enemy.cleaned;
        if (goo.visible) {
          goo.rotation.y = t * 0.4 + idx;
          goo.position.y = Math.sin(t * 3 + idx) * 0.02;
        }
      }
    });
  });

  return (
    <group>
      {enemiesMeta.map((meta, idx) => {
        const isBoko = meta.kind === 'bokoblin';
        const bodyColor = isBoko ? '#ef4444' : '#4ade80';
        const scale = isBoko ? 1.18 : 0.92;

        return (
          <group
            key={meta.id}
            ref={(el) => {
              groupRefs.current[idx] = el;
            }}
            position={[meta.x, 0, meta.z]}
          >
            {/* 攻击前摇红圈预警 */}
            <mesh
              ref={(el) => {
                telegraphRefs.current[idx] = el;
              }}
              visible={false}
              position={[0, 0.04, 0]}
              rotation={[-Math.PI / 2, 0, 0]}
            >
              <ringGeometry args={[0.55, 0.72, 24]} />
              <meshBasicMaterial color="#ef4444" transparent opacity={0.85} side={THREE.DoubleSide} />
            </mesh>

            {/* 存活怪物黏土体 */}
            <group
              ref={(el) => {
                aliveRefs.current[idx] = el;
              }}
              scale={scale}
            >
              {/* 血条 */}
              <group position={[0, 1.12, 0]}>
                <mesh>
                  <boxGeometry args={[0.64, 0.09, 0.04]} />
                  <meshBasicMaterial color="#0f172a" />
                </mesh>
                <mesh
                  ref={(el) => {
                    hpBarRefs.current[idx] = el;
                  }}
                  position={[0, 0, 0.025]}
                >
                  <boxGeometry args={[0.58, 0.05, 0.02]} />
                  <meshBasicMaterial color={isBoko ? '#fb7185' : '#22c55e'} />
                </mesh>
              </group>

              {/* 身体 */}
              <mesh position={[0, 0.34, 0]} castShadow receiveShadow>
                <sphereGeometry args={[0.28, 16, 14]} />
                <meshPhysicalMaterial color={bodyColor} roughness={0.5} clearcoat={0.22} />
              </mesh>
              {/* 头部 */}
              <mesh position={[0, 0.66, 0.03]} castShadow>
                <sphereGeometry args={[0.23, 16, 14]} />
                <meshPhysicalMaterial color={bodyColor} roughness={0.48} clearcoat={0.22} />
              </mesh>
              {/* 尖耳朵 */}
              <mesh position={[-0.24, 0.68, 0]} rotation={[0, 0, 0.8]} castShadow>
                <coneGeometry args={[0.07, 0.22, 8]} />
                <meshPhysicalMaterial color={bodyColor} roughness={0.5} />
              </mesh>
              <mesh position={[0.24, 0.68, 0]} rotation={[0, 0, -0.8]} castShadow>
                <coneGeometry args={[0.07, 0.22, 8]} />
                <meshPhysicalMaterial color={bodyColor} roughness={0.5} />
              </mesh>

              {/* 波克布林独角 */}
              {isBoko && (
                <mesh position={[0, 0.9, 0.05]} rotation={[0.3, 0, 0]} castShadow>
                  <coneGeometry args={[0.06, 0.22, 8]} />
                  <meshPhysicalMaterial color="#fef3c7" roughness={0.4} />
                </mesh>
              )}

              {/* 眼睛 */}
              <mesh position={[-0.08, 0.68, 0.22]}>
                <sphereGeometry args={[0.04, 8, 8]} />
                <meshStandardMaterial
                  color="#fef08a"
                  emissive="#facc15"
                  emissiveIntensity={0.45}
                />
              </mesh>
              <mesh position={[0.08, 0.68, 0.22]}>
                <sphereGeometry args={[0.04, 8, 8]} />
                <meshStandardMaterial
                  color="#fef08a"
                  emissive="#facc15"
                  emissiveIntensity={0.45}
                />
              </mesh>

              {/* 武器：木棒或短匕首 */}
              <mesh position={[0.26, 0.42, 0.18]} rotation={[0.8, 0, -0.2]} castShadow>
                <cylinderGeometry args={[isBoko ? 0.06 : 0.03, 0.03, isBoko ? 0.55 : 0.38, 8]} />
                <meshPhysicalMaterial color={isBoko ? '#78350f' : '#94a3b8'} roughness={0.55} />
              </mesh>
            </group>

            {/* 击败后变成紫色黏液残骸 + 小骷髅，提示用拖把清扫！ */}
            <group
              ref={(el) => {
                gooRefs.current[idx] = el;
              }}
              visible={false}
            >
              <mesh position={[0, 0.04, 0]} scale={[1, 0.16, 1]} receiveShadow>
                <sphereGeometry args={[0.42, 16, 10]} />
                <meshPhysicalMaterial
                  color="#a855f7"
                  roughness={0.3}
                  clearcoat={0.55}
                  emissive="#9333ea"
                  emissiveIntensity={0.28}
                />
              </mesh>
              <mesh position={[0, 0.14, 0]} castShadow>
                <sphereGeometry args={[0.14, 12, 10]} />
                <meshPhysicalMaterial color="#f8fafc" roughness={0.5} />
              </mesh>
              <mesh position={[-0.04, 0.16, 0.12]}>
                <sphereGeometry args={[0.025, 8, 8]} />
                <meshStandardMaterial color="#1e293b" />
              </mesh>
              <mesh position={[0.04, 0.16, 0.12]}>
                <sphereGeometry args={[0.025, 8, 8]} />
                <meshStandardMaterial color="#1e293b" />
              </mesh>
            </group>
          </group>
        );
      })}
    </group>
  );
};
