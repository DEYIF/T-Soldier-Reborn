import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../game/store';

export const PlayerClay: React.FC = () => {
  const skin = useGameStore((s) => s.skin);
  const weapon = useGameStore((s) => s.weapon);

  const rootRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const leftFootRef = useRef<THREE.Mesh>(null);
  const rightFootRef = useRef<THREE.Mesh>(null);
  const weaponArmRef = useRef<THREE.Group>(null);
  const slashArcRef = useRef<THREE.Mesh>(null);
  const spearBeamRef = useRef<THREE.Mesh>(null);
  const mopWaveRef = useRef<THREE.Mesh>(null);
  const healRingRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const rt = useGameStore.getState().runtime;
    if (!rootRef.current || !bodyRef.current) return;

    rootRef.current.position.set(rt.playerX, 0, rt.playerZ);
    rootRef.current.rotation.y = rt.playerFacing;

    // 翻滚俯冲旋转 & Q弹挤压
    if (rt.rollTimer > 0) {
      const p = 1 - rt.rollTimer / 0.26;
      bodyRef.current.rotation.x = p * Math.PI * 2;
      bodyRef.current.position.y = Math.sin(p * Math.PI) * 0.35;
      bodyRef.current.scale.set(1.12, 0.84, 1.12);
    } else {
      bodyRef.current.rotation.x = THREE.MathUtils.lerp(bodyRef.current.rotation.x, 0, 0.25);
      const bob = rt.isMoving ? Math.abs(Math.sin(rt.walkCycle)) * 0.11 : Math.sin(t * 2.5) * 0.025;
      bodyRef.current.position.y = bob;
      const squashY = rt.isMoving ? 1 + Math.sin(rt.walkCycle * 2) * 0.06 : 1;
      const squashXZ = 1 / Math.sqrt(squashY);
      bodyRef.current.scale.set(squashXZ, squashY, squashXZ);
    }

    // 小短腿摆动
    if (leftFootRef.current && rightFootRef.current) {
      const swing = rt.isMoving ? Math.sin(rt.walkCycle) * 0.18 : 0;
      leftFootRef.current.position.z = swing;
      rightFootRef.current.position.z = -swing;
    }

    // 武器挥砍/突刺/扫地动画与特效
    if (weaponArmRef.current) {
      if (rt.attackTimer > 0) {
        const p = 1 - rt.attackTimer / rt.attackDuration;
        if (rt.attackWeapon === 'sword') {
          const dir = rt.attackCombo % 2 === 0 ? 1 : -1;
          weaponArmRef.current.rotation.y = dir * (-1.3 + p * 2.6);
          weaponArmRef.current.position.z = 0.16;
        } else if (rt.attackWeapon === 'spear') {
          const thrust = Math.sin(p * Math.PI) * 0.55;
          weaponArmRef.current.rotation.y = 0;
          weaponArmRef.current.position.z = thrust;
        } else {
          weaponArmRef.current.rotation.y = Math.sin(p * Math.PI * 2) * 1.1;
          weaponArmRef.current.position.z = 0.22;
        }
      } else {
        weaponArmRef.current.rotation.y = THREE.MathUtils.lerp(weaponArmRef.current.rotation.y, 0, 0.22);
        weaponArmRef.current.position.z = THREE.MathUtils.lerp(weaponArmRef.current.position.z, 0, 0.22);
      }
    }

    if (slashArcRef.current) {
      const active = rt.attackTimer > 0 && rt.attackWeapon === 'sword';
      slashArcRef.current.visible = active;
      if (active) {
        const p = 1 - rt.attackTimer / rt.attackDuration;
        slashArcRef.current.scale.setScalar(0.85 + p * 0.35);
      }
    }

    if (spearBeamRef.current) {
      const active = rt.attackTimer > 0 && rt.attackWeapon === 'spear';
      spearBeamRef.current.visible = active;
      if (active) {
        const p = 1 - rt.attackTimer / rt.attackDuration;
        spearBeamRef.current.scale.set(1, 1, 0.5 + Math.sin(p * Math.PI) * 1.2);
      }
    }

    if (mopWaveRef.current) {
      const active = rt.attackTimer > 0 && rt.attackWeapon === 'mop';
      mopWaveRef.current.visible = active;
      if (active) {
        const p = 1 - rt.attackTimer / rt.attackDuration;
        mopWaveRef.current.scale.setScalar(0.6 + p * 0.9);
      }
    }

    if (healRingRef.current) {
      healRingRef.current.visible = rt.healFlash > 0;
      if (rt.healFlash > 0) {
        const s = 1 + (0.55 - rt.healFlash) * 1.4;
        healRingRef.current.scale.set(s, 1, s);
      }
    }

    // 受伤无敌帧闪烁
    bodyRef.current.visible =
      rt.invulnTimer <= 0 || rt.rollTimer > 0 || Math.floor(t * 24) % 2 === 0;
  });

  const isTSoldier = skin === 'tsoldier';
  const tunicColor = isTSoldier ? '#22c55e' : '#334155';
  const accentColor = isTSoldier ? '#15803d' : '#cbd5e1';

  return (
    <group ref={rootRef}>
      <group ref={bodyRef}>
        {/* 脚丫 */}
        <mesh ref={leftFootRef} position={[-0.12, 0.09, 0]} castShadow>
          <sphereGeometry args={[0.1, 12, 10]} />
          <meshPhysicalMaterial color="#78350f" roughness={0.6} />
        </mesh>
        <mesh ref={rightFootRef} position={[0.12, 0.09, 0]} castShadow>
          <sphereGeometry args={[0.1, 12, 10]} />
          <meshPhysicalMaterial color="#78350f" roughness={0.6} />
        </mesh>

        {/* Q版胖身体 */}
        <mesh position={[0, 0.34, 0]} castShadow receiveShadow>
          <capsuleGeometry args={[0.2, 0.18, 6, 14]} />
          <meshPhysicalMaterial color={tunicColor} roughness={0.48} clearcoat={0.22} />
        </mesh>
        {/* 腰带 / 猎魔人肩带 */}
        <mesh position={[0, 0.27, 0]}>
          <cylinderGeometry args={[0.215, 0.215, 0.07, 14]} />
          <meshPhysicalMaterial color={isTSoldier ? '#92400e' : '#1e293b'} roughness={0.55} />
        </mesh>
        {!isTSoldier && (
          <mesh position={[0, 0.37, 0.19]}>
            <octahedronGeometry args={[0.05, 0]} />
            <meshStandardMaterial color="#38bdf8" emissive="#0ea5e9" emissiveIntensity={0.9} />
          </mesh>
        )}

        {/* 大圆头 */}
        <mesh position={[0, 0.72, 0]} castShadow>
          <sphereGeometry args={[0.26, 20, 18]} />
          <meshPhysicalMaterial color="#fde0c6" roughness={0.46} clearcoat={0.2} />
        </mesh>

        {/* 纽扣大眼睛 & 腮红 */}
        <mesh position={[-0.085, 0.72, 0.225]}>
          <sphereGeometry args={[0.036, 10, 10]} />
          <meshStandardMaterial color="#0f172a" roughness={0.2} />
        </mesh>
        <mesh position={[0.085, 0.72, 0.225]}>
          <sphereGeometry args={[0.036, 10, 10]} />
          <meshStandardMaterial color="#0f172a" roughness={0.2} />
        </mesh>
        <mesh position={[-0.15, 0.66, 0.19]}>
          <sphereGeometry args={[0.032, 8, 8]} />
          <meshStandardMaterial color="#fda4af" roughness={0.7} />
        </mesh>
        <mesh position={[0.15, 0.66, 0.19]}>
          <sphereGeometry args={[0.032, 8, 8]} />
          <meshStandardMaterial color="#fda4af" roughness={0.7} />
        </mesh>

        {/* 皮肤专属发型/帽子 */}
        {isTSoldier ? (
          <group position={[0, 0.88, -0.04]} rotation={[-0.38, 0, 0]}>
            <mesh position={[0, 0.14, 0]} castShadow>
              <coneGeometry args={[0.25, 0.44, 16]} />
              <meshPhysicalMaterial color="#16a34a" roughness={0.5} clearcoat={0.2} />
            </mesh>
            <mesh position={[0, -0.03, 0.04]}>
              <torusGeometry args={[0.23, 0.045, 8, 18]} />
              <meshPhysicalMaterial color="#facc15" roughness={0.45} />
            </mesh>
          </group>
        ) : (
          <group>
            {/* 杰洛特白发 */}
            <mesh position={[0, 0.79, -0.05]} castShadow>
              <sphereGeometry args={[0.275, 18, 14]} />
              <meshPhysicalMaterial color="#e2e8f0" roughness={0.42} clearcoat={0.25} />
            </mesh>
            <mesh position={[-0.2, 0.68, -0.08]} castShadow>
              <capsuleGeometry args={[0.07, 0.16, 4, 8]} />
              <meshPhysicalMaterial color="#f1f5f9" roughness={0.42} />
            </mesh>
            <mesh position={[0.2, 0.68, -0.08]} castShadow>
              <capsuleGeometry args={[0.07, 0.16, 4, 8]} />
              <meshPhysicalMaterial color="#f1f5f9" roughness={0.42} />
            </mesh>
          </group>
        )}

        {/* 左手 & 背部装饰 */}
        <mesh position={[-0.24, 0.36, 0.04]} castShadow>
          <sphereGeometry args={[0.075, 10, 10]} />
          <meshPhysicalMaterial color="#fde0c6" roughness={0.48} />
        </mesh>
        <mesh position={[0, 0.38, -0.22]} castShadow>
          <boxGeometry args={[0.28, 0.32, 0.06]} />
          <meshPhysicalMaterial color={accentColor} roughness={0.5} />
        </mesh>

        {/* 右手武器组 */}
        <group ref={weaponArmRef} position={[0.25, 0.38, 0.08]}>
          <mesh castShadow>
            <sphereGeometry args={[0.075, 10, 10]} />
            <meshPhysicalMaterial color="#fde0c6" roughness={0.48} />
          </mesh>

          {weapon === 'sword' && (
            <group position={[0, 0.06, 0.22]} rotation={[Math.PI * 0.38, 0, 0]}>
              <mesh position={[0, -0.1, 0]}>
                <cylinderGeometry args={[0.03, 0.03, 0.18, 8]} />
                <meshStandardMaterial color="#1d4ed8" />
              </mesh>
              <mesh position={[0, 0, 0]}>
                <boxGeometry args={[0.22, 0.05, 0.06]} />
                <meshStandardMaterial color="#fbbf24" metalness={0.4} roughness={0.3} />
              </mesh>
              <mesh position={[0, 0.28, 0]} castShadow>
                <boxGeometry args={[0.08, 0.52, 0.03]} />
                <meshStandardMaterial
                  color="#e0f2fe"
                  metalness={0.45}
                  roughness={0.2}
                  emissive="#38bdf8"
                  emissiveIntensity={0.2}
                />
              </mesh>
            </group>
          )}

          {weapon === 'spear' && (
            <group position={[0, 0.05, 0.45]} rotation={[Math.PI * 0.5, 0, 0]}>
              <mesh position={[0, 0, 0]} castShadow>
                <cylinderGeometry args={[0.035, 0.035, 1.15, 10]} />
                <meshPhysicalMaterial color="#1e3a8a" roughness={0.4} />
              </mesh>
              <mesh position={[0, 0.68, 0]} castShadow>
                <coneGeometry args={[0.09, 0.32, 8]} />
                <meshStandardMaterial
                  color="#38bdf8"
                  emissive="#0ea5e9"
                  emissiveIntensity={1.2}
                />
              </mesh>
            </group>
          )}

          {weapon === 'mop' && (
            <group position={[0, 0.04, 0.3]} rotation={[Math.PI * 0.42, 0, 0]}>
              <mesh position={[0, 0, 0]} castShadow>
                <cylinderGeometry args={[0.035, 0.035, 0.85, 8]} />
                <meshPhysicalMaterial color="#d97706" roughness={0.5} />
              </mesh>
              <mesh position={[0, 0.44, 0]} castShadow>
                <cylinderGeometry args={[0.16, 0.21, 0.2, 12]} />
                <meshPhysicalMaterial color="#f8fafc" roughness={0.55} />
              </mesh>
            </group>
          )}
        </group>
      </group>

      {/* 攻击弧光特效 */}
      <mesh
        ref={slashArcRef}
        visible={false}
        position={[0, 0.45, 0.55]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <ringGeometry args={[0.55, 1.25, 24, 1, -Math.PI * 0.85, Math.PI * 0.7]} />
        <meshBasicMaterial color="#fde047" transparent opacity={0.78} side={THREE.DoubleSide} />
      </mesh>

      <mesh
        ref={spearBeamRef}
        visible={false}
        position={[0.2, 0.45, 1.45]}
        rotation={[Math.PI / 2, 0, 0]}
      >
        <cylinderGeometry args={[0.12, 0.04, 2.2, 12]} />
        <meshBasicMaterial color="#38bdf8" transparent opacity={0.75} />
      </mesh>

      <mesh
        ref={mopWaveRef}
        visible={false}
        position={[0, 0.16, 0.65]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <circleGeometry args={[1.15, 24]} />
        <meshBasicMaterial color="#a5f3fc" transparent opacity={0.55} side={THREE.DoubleSide} />
      </mesh>

      <mesh
        ref={healRingRef}
        visible={false}
        position={[0, 0.12, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <ringGeometry args={[0.45, 0.72, 24]} />
        <meshBasicMaterial color="#4ade80" transparent opacity={0.85} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
};
