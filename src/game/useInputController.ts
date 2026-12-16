import { useEffect, useRef } from 'react';
import {
  revealFogAround,
  spawnParticles,
  spawnPopup,
  useGameStore,
} from './store';
import { sound } from './audio';

export interface InputState {
  w: boolean;
  a: boolean;
  s: boolean;
  d: boolean;
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
}

export function useInputController() {
  const keysRef = useRef<InputState>({
    w: false,
    a: false,
    s: false,
    d: false,
    up: false,
    down: false,
    left: false,
    right: false,
  });

  useEffect(() => {
    const triggerInteract = () => {
      const state = useGameStore.getState();
      if (state.phase !== 'playing') return;

      if (state.activeDialogue) {
        state.advanceDialogue();
        return;
      }

      const prompt = state.nearbyPrompt;
      if (!prompt) return;

      const rt = state.runtime;
      const parsed = state.parsedLevel;

      if (prompt.kind === 'chest' && !rt.chestOpened) {
        rt.chestOpened = true;
        sound.chestFanfare();
        spawnParticles(rt, prompt.x, 0.7, prompt.z, '#38bdf8', 22, 4.2, 0.11);
        state.unlockWeapon('spear');
        state.showDialogue({
          speaker: '宝箱发现！',
          lines: [
            '你打开了古老的木宝箱，获得了【古代兵装枪（Blue Spear）】！',
            '按数字键 2 即可切换长矛：拥有超远距离穿透突刺，能够隔着深坑消灭对岸的哥布林！',
          ],
        });
      } else if (prompt.kind === 'mop' && !rt.mopPicked) {
        rt.mopPicked = true;
        sound.chestFanfare();
        spawnParticles(rt, prompt.x, 0.7, prompt.z, '#facc15', 18, 3.5, 0.1);
        state.unlockWeapon('mop');
        state.showDialogue({
          speaker: '神秘装备！',
          lines: [
            '你拾起了传说中的【清洁拖把（Hero’s Mop）】！',
            '按数字键 3 切换拖把，对准被击败怪物留下的紫色黏液挥舞，就能把战场扫干净并回复精力与生命！',
          ],
        });
      } else if (prompt.kind === 'sign' && prompt.key) {
        const content = parsed.def.signposts[prompt.key];
        if (content) {
          state.showDialogue({
            speaker: content.title,
            lines: content.lines,
          });
        }
      } else if (prompt.kind === 'marine') {
        const allDefeated = rt.enemies.every((e) => e.defeated);
        const allCleaned = rt.enemies.every((e) => e.cleaned);
        if (allDefeated && allCleaned) {
          state.showDialogue({
            speaker: '马琳公主',
            lines: parsed.def.marineDialogue.complete,
            onComplete: () => {
              state.triggerVictory();
            },
          });
        } else {
          const leftAlive = rt.enemies.filter((e) => !e.defeated).length;
          const leftMess = rt.enemies.filter((e) => e.defeated && !e.cleaned).length;
          state.showDialogue({
            speaker: '马琳公主',
            lines: [
              ...parsed.def.marineDialogue.incomplete,
              `（当前进度：还剩 ${leftAlive} 只怪物未击败，${leftMess} 处残骸尚未用拖把清扫）`,
            ],
          });
        }
      }
    };

    const triggerAttack = () => {
      const state = useGameStore.getState();
      if (state.phase !== 'playing') return;
      if (state.activeDialogue) {
        state.advanceDialogue();
        return;
      }
      const rt = state.runtime;
      if (rt.attackTimer > 0 || rt.rollTimer > 0) return;

      const w = state.weapon;
      rt.attackWeapon = w;
      rt.attackHasHit.clear();

      if (w === 'sword') {
        rt.attackDuration = 0.24;
        rt.attackTimer = 0.24;
        rt.attackCombo = (rt.attackCombo + 1) % 3;
        sound.swordSlash(rt.attackCombo);
      } else if (w === 'spear') {
        rt.attackDuration = 0.28;
        rt.attackTimer = 0.28;
        sound.spearThrust();
      } else {
        rt.attackDuration = 0.3;
        rt.attackTimer = 0.3;
        sound.mopSweep();
      }
    };

    const triggerRoll = () => {
      const state = useGameStore.getState();
      if (state.phase !== 'playing') return;
      if (state.activeDialogue) {
        state.advanceDialogue();
        return;
      }
      const rt = state.runtime;
      if (rt.rollTimer > 0 || rt.rollCooldown > 0) return;
      if (state.stamina < 22) {
        state.showToast('精力不足，无法翻滚！');
        return;
      }

      const k = keysRef.current;
      let dx = (k.d ? 1 : 0) - (k.a ? 1 : 0);
      let dz = (k.s ? 1 : 0) - (k.w ? 1 : 0);
      if (dx === 0 && dz === 0) {
        dx = Math.sin(rt.playerFacing);
        dz = Math.cos(rt.playerFacing);
      } else {
        const len = Math.hypot(dx, dz);
        dx /= len;
        dz /= len;
        rt.playerFacing = Math.atan2(dx, dz);
      }

      rt.rollDirX = dx;
      rt.rollDirZ = dz;
      rt.rollTimer = 0.26;
      rt.rollCooldown = 0.42;
      rt.invulnTimer = Math.max(rt.invulnTimer, 0.28);
      state.setStamina(state.stamina - 22);
      sound.dodgeRoll();
      spawnParticles(rt, rt.playerX, 0.15, rt.playerZ, '#f1f5f9', 8, 2.2, 0.08);
    };

    const triggerHeal = () => {
      const state = useGameStore.getState();
      if (state.phase !== 'playing' || state.activeDialogue) return;
      if (state.hp >= state.maxHp) {
        state.showToast('生命值已满！');
        return;
      }
      if (state.stamina < 35) {
        state.showToast('精力不足（需要 35 点精力）！');
        return;
      }
      state.setStamina(state.stamina - 35);
      state.setHp(state.hp + 1);
      state.runtime.healFlash = 0.55;
      sound.healChime();
      spawnParticles(state.runtime, state.runtime.playerX, 0.6, state.runtime.playerZ, '#4ade80', 14, 2.8, 0.09);
      spawnPopup(state.runtime, state.runtime.playerX, 1.3, state.runtime.playerZ, '+1 ♥', '#4ade80');
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      const state = useGameStore.getState();

      if (code === 'Escape') {
        if (state.activeDialogue) {
          state.advanceDialogue();
        } else {
          state.togglePause();
        }
        return;
      }

      if (code === 'KeyW') keysRef.current.w = true;
      if (code === 'KeyA') keysRef.current.a = true;
      if (code === 'KeyS') keysRef.current.s = true;
      if (code === 'KeyD') keysRef.current.d = true;
      if (code === 'ArrowUp') {
        keysRef.current.up = true;
        state.runtime.useMouseAim = false;
      }
      if (code === 'ArrowDown') {
        keysRef.current.down = true;
        state.runtime.useMouseAim = false;
      }
      if (code === 'ArrowLeft') {
        keysRef.current.left = true;
        state.runtime.useMouseAim = false;
      }
      if (code === 'ArrowRight') {
        keysRef.current.right = true;
        state.runtime.useMouseAim = false;
      }

      if (e.repeat) return;

      if (code === 'Digit1') state.setWeapon('sword');
      if (code === 'Digit2') state.setWeapon('spear');
      if (code === 'Digit3') state.setWeapon('mop');
      if (code === 'KeyF' || code === 'KeyJ') triggerAttack();
      if (code === 'Space' || code === 'ShiftLeft') {
        e.preventDefault();
        triggerRoll();
      }
      if (code === 'KeyE') triggerInteract();
      if (code === 'KeyR') triggerHeal();

      // 兼容原版作弊彩蛋：按 F10 解锁全武器并揭示迷雾
      if (code === 'F9') {
        state.unlockWeapon('spear');
        state.unlockWeapon('mop');
        state.setWeapon('sword');
        const parsed = state.parsedLevel;
        for (let z = 0; z < parsed.rows; z++) {
          for (let x = 0; x < parsed.cols; x++) {
            state.runtime.revealed[z][x] = true;
          }
        }
        revealFogAround(state.runtime, parsed, state.runtime.playerX, state.runtime.playerZ);
        state.showToast('开发者视野已开启：全武器解锁 + 迷雾全清');
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const code = e.code;
      if (code === 'KeyW') keysRef.current.w = false;
      if (code === 'KeyA') keysRef.current.a = false;
      if (code === 'KeyS') keysRef.current.s = false;
      if (code === 'KeyD') keysRef.current.d = false;
      if (code === 'ArrowUp') keysRef.current.up = false;
      if (code === 'ArrowDown') keysRef.current.down = false;
      if (code === 'ArrowLeft') keysRef.current.left = false;
      if (code === 'ArrowRight') keysRef.current.right = false;
    };

    const onMouseDown = (e: MouseEvent) => {
      if (e.button !== 0) return;
      const target = e.target as HTMLElement | null;
      if (target && target.closest('button, a, [data-hud-interactive="true"]')) return;
      triggerAttack();
    };

    const onWheel = (e: WheelEvent) => {
      const state = useGameStore.getState();
      if (state.phase !== 'playing') return;
      const order: ('sword' | 'spear' | 'mop')[] = ['sword', 'spear', 'mop'];
      const unlocked = order.filter((w) => state.unlockedWeapons[w]);
      if (unlocked.length <= 1) return;
      const idx = unlocked.indexOf(state.weapon);
      const next = unlocked[(idx + (e.deltaY > 0 ? 1 : -1) + unlocked.length) % unlocked.length];
      state.setWeapon(next);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('mousedown', onMouseDown);
    window.addEventListener('wheel', onWheel, { passive: true });
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('wheel', onWheel);
    };
  }, []);

  return keysRef;
}
