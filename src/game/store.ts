import { create } from 'zustand';
import { LEVELS, parseLevel, type ParsedLevel } from '../levels';
import type { EnemyKind, HeroSkin, WeaponId } from '../levels/types';
import { sound } from './audio';

export type GamePhase = 'title' | 'playing' | 'paused' | 'victory' | 'gameover';

export interface DialogueState {
  speaker: string;
  lines: string[];
  index: number;
  onComplete?: () => void;
}

export interface NearbyPrompt {
  kind: 'chest' | 'mop' | 'sign' | 'marine';
  label: string;
  x: number;
  z: number;
  key?: string;
}

export interface EnemyRuntime {
  id: string;
  kind: EnemyKind;
  x: number;
  z: number;
  homeX: number;
  homeZ: number;
  patrolRadius: number;
  vx: number;
  vz: number;
  facing: number;
  hp: number;
  maxHp: number;
  defeated: boolean;
  cleaned: boolean;
  hitFlash: number;
  attackWindup: number;
  attackCooldown: number;
  patrolAngle: number;
}

export interface ParticleBurst {
  id: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  color: string;
  size: number;
  life: number;
  maxLife: number;
}

export interface FloatingPopup {
  id: number;
  x: number;
  y: number;
  z: number;
  text: string;
  color: string;
  life: number;
}

export interface GameRuntime {
  playerX: number;
  playerZ: number;
  playerFacing: number;
  moveSpeed: number;
  isMoving: boolean;
  walkCycle: number;
  rollTimer: number;
  rollDirX: number;
  rollDirZ: number;
  rollCooldown: number;
  attackTimer: number;
  attackDuration: number;
  attackWeapon: WeaponId;
  attackCombo: number;
  attackHasHit: Set<string>;
  invulnTimer: number;
  healFlash: number;
  hitstopTimer: number;
  shakeTrauma: number;
  elapsedTime: number;
  damageTaken: number;
  chestOpened: boolean;
  mopPicked: boolean;
  enemies: EnemyRuntime[];
  revealed: boolean[][];
  particles: ParticleBurst[];
  popups: FloatingPopup[];
  nextParticleId: number;
  aimWorldX: number;
  aimWorldZ: number;
  useMouseAim: boolean;
}

function createInitialRuntime(parsed: ParsedLevel): GameRuntime {
  const revealed: boolean[][] = Array.from({ length: parsed.rows }, () =>
    Array.from({ length: parsed.cols }, () => !parsed.def.fogOfWar)
  );

  const enemies: EnemyRuntime[] = parsed.def.enemies.map((e, idx) => ({
    id: e.id,
    kind: e.kind,
    x: e.x,
    z: e.z,
    homeX: e.x,
    homeZ: e.z,
    patrolRadius: e.patrolRadius ?? 1.2,
    vx: 0,
    vz: 0,
    facing: idx % 2 === 0 ? 0 : Math.PI * 0.5,
    hp: e.maxHp ?? (e.kind === 'bokoblin' ? 190 : 120),
    maxHp: e.maxHp ?? (e.kind === 'bokoblin' ? 190 : 120),
    defeated: false,
    cleaned: false,
    hitFlash: 0,
    attackWindup: 0,
    attackCooldown: 0.6,
    patrolAngle: idx * 1.7,
  }));

  const rt: GameRuntime = {
    playerX: parsed.spawn.x,
    playerZ: parsed.spawn.z,
    playerFacing: 0,
    moveSpeed: 0,
    isMoving: false,
    walkCycle: 0,
    rollTimer: 0,
    rollDirX: 0,
    rollDirZ: 1,
    rollCooldown: 0,
    attackTimer: 0,
    attackDuration: 0.25,
    attackWeapon: 'sword',
    attackCombo: 0,
    attackHasHit: new Set(),
    invulnTimer: 0,
    healFlash: 0,
    hitstopTimer: 0,
    shakeTrauma: 0,
    elapsedTime: 0,
    damageTaken: 0,
    chestOpened: false,
    mopPicked: false,
    enemies,
    revealed,
    particles: [],
    popups: [],
    nextParticleId: 1,
    aimWorldX: parsed.spawn.x,
    aimWorldZ: parsed.spawn.z + 1,
    useMouseAim: false,
  };

  revealFogAround(rt, parsed, parsed.spawn.x, parsed.spawn.z);
  return rt;
}

export function revealFogAround(
  rt: GameRuntime,
  parsed: ParsedLevel,
  px: number,
  pz: number
) {
  if (!parsed.def.fogOfWar) return;
  const r2 = parsed.def.fogRevealRadius * parsed.def.fogRevealRadius;
  for (let z = 0; z < parsed.rows; z++) {
    for (let x = 0; x < parsed.cols; x++) {
      if (rt.revealed[z][x]) continue;
      const dx = x - px;
      const dz = z - pz;
      if (dx * dx + dz * dz <= r2) {
        rt.revealed[z][x] = true;
      }
    }
  }
}

export function spawnParticles(
  rt: GameRuntime,
  x: number,
  y: number,
  z: number,
  color: string,
  count = 10,
  speed = 3.2,
  size = 0.09
) {
  for (let i = 0; i < count; i++) {
    const ang = Math.random() * Math.PI * 2;
    const spd = speed * (0.4 + Math.random() * 0.7);
    rt.particles.push({
      id: rt.nextParticleId++,
      x,
      y,
      z,
      vx: Math.cos(ang) * spd,
      vy: 1.5 + Math.random() * 2.5,
      vz: Math.sin(ang) * spd,
      color,
      size: size * (0.7 + Math.random() * 0.6),
      life: 0.45 + Math.random() * 0.25,
      maxLife: 0.7,
    });
  }
}

export function spawnPopup(
  rt: GameRuntime,
  x: number,
  y: number,
  z: number,
  text: string,
  color = '#ffffff'
) {
  rt.popups.push({
    id: rt.nextParticleId++,
    x,
    y,
    z,
    text,
    color,
    life: 0.85,
  });
}

interface GameStoreState {
  phase: GamePhase;
  skin: HeroSkin;
  levelIndex: number;
  parsedLevel: ParsedLevel;
  hp: number;
  maxHp: number;
  stamina: number;
  maxStamina: number;
  weapon: WeaponId;
  unlockedWeapons: Record<WeaponId, boolean>;
  enemiesTotal: number;
  enemiesDefeated: number;
  enemiesCleaned: number;
  activeDialogue: DialogueState | null;
  nearbyPrompt: NearbyPrompt | null;
  toast: string | null;
  muted: boolean;
  clearTimeSec: number;
  damageTaken: number;
  runtime: GameRuntime;

  setSkin: (skin: HeroSkin) => void;
  selectLevel: (index: number, autoPlay?: boolean) => void;
  startGame: () => void;
  togglePause: () => void;
  setPhase: (phase: GamePhase) => void;
  setWeapon: (weapon: WeaponId) => void;
  unlockWeapon: (weapon: WeaponId) => void;
  toggleMute: () => void;
  setHp: (hp: number) => void;
  setStamina: (stamina: number) => void;
  syncEnemyCounts: () => void;
  setNearbyPrompt: (prompt: NearbyPrompt | null) => void;
  showDialogue: (dialogue: Omit<DialogueState, 'index'>) => void;
  advanceDialogue: () => void;
  showToast: (msg: string) => void;
  triggerVictory: () => void;
}

const initialParsed = parseLevel(LEVELS[0]);

export const useGameStore = create<GameStoreState>((set, get) => ({
  phase: 'title',
  skin: 'tsoldier',
  levelIndex: 0,
  parsedLevel: initialParsed,
  hp: 5,
  maxHp: 5,
  stamina: 100,
  maxStamina: 100,
  weapon: 'sword',
  unlockedWeapons: { sword: true, spear: false, mop: false },
  enemiesTotal: initialParsed.def.enemies.length,
  enemiesDefeated: 0,
  enemiesCleaned: 0,
  activeDialogue: null,
  nearbyPrompt: null,
  toast: null,
  muted: false,
  clearTimeSec: 0,
  damageTaken: 0,
  runtime: createInitialRuntime(initialParsed),

  setSkin: (skin) => {
    sound.uiBlip();
    set({ skin });
  },

  selectLevel: (index, autoPlay = false) => {
    const safeIdx = Math.max(0, Math.min(LEVELS.length - 1, index));
    const parsed = parseLevel(LEVELS[safeIdx]);
    const starting = parsed.def.startingWeapons;
    const rt = createInitialRuntime(parsed);
    set({
      levelIndex: safeIdx,
      parsedLevel: parsed,
      phase: autoPlay ? 'playing' : get().phase,
      hp: 5,
      maxHp: 5,
      stamina: 100,
      maxStamina: 100,
      weapon: starting[0] ?? 'sword',
      unlockedWeapons: {
        sword: starting.includes('sword'),
        spear: starting.includes('spear'),
        mop: starting.includes('mop'),
      },
      enemiesTotal: parsed.def.enemies.length,
      enemiesDefeated: 0,
      enemiesCleaned: 0,
      activeDialogue: null,
      nearbyPrompt: null,
      toast: null,
      clearTimeSec: 0,
      damageTaken: 0,
      runtime: rt,
    });
  },

  startGame: () => {
    sound.uiBlip();
    const { levelIndex } = get();
    get().selectLevel(levelIndex, true);
  },

  togglePause: () => {
    const { phase, activeDialogue } = get();
    if (activeDialogue) return;
    if (phase === 'playing') {
      sound.uiBlip();
      set({ phase: 'paused' });
    } else if (phase === 'paused') {
      sound.uiBlip();
      set({ phase: 'playing' });
    }
  },

  setPhase: (phase) => set({ phase }),

  setWeapon: (weapon) => {
    const { unlockedWeapons } = get();
    if (!unlockedWeapons[weapon]) {
      get().showToast(
        weapon === 'spear' ? '尚未获得【古代兵装枪】，请去地图宝箱寻找！' : '尚未获得【清洁拖把】！'
      );
      return;
    }
    sound.uiBlip();
    set({ weapon });
  },

  unlockWeapon: (weapon) => {
    set((s) => ({
      unlockedWeapons: { ...s.unlockedWeapons, [weapon]: true },
      weapon,
    }));
  },

  toggleMute: () => {
    const next = !get().muted;
    sound.setMuted(next);
    set({ muted: next });
  },

  setHp: (hp) => {
    const maxHp = get().maxHp;
    const clamped = Math.max(0, Math.min(maxHp, hp));
    if (clamped <= 0) {
      set({ hp: 0, phase: 'gameover' });
    } else {
      set({ hp: clamped });
    }
  },

  setStamina: (stamina) => {
    const maxStamina = get().maxStamina;
    set({ stamina: Math.max(0, Math.min(maxStamina, stamina)) });
  },

  syncEnemyCounts: () => {
    const enemies = get().runtime.enemies;
    const enemiesDefeated = enemies.filter((e) => e.defeated).length;
    const enemiesCleaned = enemies.filter((e) => e.cleaned).length;
    set({ enemiesDefeated, enemiesCleaned });
  },

  setNearbyPrompt: (nearbyPrompt) => {
    const prev = get().nearbyPrompt;
    if (
      prev?.kind === nearbyPrompt?.kind &&
      prev?.x === nearbyPrompt?.x &&
      prev?.z === nearbyPrompt?.z
    ) {
      return;
    }
    set({ nearbyPrompt });
  },

  showDialogue: (dialogue) => {
    sound.uiBlip();
    set({ activeDialogue: { ...dialogue, index: 0 } });
  },

  advanceDialogue: () => {
    const dlg = get().activeDialogue;
    if (!dlg) return;
    sound.uiBlip();
    if (dlg.index + 1 < dlg.lines.length) {
      set({ activeDialogue: { ...dlg, index: dlg.index + 1 } });
    } else {
      const cb = dlg.onComplete;
      set({ activeDialogue: null });
      cb?.();
    }
  },

  showToast: (msg) => {
    set({ toast: msg });
    window.setTimeout(() => {
      if (get().toast === msg) set({ toast: null });
    }, 2800);
  },

  triggerVictory: () => {
    const rt = get().runtime;
    sound.victoryFanfare();
    set({
      phase: 'victory',
      clearTimeSec: Math.round(rt.elapsedTime),
      damageTaken: rt.damageTaken,
    });
  },
}));
