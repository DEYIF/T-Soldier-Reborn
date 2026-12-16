export type ThemeId = 'meadow' | 'dungeon' | 'twilight';

export type WeaponId = 'sword' | 'spear' | 'mop';

export type HeroSkin = 'tsoldier' | 'witcher';

export type EnemyKind = 'goblin' | 'bokoblin';

export type TileKind =
  | 'soil'
  | 'grass'
  | 'stone'
  | 'hole'
  | 'chest'
  | 'mop'
  | 'sign'
  | 'marine'
  | 'torch';

export interface EnemySpawn {
  id: string;
  kind: EnemyKind;
  x: number;
  z: number;
  maxHp?: number;
  patrolRadius?: number;
}

export interface SignpostContent {
  title: string;
  lines: string[];
}

export interface LevelDefinition {
  id: string;
  order: number;
  name: string;
  subtitle: string;
  theme: ThemeId;
  fogOfWar: boolean;
  fogRevealRadius: number;
  startingWeapons: WeaponId[];
  /**
   * 字符网格（每行等宽，建议 14~18 列，9~12 行）
   * 图例：
   *  '.' = 泥土地面 (soil)
   *  'g' = 草丛 (grass，走过会晃动)
   *  '#' = 黏土石块 (stone，不可通行)
   *  '~' = 深坑 (hole，阻挡行走但长矛可隔空刺穿)
   *  'C' = 古代兵装枪宝箱 (chest)
   *  'M' = 清洁拖把拾取台 (mop)
   *  'S' = 路牌 (sign，可在 signposts 里按 "col,row" 绑定文案)
   *  'P' = 马琳公主 (marine，全部怪物击败且清扫后互动通关)
   *  'T' = 火把柱 (torch，阻挡行走，在黑暗地牢中发光)
   *  '@' = 玩家出生点 (soil)
   */
  grid: string[];
  enemies: EnemySpawn[];
  signposts: Record<string, SignpostContent>;
  marineDialogue: {
    incomplete: string[];
    complete: string[];
  };
}
