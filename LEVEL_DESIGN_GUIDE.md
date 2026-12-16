# T-Soldier Reborn — 关卡设计与扩展指南

欢迎使用 `T-Soldier Reborn` 的关卡扩展系统！本项目的关卡完全由纯 TypeScript/JSON 数据驱动，你不需要修改任何 3D 渲染代码即可新增关卡。

## 如何新增第 3 关（仅需 3 步）

1. 在 `src/levels/` 目录下复制一份 `level02.ts`，重命名为 `level03.ts`（并修改导出的变量名为 `level03`）。
2. 编辑 `level03.ts` 中的 `grid`、`enemies`、`signposts`、`theme` 等配置。
3. 打开 `src/levels/index.ts`，导入并加入 `LEVELS` 数组：
   ```ts
   import { level03 } from './level03';
   export const LEVELS: LevelDefinition[] = [level01, level02, level03];
   ```
   保存后，标题选关界面和通关「下一关」按钮会自动识别第 3 关！

## `grid` 字符网格图例

每一行代表地图的一行（`z` 坐标从上到下递增），每个字符代表一个 1×1 黏土格子（`x` 坐标从左到右递增）：

| 字符 | 含义 | 说明 |
| --- | --- | --- |
| `.` | 泥土地面 | 可自由行走 |
| `@` | 勇者出生点 | 地面为泥土，只能放 1 个 |
| `g` | 草丛 | 可行走的装饰草簇 |
| `#` | 黏土巨石 | 不可通行障碍物 |
| `~` | 深坑 | 不可行走，但**古代兵装枪 (`2`) 可隔坑刺穿**！ |
| `C` | 宝箱 | 靠近按 `E` 开启并解锁【古代兵装枪】 |
| `M` | 清洁拖把 | 走近自动拾取（或按 `E`），解锁【清洁拖把】 |
| `S` | 路牌 | 在 `signposts` 中用 `"x,z"` 绑定对话文本 |
| `P` | 马琳公主 | 击败并清扫所有怪物后按 `E` 对话通关 |
| `T` | 火把柱 | 阻挡行走，自带动态暖色点光源（适合 `dungeon` 主题） |

## 主题与氛围预设 (`theme`)

在关卡定义中修改 `theme` 字段即可一键切换整关的天气、光照、地砖配色与雾效：

- `'meadow'`：阳光绿野（Switch《织梦岛》微缩质感）
- `'dungeon'`：炽火地牢（暗夜冷色环境光 + 火把暖光）
- `'twilight'`：暮光沙丘（黄昏暖橘斜阳）

你可以在 `src/levels/themes.ts` 中自由添加新的主题预设。

## 后续接入 Blender `.glb` 模型提示

目前所有角色与道具均使用程序化 3D 黏土网格渲染。如果你在 Blender 中雕刻了更精细的 `.glb` 黏土模型：
1. 将模型放入 `public/models/` 目录；
2. 使用 `${import.meta.env.BASE_URL}models/xxx.glb` 路径加载（确保适配 `/T-Soldier-Reborn/` 子路径）；
3. 在 `PlayerClay.tsx` 或 `EnemyClay.tsx` 中用 `useGLTF` 替换对应分组即可，无需改动任何战斗和碰撞逻辑。
