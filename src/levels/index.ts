import { level01 } from './level01';
import { level02 } from './level02';
import type { LevelDefinition, TileKind } from './types';

/**
 * 关卡注册表：
 * 新建 level03.ts 后，只需导入并加入下方的 LEVELS 数组即可自动出现在选关界面！
 */
export const LEVELS: LevelDefinition[] = [level01, level02];

export interface ParsedLevel {
  def: LevelDefinition;
  cols: number;
  rows: number;
  tiles: TileKind[][];
  spawn: { x: number; z: number };
  chestPos: { x: number; z: number } | null;
  mopPos: { x: number; z: number } | null;
  marinePos: { x: number; z: number } | null;
  torches: { x: number; z: number }[];
  signCoords: { x: number; z: number; key: string }[];
}

const CHAR_TO_TILE: Record<string, TileKind> = {
  '.': 'soil',
  '@': 'soil',
  g: 'grass',
  '#': 'stone',
  '~': 'hole',
  C: 'chest',
  M: 'mop',
  S: 'sign',
  P: 'marine',
  T: 'torch',
};

export function parseLevel(def: LevelDefinition): ParsedLevel {
  const rows = def.grid.length;
  const cols = Math.max(...def.grid.map((r) => r.length));
  const tiles: TileKind[][] = [];
  let spawn = { x: 0, z: 0 };
  let chestPos: { x: number; z: number } | null = null;
  let mopPos: { x: number; z: number } | null = null;
  let marinePos: { x: number; z: number } | null = null;
  const torches: { x: number; z: number }[] = [];
  const signCoords: { x: number; z: number; key: string }[] = [];

  for (let z = 0; z < rows; z++) {
    const rowStr = def.grid[z];
    const rowTiles: TileKind[] = [];
    for (let x = 0; x < cols; x++) {
      const ch = rowStr[x] ?? '.';
      const tile = CHAR_TO_TILE[ch] ?? 'soil';
      rowTiles.push(tile);

      if (ch === '@') spawn = { x, z };
      if (tile === 'chest') chestPos = { x, z };
      if (tile === 'mop') mopPos = { x, z };
      if (tile === 'marine') marinePos = { x, z };
      if (tile === 'torch') torches.push({ x, z });
      if (tile === 'sign') signCoords.push({ x, z, key: `${x},${z}` });
    }
    tiles.push(rowTiles);
  }

  return {
    def,
    cols,
    rows,
    tiles,
    spawn,
    chestPos,
    mopPos,
    marinePos,
    torches,
    signCoords,
  };
}
