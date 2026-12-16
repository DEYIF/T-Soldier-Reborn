import React, { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';
import { angleDiff, lerpAngle, moveWithSlide } from '../game/collision';
import { sound } from '../game/audio';
import {
  revealFogAround,
  spawnParticles,
  spawnPopup,
  useGameStore,
} from '../game/store';
import type { InputState } from '../game/useInputController';
import { LEVEL_THEMES } from '../levels/themes';
import { TileMap3D } from './TileMap3D';
import { FogOfWar3D } from './FogOfWar3D';
import { PlayerClay } from './PlayerClay';
import { EnemyClay } from './EnemyClay';
import { VfxLayer } from './VfxLayer';

interface GameWorldProps {
  keysRef: React.MutableRefObject<InputState>;
}

const GROUND_PLANE = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const RAY_HIT = new THREE.Vector3();

export const GameWorld: React.FC<GameWorldProps> = ({ keysRef }) => {
  const parsedLevel = useGameStore((s) => s.parsedLevel);
  const phase = useGameStore((s) => s.phase);
  const theme = LEVEL_THEMES[parsedLevel.def.theme];

  const { camera, pointer, raycaster } = useThree();
  const camTargetRef = useRef(new THREE.Vector3(parsedLevel.spawn.x, 0, parsedLevel.spawn.z));
  const lastMouseRef = useRef({ x: 0, y: 0 });

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const state = useGameStore.getState();
    const rt = state.runtime;
    const parsed = state.parsedLevel;

    // 标题页自动缓慢围绕箱庭巡航展示
    if (state.phase === 'title') {
      const cx = (parsed.cols - 1) / 2;
      const cz = (parsed.rows - 1) / 2;
      const t = performance.now() * 0.00028;
      const camX = cx + Math.sin(t) * 3.2;
      const camZ = cz + 11.5 + Math.cos(t) * 1.4;
      camera.position.lerp(new THREE.Vector3(camX, 11.2, camZ), 0.05);
      camera.lookAt(cx, 0.2, cz);
      return;
    }

    if (state.phase !== 'playing' || state.activeDialogue) {
      // 依然保持平滑跟焦
      const desired = new THREE.Vector3(rt.playerX, 0, rt.playerZ);
      camTargetRef.current.lerp(desired, 0.12);
      camera.position.lerp(
        new THREE.Vector3(camTargetRef.current.x, 9.8, camTargetRef.current.z + 8.6),
        0.12
      );
      camera.lookAt(camTargetRef.current.x, 0.3, camTargetRef.current.z);
      return;
    }

    // 打击顿帧
    if (rt.hitstopTimer > 0) {
      rt.hitstopTimer = Math.max(0, rt.hitstopTimer - dt);
      return;
    }

    rt.elapsedTime += dt;
    rt.invulnTimer = Math.max(0, rt.invulnTimer - dt);
    rt.rollCooldown = Math.max(0, rt.rollCooldown - dt);
    rt.healFlash = Math.max(0, rt.healFlash - dt);
    rt.shakeTrauma = Math.max(0, rt.shakeTrauma - dt * 2.6);

    // 精力自然恢复
    if (rt.rollTimer <= 0 && state.stamina < state.maxStamina) {
      state.setStamina(state.stamina + 20 * dt);
    }

    // 鼠标地面射线瞄准检测
    if (
      Math.abs(pointer.x - lastMouseRef.current.x) > 0.004 ||
      Math.abs(pointer.y - lastMouseRef.current.y) > 0.004
    ) {
      lastMouseRef.current = { x: pointer.x, y: pointer.y };
      rt.useMouseAim = true;
    }
    if (rt.useMouseAim) {
      raycaster.setFromCamera(pointer, camera);
      if (raycaster.ray.intersectPlane(GROUND_PLANE, RAY_HIT)) {
        rt.aimWorldX = RAY_HIT.x;
        rt.aimWorldZ = RAY_HIT.z;
      }
    }

    // 1. 玩家移动与翻滚
    const k = keysRef.current;
    if (rt.rollTimer > 0) {
      rt.rollTimer = Math.max(0, rt.rollTimer - dt);
      const rollSpeed = 8.4;
      const next = moveWithSlide(
        rt.playerX,
        rt.playerZ,
        rt.rollDirX * rollSpeed * dt,
        rt.rollDirZ * rollSpeed * dt,
        0.32,
        parsed
      );
      rt.playerX = next.x;
      rt.playerZ = next.z;
      rt.isMoving = true;
    } else {
      let mx = (k.d ? 1 : 0) - (k.a ? 1 : 0);
      let mz = (k.s ? 1 : 0) - (k.w ? 1 : 0);
      const mLen = Math.hypot(mx, mz);
      if (mLen > 0) {
        mx /= mLen;
        mz /= mLen;
        const moveSpeed = 4.5;
        const next = moveWithSlide(
          rt.playerX,
          rt.playerZ,
          mx * moveSpeed * dt,
          mz * moveSpeed * dt,
          0.32,
          parsed
        );
        rt.playerX = next.x;
        rt.playerZ = next.z;
        rt.isMoving = true;
        rt.walkCycle += dt * 15;
      } else {
        rt.isMoving = false;
      }

      // 朝向：方向键优先 -> 鼠标瞄准 -> 移动方向
      const ax = (k.right ? 1 : 0) - (k.left ? 1 : 0);
      const az = (k.down ? 1 : 0) - (k.up ? 1 : 0);
      if (ax !== 0 || az !== 0) {
        rt.playerFacing = lerpAngle(rt.playerFacing, Math.atan2(ax, az), 0.35);
      } else if (rt.useMouseAim) {
        const dx = rt.aimWorldX - rt.playerX;
        const dz = rt.aimWorldZ - rt.playerZ;
        if (dx * dx + dz * dz > 0.04) {
          rt.playerFacing = lerpAngle(rt.playerFacing, Math.atan2(dx, dz), 0.28);
        }
      } else if (mLen > 0) {
        rt.playerFacing = lerpAngle(rt.playerFacing, Math.atan2(mx, mz), 0.28);
      }
    }

    revealFogAround(rt, parsed, rt.playerX, rt.playerZ);

    // 2. 自动拾取拖把（靠近即获得更爽快）+ 附近互动提示检测
    if (parsed.mopPos && !rt.mopPicked) {
      const dm = Math.hypot(rt.playerX - parsed.mopPos.x, rt.playerZ - parsed.mopPos.z);
      if (dm < 0.72) {
        rt.mopPicked = true;
        sound.chestFanfare();
        spawnParticles(rt, parsed.mopPos.x, 0.7, parsed.mopPos.z, '#facc15', 18, 3.5, 0.1);
        state.unlockWeapon('mop');
        state.showToast('拾取了【3 号武器 · 清洁拖把】！可以清扫怪物残骸啦');
      }
    }

    let nearby: ReturnType<typeof useGameStore.getState>['nearbyPrompt'] = null;
    if (parsed.chestPos && !rt.chestOpened) {
      if (Math.hypot(rt.playerX - parsed.chestPos.x, rt.playerZ - parsed.chestPos.z) < 1.35) {
        nearby = { kind: 'chest', label: '按 E 开启宝箱', x: parsed.chestPos.x, z: parsed.chestPos.z };
      }
    }
    if (!nearby && parsed.mopPos && !rt.mopPicked) {
      if (Math.hypot(rt.playerX - parsed.mopPos.x, rt.playerZ - parsed.mopPos.z) < 1.35) {
        nearby = { kind: 'mop', label: '按 E 拾取拖把', x: parsed.mopPos.x, z: parsed.mopPos.z };
      }
    }
    if (!nearby && parsed.marinePos) {
      if (Math.hypot(rt.playerX - parsed.marinePos.x, rt.playerZ - parsed.marinePos.z) < 1.55) {
        nearby = { kind: 'marine', label: '按 E 与马琳公主对话', x: parsed.marinePos.x, z: parsed.marinePos.z };
      }
    }
    if (!nearby) {
      for (const sc of parsed.signCoords) {
        if (Math.hypot(rt.playerX - sc.x, rt.playerZ - sc.z) < 1.35) {
          nearby = { kind: 'sign', label: '按 E 查看路牌', x: sc.x, z: sc.z, key: sc.key };
          break;
        }
      }
    }
    state.setNearbyPrompt(nearby);

    // 3. 玩家攻击命中判定
    let countsDirty = false;
    if (rt.attackTimer > 0) {
      rt.attackTimer = Math.max(0, rt.attackTimer - dt);
      const progress = 1 - rt.attackTimer / rt.attackDuration;

      if (progress >= 0.22 && progress <= 0.78) {
        const w = rt.attackWeapon;
        const range = w === 'spear' ? 2.75 : w === 'mop' ? 1.85 : 1.65;
        const halfCone = w === 'spear' ? 0.42 : w === 'mop' ? 1.35 : 1.05;
        const damage = w === 'spear' ? 70 : w === 'mop' ? 20 : rt.attackCombo === 2 ? 65 : 45;

        for (const enemy of rt.enemies) {
          if (enemy.cleaned || rt.attackHasHit.has(enemy.id)) continue;

          const dx = enemy.x - rt.playerX;
          const dz = enemy.z - rt.playerZ;
          const dist = Math.hypot(dx, dz);
          if (dist > range) continue;

          const dirAngle = Math.atan2(dx, dz);
          if (dist > 0.45 && Math.abs(angleDiff(rt.playerFacing, dirAngle)) > halfCone) continue;

          if (enemy.defeated) {
            // 拖把专属清扫机制！
            if (w === 'mop') {
              rt.attackHasHit.add(enemy.id);
              enemy.cleaned = true;
              countsDirty = true;
              sound.cleanPop();
              spawnParticles(rt, enemy.x, 0.25, enemy.z, '#a5f3fc', 16, 3.6, 0.11);
              spawnPopup(rt, enemy.x, 1.0, enemy.z, '已清扫! +25精力', '#67e8f9');
              state.setStamina(state.stamina + 25);
              if (state.hp < state.maxHp && rt.enemies.filter((e) => e.cleaned).length % 2 === 0) {
                state.setHp(state.hp + 1);
                spawnPopup(rt, rt.playerX, 1.35, rt.playerZ, '+1 ♥', '#4ade80');
              }
            }
            continue;
          }

          // 命中活体怪物
          rt.attackHasHit.add(enemy.id);
          enemy.hp = Math.max(0, enemy.hp - damage);
          enemy.hitFlash = 0.16;
          sound.enemyHit();
          rt.hitstopTimer = 0.042;
          rt.shakeTrauma = Math.min(1, rt.shakeTrauma + (w === 'spear' ? 0.35 : 0.25));

          // 击退
          const kb = w === 'mop' ? 0.65 : w === 'spear' ? 0.45 : 0.38;
          if (dist > 0.01) {
            const pushed = moveWithSlide(
              enemy.x,
              enemy.z,
              (dx / dist) * kb,
              (dz / dist) * kb,
              0.3,
              parsed
            );
            enemy.x = pushed.x;
            enemy.z = pushed.z;
          }

          spawnParticles(
            rt,
            enemy.x,
            0.55,
            enemy.z,
            w === 'spear' ? '#38bdf8' : '#fde047',
            12,
            3.8,
            0.09
          );
          spawnPopup(rt, enemy.x, 1.15, enemy.z, `-${damage}`, '#fde047');

          if (enemy.hp <= 0) {
            enemy.defeated = true;
            enemy.attackWindup = 0;
            countsDirty = true;
            spawnParticles(rt, enemy.x, 0.4, enemy.z, '#c084fc', 16, 4.0, 0.11);
            spawnPopup(rt, enemy.x, 1.3, enemy.z, '需用拖把清扫!', '#e879f9');
          }
        }
      }
    }

    // 4. 敌人 AI 与攻击逻辑
    for (const enemy of rt.enemies) {
      if (enemy.defeated) continue;
      enemy.hitFlash = Math.max(0, enemy.hitFlash - dt);
      enemy.attackCooldown = Math.max(0, enemy.attackCooldown - dt);

      const dx = rt.playerX - enemy.x;
      const dz = rt.playerZ - enemy.z;
      const dist = Math.hypot(dx, dz);
      const tx = Math.max(0, Math.min(parsed.cols - 1, Math.round(enemy.x)));
      const tz = Math.max(0, Math.min(parsed.rows - 1, Math.round(enemy.z)));
      const isVisible = !parsed.def.fogOfWar || rt.revealed[tz]?.[tx];

      if (enemy.attackWindup > 0) {
        enemy.attackWindup -= dt;
        if (enemy.attackWindup <= 0) {
          enemy.attackCooldown = enemy.kind === 'bokoblin' ? 1.45 : 1.15;
          if (dist < 1.15 && rt.invulnTimer <= 0) {
            rt.invulnTimer = 0.85;
            rt.damageTaken += 1;
            rt.shakeTrauma = Math.min(1, rt.shakeTrauma + 0.55);
            sound.playerHurt();
            spawnParticles(rt, rt.playerX, 0.6, rt.playerZ, '#ef4444', 12, 3.4, 0.09);
            spawnPopup(rt, rt.playerX, 1.35, rt.playerZ, '-1 ♥', '#f87171');
            state.setHp(state.hp - 1);
          }
        }
        continue;
      }

      if (isVisible && dist < 4.6) {
        enemy.facing = lerpAngle(enemy.facing, Math.atan2(dx, dz), 0.14);
        if (dist < 0.95 && enemy.attackCooldown <= 0) {
          enemy.attackWindup = enemy.kind === 'bokoblin' ? 0.52 : 0.38;
        } else if (dist > 0.72) {
          const spd = enemy.kind === 'bokoblin' ? 1.75 : 2.15;
          const step = moveWithSlide(
            enemy.x,
            enemy.z,
            (dx / dist) * spd * dt,
            (dz / dist) * spd * dt,
            0.3,
            parsed
          );
          enemy.x = step.x;
          enemy.z = step.z;
        }
      } else {
        // 轻松小范围巡逻
        enemy.patrolAngle += dt * 0.9;
        const targetX = enemy.homeX + Math.cos(enemy.patrolAngle) * enemy.patrolRadius;
        const targetZ = enemy.homeZ + Math.sin(enemy.patrolAngle) * enemy.patrolRadius;
        const pdx = targetX - enemy.x;
        const pdz = targetZ - enemy.z;
        const pdist = Math.hypot(pdx, pdz);
        if (pdist > 0.1) {
          enemy.facing = lerpAngle(enemy.facing, Math.atan2(pdx, pdz), 0.08);
          const step = moveWithSlide(
            enemy.x,
            enemy.z,
            (pdx / pdist) * 0.85 * dt,
            (pdz / pdist) * 0.85 * dt,
            0.3,
            parsed
          );
          enemy.x = step.x;
          enemy.z = step.z;
        }
      }
    }

    if (countsDirty) {
      state.syncEnemyCounts();
    }

    // 5. 平滑俯视微缩相机跟随 + 打击震动
    const desiredTarget = new THREE.Vector3(rt.playerX, 0, rt.playerZ);
    camTargetRef.current.lerp(desiredTarget, 0.12);
    const shakeAmt = rt.shakeTrauma * rt.shakeTrauma * 0.22;
    const sx = (Math.random() - 0.5) * shakeAmt;
    const sz = (Math.random() - 0.5) * shakeAmt;

    camera.position.lerp(
      new THREE.Vector3(camTargetRef.current.x + sx, 9.8, camTargetRef.current.z + 8.6 + sz),
      0.16
    );
    camera.lookAt(camTargetRef.current.x + sx * 0.5, 0.3, camTargetRef.current.z + sz * 0.5);
  });

  return (
    <>
      <color attach="background" args={[theme.background]} />
      <fog attach="fog" args={[theme.fogColor, 20, 38]} />

      <ambientLight color={theme.ambientColor} intensity={theme.ambientIntensity} />
      <hemisphereLight
        color={theme.hemiSky}
        groundColor={theme.hemiGround}
        intensity={theme.hemiIntensity}
      />
      <directionalLight
        castShadow
        color={theme.sunColor}
        intensity={theme.sunIntensity}
        position={[
          (parsedLevel.cols - 1) / 2 + theme.sunPosition[0],
          theme.sunPosition[1],
          (parsedLevel.rows - 1) / 2 + theme.sunPosition[2],
        ]}
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={1}
        shadow-camera-far={55}
        shadow-camera-left={-14}
        shadow-camera-right={14}
        shadow-camera-top={14}
        shadow-camera-bottom={-14}
        shadow-bias={-0.0005}
      />

      <TileMap3D />
      <PlayerClay />
      <EnemyClay />
      <FogOfWar3D />
      <VfxLayer />

      {phase !== 'gameover' && (
        <EffectComposer multisampling={0}>
          <Bloom mipmapBlur luminanceThreshold={0.95} intensity={0.45} />
          <Vignette eskil={false} offset={0.22} darkness={0.42} />
        </EffectComposer>
      )}
    </>
  );
};
