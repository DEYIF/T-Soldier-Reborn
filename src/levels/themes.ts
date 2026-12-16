import type { ThemeId } from './types';

export interface LevelThemeConfig {
  id: ThemeId;
  label: string;
  background: string;
  fogColor: string;
  ambientColor: string;
  ambientIntensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  sunColor: string;
  sunIntensity: number;
  sunPosition: [number, number, number];
  plinthColor: string;
  plinthTrimColor: string;
  soilColorA: string;
  soilColorB: string;
  grassColor: string;
  stoneColor: string;
  holeRimColor: string;
  holeVoidColor: string;
  cloudColor: string;
  hasTorches: boolean;
}

export const LEVEL_THEMES: Record<ThemeId, LevelThemeConfig> = {
  meadow: {
    id: 'meadow',
    label: '阳光绿野',
    background: '#cde8f6',
    fogColor: '#cde8f6',
    ambientColor: '#fff5e4',
    ambientIntensity: 0.55,
    hemiSky: '#dff4ff',
    hemiGround: '#8dbb66',
    hemiIntensity: 0.85,
    sunColor: '#fff4dc',
    sunIntensity: 1.7,
    sunPosition: [11, 18, 9],
    plinthColor: '#7a5438',
    plinthTrimColor: '#a6764c',
    soilColorA: '#e0bc8d',
    soilColorB: '#d6b07f',
    grassColor: '#69c25b',
    stoneColor: '#98a1ab',
    holeRimColor: '#7c6552',
    holeVoidColor: '#1f191a',
    cloudColor: '#f7fbff',
    hasTorches: false,
  },
  dungeon: {
    id: 'dungeon',
    label: '炽火地牢',
    background: '#121324',
    fogColor: '#121324',
    ambientColor: '#5e65a8',
    ambientIntensity: 0.42,
    hemiSky: '#444c8f',
    hemiGround: '#1c1829',
    hemiIntensity: 0.55,
    sunColor: '#8d9bff',
    sunIntensity: 0.85,
    sunPosition: [-8, 16, 10],
    plinthColor: '#252638',
    plinthTrimColor: '#414461',
    soilColorA: '#4c4e66',
    soilColorB: '#44465c',
    grassColor: '#3ea18a',
    stoneColor: '#6b708c',
    holeRimColor: '#2d2e42',
    holeVoidColor: '#090912',
    cloudColor: '#434663',
    hasTorches: true,
  },
  twilight: {
    id: 'twilight',
    label: '暮光沙丘',
    background: '#f2c8b6',
    fogColor: '#f2c8b6',
    ambientColor: '#ffd4b8',
    ambientIntensity: 0.5,
    hemiSky: '#ffc49b',
    hemiGround: '#6f4e7c',
    hemiIntensity: 0.8,
    sunColor: '#ffad75',
    sunIntensity: 1.55,
    sunPosition: [14, 12, -8],
    plinthColor: '#684552',
    plinthTrimColor: '#99646d',
    soilColorA: '#e3b28d',
    soilColorB: '#d9a47e',
    grassColor: '#a89f54',
    stoneColor: '#8f7d8b',
    holeRimColor: '#694e56',
    holeVoidColor: '#1a1219',
    cloudColor: '#ffe7db',
    hasTorches: false,
  },
};
