import React from 'react';
import {
  ArrowLeft,
  Heart,
  Pause,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useGameStore } from '../game/store';
import type { WeaponId } from '../levels/types';

const WEAPONS: { id: WeaponId; key: string; name: string; desc: string; icon: string }[] = [
  { id: 'sword', key: '1', name: '大师剑', desc: '三段弧形斩', icon: '⚔️' },
  { id: 'spear', key: '2', name: '古代兵装枪', desc: '隔坑长距突刺', icon: '🔱' },
  { id: 'mop', key: '3', name: '清洁拖把', desc: '清扫残骸回精力', icon: '🧹' },
];

export const GameHUD: React.FC = () => {
  const phase = useGameStore((s) => s.phase);
  const parsedLevel = useGameStore((s) => s.parsedLevel);
  const hp = useGameStore((s) => s.hp);
  const maxHp = useGameStore((s) => s.maxHp);
  const stamina = useGameStore((s) => s.stamina);
  const maxStamina = useGameStore((s) => s.maxStamina);
  const weapon = useGameStore((s) => s.weapon);
  const unlockedWeapons = useGameStore((s) => s.unlockedWeapons);
  const enemiesTotal = useGameStore((s) => s.enemiesTotal);
  const enemiesDefeated = useGameStore((s) => s.enemiesDefeated);
  const enemiesCleaned = useGameStore((s) => s.enemiesCleaned);
  const nearbyPrompt = useGameStore((s) => s.nearbyPrompt);
  const activeDialogue = useGameStore((s) => s.activeDialogue);
  const toast = useGameStore((s) => s.toast);
  const muted = useGameStore((s) => s.muted);
  const levelIndex = useGameStore((s) => s.levelIndex);
  const setWeapon = useGameStore((s) => s.setWeapon);
  const toggleMute = useGameStore((s) => s.toggleMute);
  const togglePause = useGameStore((s) => s.togglePause);
  const advanceDialogue = useGameStore((s) => s.advanceDialogue);
  const selectLevel = useGameStore((s) => s.selectLevel);

  if (phase === 'title') return null;

  const allDone = enemiesDefeated === enemiesTotal && enemiesCleaned === enemiesTotal;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-4 sm:p-5">
      {/* Top Bar */}
      <div className="flex items-start justify-between gap-3">
        {/* Left: Hearts, Stamina & Objective */}
        <div
          data-hud-interactive="true"
          className="pointer-events-auto rounded-2xl border border-white/15 bg-slate-950/65 px-4 py-3 backdrop-blur-md shadow-xl"
        >
          <div className="flex items-center gap-1.5">
            {Array.from({ length: maxHp }).map((_, i) => (
              <Heart
                key={i}
                className={`h-5 w-5 transition-all ${
                  i < hp
                    ? 'fill-rose-500 text-rose-400 drop-shadow-[0_0_6px_rgba(244,63,94,0.5)]'
                    : 'fill-slate-800 text-slate-700'
                }`}
              />
            ))}
          </div>

          <div className="mt-2 flex items-center gap-2">
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-300">
              STAMINA
            </span>
            <div className="h-2 w-32 overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-cyan-300 transition-all duration-100"
                style={{ width: `${(stamina / maxStamina) * 100}%` }}
              />
            </div>
          </div>

          <div className="mt-2.5 flex flex-wrap items-center gap-2.5 text-xs font-medium">
            <span className="inline-flex items-center gap-1 text-amber-300">
              <ShieldAlert className="h-3.5 w-3.5" />
              怪物 {enemiesDefeated}/{enemiesTotal}
            </span>
            <span className="inline-flex items-center gap-1 text-cyan-300">
              <Sparkles className="h-3.5 w-3.5" />
              拖把清扫 {enemiesCleaned}/{enemiesTotal}
            </span>
          </div>
          {allDone && (
            <p className="mt-1 text-[11px] font-semibold text-emerald-300 animate-pulse">
              ✓ 全部清理完成！快去找马琳公主吧
            </p>
          )}
        </div>

        {/* Right: Level Info & Actions */}
        <div
          data-hud-interactive="true"
          className="pointer-events-auto flex items-center gap-2 rounded-2xl border border-white/15 bg-slate-950/65 px-3 py-2 backdrop-blur-md shadow-xl"
        >
          <div className="hidden px-2 text-right sm:block">
            <p className="text-xs font-bold text-white">
              第 {parsedLevel.def.order} 关 · {parsedLevel.def.name}
            </p>
            <p className="text-[10px] text-slate-300">{parsedLevel.def.subtitle}</p>
          </div>

          <button
            type="button"
            onClick={() => selectLevel(levelIndex, true)}
            title="重开本关"
            className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-white/10 text-white transition hover:bg-white/20"
          >
            <RotateCcw className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={toggleMute}
            title={muted ? '取消静音' : '静音'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-white/10 text-white transition hover:bg-white/20"
          >
            {muted ? <VolumeX className="h-4 w-4 text-rose-400" /> : <Volume2 className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={togglePause}
            title="暂停 (Esc)"
            className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-white/10 text-white transition hover:bg-white/20"
          >
            <Pause className="h-4 w-4" />
          </button>

          <a
            href="https://deyif.github.io/"
            className="hidden items-center gap-1 rounded-xl bg-white/10 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-white/20 md:inline-flex"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            主站
          </a>
        </div>
      </div>

      {/* Center Toast / Nearby Interaction / Dialogue */}
      <div className="flex flex-col items-center gap-3">
        {toast && (
          <div className="rounded-full border border-amber-300/40 bg-slate-950/85 px-4 py-2 text-xs font-semibold text-amber-200 shadow-lg backdrop-blur-md">
            {toast}
          </div>
        )}

        {nearbyPrompt && !activeDialogue && (
          <div className="animate-bounce rounded-full border border-emerald-400/50 bg-emerald-950/85 px-4 py-1.5 text-xs font-bold text-emerald-200 shadow-lg backdrop-blur-md">
            {nearbyPrompt.label}
          </div>
        )}

        {activeDialogue && (
          <div
            data-hud-interactive="true"
            onClick={advanceDialogue}
            className="pointer-events-auto w-full max-w-xl cursor-pointer rounded-3xl border border-amber-200/30 bg-slate-950/90 p-5 shadow-2xl backdrop-blur-xl"
          >
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-amber-400/20 px-3 py-0.5 text-xs font-bold text-amber-300">
                {activeDialogue.speaker}
              </span>
              <span className="font-mono text-[11px] text-slate-400">
                {activeDialogue.index + 1} / {activeDialogue.lines.length}
              </span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-slate-100 sm:text-base">
              {activeDialogue.lines[activeDialogue.index]}
            </p>
            <p className="mt-3 text-right text-[11px] font-medium text-emerald-300">
              点击或按 E / Space 继续 →
            </p>
          </div>
        )}

        {/* Bottom Weapon Hotbar & Controls */}
        <div className="flex flex-col items-center gap-2">
          <div
            data-hud-interactive="true"
            className="pointer-events-auto flex items-center gap-2 rounded-2xl border border-white/15 bg-slate-950/70 p-1.5 backdrop-blur-md shadow-xl"
          >
            {WEAPONS.map((w) => {
              const unlocked = unlockedWeapons[w.id];
              const active = weapon === w.id;
              return (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => setWeapon(w.id)}
                  className={`flex items-center gap-2 rounded-xl px-3 py-2 text-left transition-all ${
                    active
                      ? 'bg-emerald-500 text-slate-950 shadow-md scale-[1.03]'
                      : unlocked
                      ? 'bg-white/5 text-white hover:bg-white/15'
                      : 'bg-white/5 text-slate-500 opacity-55'
                  }`}
                >
                  <span className="text-base">{w.icon}</span>
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-bold">
                      <span className="font-mono text-[10px] opacity-75">[{w.key}]</span>
                      <span>{w.name}</span>
                    </div>
                    <div className="hidden text-[10px] opacity-80 sm:block">
                      {unlocked ? w.desc : '未解锁'}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="hidden items-center gap-3 rounded-full bg-slate-950/55 px-4 py-1 text-[11px] text-slate-200 backdrop-blur sm:flex">
            <span>WASD 移动</span>
            <span>·</span>
            <span>鼠标/方向键 瞄准</span>
            <span>·</span>
            <span>左键/F 攻击</span>
            <span>·</span>
            <span>Space 翻滚</span>
            <span>·</span>
            <span>R 回血</span>
            <span>·</span>
            <span>E 互动</span>
          </div>
        </div>
      </div>
    </div>
  );
};
