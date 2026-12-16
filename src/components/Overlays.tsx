import React from 'react';
import { ArrowLeft, Play, RotateCcw, Sparkles, Trophy } from 'lucide-react';
import { useGameStore } from '../game/store';
import { LEVELS } from '../levels';

export const Overlays: React.FC = () => {
  const phase = useGameStore((s) => s.phase);
  const skin = useGameStore((s) => s.skin);
  const levelIndex = useGameStore((s) => s.levelIndex);
  const clearTimeSec = useGameStore((s) => s.clearTimeSec);
  const damageTaken = useGameStore((s) => s.damageTaken);
  const setSkin = useGameStore((s) => s.setSkin);
  const selectLevel = useGameStore((s) => s.selectLevel);
  const startGame = useGameStore((s) => s.startGame);
  const togglePause = useGameStore((s) => s.togglePause);
  const setPhase = useGameStore((s) => s.setPhase);

  if (phase === 'playing') return null;

  return (
    <div
      data-hud-interactive="true"
      className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
    >
      {phase === 'title' && (
        <div className="w-full max-w-2xl rounded-3xl border border-white/20 bg-slate-950/80 p-6 shadow-2xl backdrop-blur-xl sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300">
              <Sparkles className="h-3.5 w-3.5" />
              2022 Qt → 2026 Three.js 3D 黏土箱庭重制
            </span>
            <a
              href="https://deyif.github.io/"
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-300 transition hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              返回 DEYIF 主站
            </a>
          </div>

          <h1 className="mt-4 text-3xl font-black tracking-tight text-white sm:text-4xl">
            T-Soldier <span className="text-emerald-400">Reborn</span>
          </h1>
          <p className="mt-2 text-sm text-slate-300">
            击败怪物并用清洁拖把把战场扫干净，然后解救马琳公主！
          </p>

          {/* 角色外观选择 */}
          <div className="mt-6">
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">
              选择勇者造型
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setSkin('tsoldier')}
                className={`rounded-2xl border p-3.5 text-left transition ${
                  skin === 'tsoldier'
                    ? 'border-emerald-400 bg-emerald-500/20 text-white'
                    : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                <div className="text-sm font-bold">🟢 绿帽小兵 (Link风)</div>
                <div className="mt-0.5 text-xs opacity-80">经典尖帽绿衣勇者</div>
              </button>

              <button
                type="button"
                onClick={() => setSkin('witcher')}
                className={`rounded-2xl border p-3.5 text-left transition ${
                  skin === 'witcher'
                    ? 'border-sky-400 bg-sky-500/20 text-white'
                    : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                <div className="text-sm font-bold">🐺 白发猎魔人 (Geralt风)</div>
                <div className="mt-0.5 text-xs opacity-80">银发双徽章冷峻战士</div>
              </button>
            </div>
          </div>

          {/* 关卡选择 */}
          <div className="mt-5">
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">
              选择关卡（支持后续自定义扩展）
            </p>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {LEVELS.map((lvl, idx) => (
                <button
                  key={lvl.id}
                  type="button"
                  onClick={() => selectLevel(idx, false)}
                  className={`rounded-2xl border p-3.5 text-left transition ${
                    levelIndex === idx
                      ? 'border-amber-400 bg-amber-500/20 text-white'
                      : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  <div className="text-xs font-mono text-amber-300">LEVEL 0{lvl.order}</div>
                  <div className="mt-0.5 text-sm font-bold">{lvl.name}</div>
                  <div className="mt-0.5 text-[11px] opacity-75">{lvl.subtitle}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
            <div className="text-xs text-slate-400">
              WASD 移动 · 左键/F 攻击 · Space 翻滚 · 1/2/3 切武器 · E 互动
            </div>
            <button
              type="button"
              onClick={startGame}
              className="inline-flex items-center gap-2 rounded-2xl bg-emerald-500 px-6 py-3 text-sm font-extrabold text-slate-950 shadow-lg shadow-emerald-500/30 transition hover:bg-emerald-400"
            >
              <Play className="h-4 w-4 fill-current" />
              开始冒险
            </button>
          </div>
        </div>
      )}

      {phase === 'paused' && (
        <div className="w-full max-w-sm rounded-3xl border border-white/20 bg-slate-950/90 p-6 text-center shadow-2xl">
          <h2 className="text-2xl font-extrabold text-white">游戏暂停</h2>
          <p className="mt-1 text-xs text-slate-400">按 Esc 或下方按钮继续冒险</p>
          <div className="mt-5 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={togglePause}
              className="rounded-2xl bg-emerald-500 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-400"
            >
              继续游戏
            </button>
            <button
              type="button"
              onClick={() => selectLevel(levelIndex, true)}
              className="rounded-2xl bg-white/10 py-2.5 text-sm font-semibold text-white hover:bg-white/20"
            >
              重新开始本关
            </button>
            <button
              type="button"
              onClick={() => setPhase('title')}
              className="rounded-2xl bg-white/10 py-2.5 text-sm font-semibold text-slate-300 hover:bg-white/20"
            >
              返回标题选关
            </button>
          </div>
        </div>
      )}

      {phase === 'gameover' && (
        <div className="w-full max-w-sm rounded-3xl border border-rose-500/40 bg-slate-950/90 p-6 text-center shadow-2xl">
          <h2 className="text-2xl font-extrabold text-rose-400">勇者倒下了…</h2>
          <p className="mt-2 text-xs text-slate-300">
            记得善用 Space 翻滚躲避怪物红圈前摇，或按 R 消耗精力回血！
          </p>
          <div className="mt-5 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={() => selectLevel(levelIndex, true)}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-rose-500 py-2.5 text-sm font-bold text-white hover:bg-rose-400"
            >
              <RotateCcw className="h-4 w-4" />
              再战本关
            </button>
            <button
              type="button"
              onClick={() => setPhase('title')}
              className="rounded-2xl bg-white/10 py-2.5 text-sm font-semibold text-slate-300 hover:bg-white/20"
            >
              返回标题选关
            </button>
          </div>
        </div>
      )}

      {phase === 'victory' && (
        <div className="w-full max-w-md rounded-3xl border border-amber-400/40 bg-slate-950/90 p-7 text-center shadow-2xl">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-400/20 text-amber-300">
            <Trophy className="h-8 w-8" />
          </div>
          <h2 className="mt-4 text-2xl font-black text-white">关卡突破！</h2>
          <p className="mt-1 text-xs text-emerald-300">
            马琳公主安全获救 · 战场清洁度 100%
          </p>

          <div className="mt-4 grid grid-cols-2 gap-3 rounded-2xl bg-white/5 p-3.5 text-xs">
            <div>
              <div className="text-slate-400">通关用时</div>
              <div className="mt-0.5 font-mono text-base font-bold text-white">{clearTimeSec}s</div>
            </div>
            <div>
              <div className="text-slate-400">累计受伤</div>
              <div className="mt-0.5 font-mono text-base font-bold text-white">{damageTaken} 次</div>
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-2.5">
            {levelIndex + 1 < LEVELS.length && (
              <button
                type="button"
                onClick={() => selectLevel(levelIndex + 1, true)}
                className="rounded-2xl bg-emerald-500 py-2.5 text-sm font-extrabold text-slate-950 hover:bg-emerald-400"
              >
                挑战下一关：第 {LEVELS[levelIndex + 1].order} 关 →
              </button>
            )}
            <button
              type="button"
              onClick={() => selectLevel(levelIndex, true)}
              className="rounded-2xl bg-white/10 py-2.5 text-sm font-semibold text-white hover:bg-white/20"
            >
              重玩本关
            </button>
            <button
              type="button"
              onClick={() => setPhase('title')}
              className="rounded-2xl bg-white/10 py-2.5 text-sm font-semibold text-slate-300 hover:bg-white/20"
            >
              返回标题选关
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
