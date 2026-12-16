import type { LevelDefinition } from './types';

/**
 * 第二关：炽火地牢 · 暗影回廊 (16 列 × 10 行)
 * 演示主题切换（theme: 'dungeon'）、火把动态点光源与更丰富的地形通道。
 * 你可以在此文件基础上复制修改，轻松制作第 3、4、5 关！
 */
export const level02: LevelDefinition = {
  id: 'level-02-dungeon',
  order: 2,
  name: '炽火地牢 · 暗影回廊',
  subtitle: '双通道机关地形与火把光影试炼',
  theme: 'dungeon',
  fogOfWar: true,
  fogRevealRadius: 3.6,
  startingWeapons: ['sword'],
  grid: [
    '@.T..#....T...M.',
    '..g..#.##...g...',
    '....T.....T...#.',
    '.##..~~~~..##.#.',
    '.S...~..~..C..#.',
    '.....~~~~.....#.',
    '..T.......T...~.',
    '.#...##g##....~P',
    '.#........T..~~S',
    '.#..g...........',
  ],
  enemies: [
    { id: 'l2-gob-1', kind: 'goblin', x: 3, z: 2, maxHp: 130, patrolRadius: 1.2 },
    { id: 'l2-boko-1', kind: 'bokoblin', x: 8, z: 2, maxHp: 210, patrolRadius: 1.4 },
    // 隔在四方深坑中央岛屿上的远程/哨兵哥布林，同样需要宝箱里的长矛！
    { id: 'l2-gob-island', kind: 'goblin', x: 6, z: 4, maxHp: 150, patrolRadius: 0.35 },
    { id: 'l2-boko-2', kind: 'bokoblin', x: 11, z: 6, maxHp: 220, patrolRadius: 1.2 },
    { id: 'l2-gob-2', kind: 'goblin', x: 4, z: 8, maxHp: 140, patrolRadius: 1.3 },
    { id: 'l2-boko-boss', kind: 'bokoblin', x: 11, z: 9, maxHp: 250, patrolRadius: 1.0 },
  ],
  signposts: {
    '1,4': {
      title: '地牢石碑',
      lines: [
        '欢迎进入第 2 关：炽火地牢！',
        '中央的深坑浮岛上蹲着一只顽固的哥布林，先绕到右侧通道开启宝箱取得【古代兵装枪】再解决它吧。',
        '右上角闪光处放着清洁拖把，击败全部 6 只怪物后记得一并清扫干净！',
      ],
    },
    '15,8': {
      title: '祭坛路牌',
      lines: [
        '马琳公主被困在东南角高台旁，深坑隔开了正面通路，请从下方小道绕行！',
      ],
    },
  },
  marineDialogue: {
    incomplete: [
      '这座火把地牢里阴森森的，好像还有怪物没被清理掉……',
      '拜托你把全部魔物击败并用拖把清扫地面吧，我在这里等你！',
    ],
    complete: [
      '地牢里的怪物居然也被你扫得干干净净！',
      '太厉害了，勇者！你已经通关了当前全部 Demo 关卡——后续更多神秘关卡正在等你亲手设计！',
    ],
  },
};
