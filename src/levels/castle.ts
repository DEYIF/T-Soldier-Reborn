export const zones = {
  hub: { name: '复生中庭', color: '#ffd777' },
  bath: { name: '月泉浴场', color: '#50d7ef' },
  forge: { name: '烘炉厨房', color: '#ff8753' },
  garden: { name: '倒悬温室', color: '#9dda71' },
  mine: { name: '空响矿脉', color: '#e7aa81' },
  mill: { name: '云纱织厂', color: '#ffaec1' },
  ice: { name: '永冬冰窖', color: '#99ceff' },
  storm: { name: '雷鸣钟楼', color: '#fbd245' },
  core: { name: '零号复生厂', color: '#c3a0ff' },
}
export type Zone = keyof typeof zones
export const elements = ['glue', 'water', 'fire', 'frost', 'spark', 'wind', 'acid', 'echo'] as const
export type Element = (typeof elements)[number]
export const skills = [
  {
    id: 'glue',
    name: '拧水夹',
    key: '1',
    color: '#d19cff',
    desc: 'F 从铜盘或残骸取胶，Q 甩出。卡住齿轮、粘住追兵。',
  },
  {
    id: 'water',
    name: '涌泉刷',
    key: '2',
    color: '#56d9ff',
    desc: '冲掉火焰，留下一道水迹。敌人踩上去会湿身。拖掉水迹能回收蓄能，水池遇冷能结冰。',
  },
  {
    id: 'fire',
    name: '炉芯灯',
    key: '3',
    color: '#ff8546',
    desc: '点燃灯芯、融化冰封、烧掉荆棘。遇到水会喷出蒸汽。',
  },
  {
    id: 'frost',
    name: '霜绒套',
    key: '4',
    color: '#b8faff',
    desc: '冻结敌人，把水池变成冰路。也能冷却过热的机器。',
  },
  {
    id: 'spark',
    name: '引雷针',
    key: '5',
    color: '#ffe24c',
    desc: '激活电极。电流沿水面扩散，也能隔空触发浸水的端子。',
  },
  {
    id: 'wind',
    name: '风琴杆',
    key: '6',
    color: '#71f6c0',
    desc: '推开敌人与货箱，吹动风轮，驱散毒雾。敌人撞墙会受到额外伤害。',
  },
  { id: 'acid', name: '柠酸瓶', key: '7', color: '#b5f548', desc: '溶掉锈栓和钙壳，让重甲也经不起挥扫。' },
  {
    id: 'echo',
    name: '空响铃',
    key: '8',
    color: '#ff9ec9',
    desc: '激发音叉，震碎薄墙，清出藏在灰尘里的暗纹。',
  },
  {
    id: 'slam',
    name: '铸铁桶底',
    key: 'R',
    color: '#ffc47d',
    desc: '原地震击身边的敌人与机关。能同时敲响几枚音叉。',
  },
  {
    id: 'hook',
    name: '卷索拖把',
    key: 'X',
    color: '#82f4f7',
    desc: '朝瞄准方向勾住吊环、铜桩或维修站，跨过地面陷阱，落地震开敌人。',
  },
  {
    id: 'guard',
    name: '搪瓷桶盖',
    key: 'C',
    color: '#ffffa0',
    desc: '短时间抵挡攻击，同时震开身边的敌人。',
  },
  {
    id: 'dash',
    name: '打蜡靴',
    key: '空格',
    color: '#b7e7ff',
    desc: '增强翻滚距离与无敌时间，翻滚时冲过尖刺和带电地板。',
  },
  {
    id: 'lamp',
    name: '夜巡提灯',
    key: '常驻',
    color: '#fcda87',
    desc: '照亮暗纹，硬泥也能一拖就开。清洁蓄能恢复加快。',
  },
]
export type Bounds = { id: string; zone: Zone; x0: number; x1: number; z0: number; z1: number }
export type Chamber = Bounds & { name: string; x: number; z: number }
type P = { x: number; z: number }
export type Lock = P & {
  id: string
  room: string
  to: string
  side: boolean
  label: string
  rule: string
  dx: number
  dz: number
}
export type Fixture = P & { id: string; room: string; kind: string; label: string; data: string }
export type Spawn = P & { id: string; room: string; boss: boolean; zone: Zone; kind: number }
export const chambers: Chamber[] = []
export const passages: Bounds[] = []
export const locks: Lock[] = []
export const nodes: Fixture[] = []
export const spawns: Spawn[] = []
export const roomById: Record<string, Chamber> = {}

const X = [-95, -75, -55, -35, -15, 0, 15, 35, 55, 75, 95]
const Z = [-83, -65, -47, -29, -13, 0, 16, 34, 52, 70]
function district(zone: Zone, left: number, top: number, width: number, names: string, boss: string) {
  names.split(' ').forEach((name, i) => {
    const col = left + (i % width),
      row = top + Math.floor(i / width),
      x = X[col + 5],
      z = Z[row + 5]
    const letter = String.fromCharCode(65 + i)
    const id = zone + letter
    const rx = Math.abs(col) <= 1 ? 6 : boss === letter ? 8 : [7, 8, 6, 7, 8][(i + row + 10) % 5],
      rz = row === -1 || row === 0 ? 5 : boss === letter ? 7 : [6, 5, 7, 6][(i + col + 8) % 4]
    const room = { id, zone, name, x, z, x0: x - rx, x1: x + rx, z0: z - rz, z1: z + rz }
    roomById[id] = room
    chambers.push(room)
    if (letter === boss) {
      spawns.push({ id: 'boss-' + zone, zone, x, z, kind: 0, boss: true, room: id })
      nodes.push({ id: 'boss-' + zone, kind: 'boss', room: id, label: '失控的守卫', x, z, data: zone })
    }
  })
}
// Each letter is a named location, in reading order within one district.
district(
  'bath',
  -1,
  1,
  3,
  '换鞋间 夜汤前台 滴答浴池 漏水石廊 锅炉更衣室 鲸鱼喷泉 洗衣转盘 皂角仓 玻璃水槽 西溢洪道 泡沫王座 东溢洪道',
  'K',
)
district(
  'forge',
  -5,
  1,
  4,
  '排烟井 红铜灶台 午餐升降梯 值夜窗口 烤箱深腹 厨师长宿舍 试火间 木炭坡 黄油码头 坩埚沟 风干库 配餐台 熄火井 喷灯室 瓷器街 隐藏菜单',
  'E',
)
district(
  'garden',
  2,
  1,
  4,
  '藤编吊桥 空中根系 蜂蜜作坊 露珠大棚 钟形花房 酸橙苗圃 菌丝渠 食虫礼堂 生根门 青苔回梯 花盆堆肥场 雨棚尽头 蜜蜡庭院 叶下水道 食蚜虫巢 无人育婴室',
  'H',
)
district('mine', -5, -1, 4, '矿轨终点 地下听诊室 岩盐回廊 废票亭 降笼口 打孔车间 空心矿石 岗亭旧址', 'C')
district('mill', 2, -1, 4, '次品仓 漂白廊 缝补大厅 绞盘露台 碎布小巷 棉绒深井 风箱阁 送风平台', 'B')
district(
  'ice',
  -5,
  -5,
  4,
  '旧年冰墙 冷凝高塔 霜糖王庭 雪鸮走廊 鱼骨库 结晶器 冰淇淋井 镜湖 冷风机房 白雾长廊 霜花陈列室 第九货架 退货坡 锯冰场 雪橇车站 解冻间',
  'C',
)
district(
  'storm',
  2,
  -5,
  4,
  '避雷工棚 正点钟台 云端平台 蓝铜长桥 旧报时室 电瓶仓 飞轮唱诗班 鸣雷礼堂 落钟厅 跳火走廊 高压水箱 铜线巷 升空月台 倒走的表 静电梯 上弦室',
  'B',
)
district(
  'core',
  -1,
  -5,
  3,
  '未寄出的信 零号清洗机 名字回收站 昨夜的梦 漂白中枢 逆行管道 封存车间 分拣月台 拟态试验场 旧厂通风口 缺勤登记处 遗失的脸',
  'B',
)
const hub: Record<string, P> = {
  lobby: { x: 0, z: 0 },
  pump: { x: 0, z: -13 },
  tools: { x: -15, z: -13 },
  drain: { x: -15, z: 0 },
  vault: { x: 15, z: -13 },
  cloister: { x: 15, z: 0 },
}
const bounds = (id: string) => {
  if (roomById[id]) return roomById[id]
  const { x, z } = hub[id]
  return { id, x, z, zone: 'hub' as const, x0: x - (x ? 5 : 6), x1: x + (x ? 5 : 6), z0: z - 4, z1: z + 4 }
}
const lockNames: Record<string, string> = {
  start: '检修总闸',
  all: '七枚复生印',
  lever: '背面插销',
  water: '高温喷火口',
  fire: '冰封门轴',
  frost: '沸水闸',
  spark: '断电门',
  acid: '锈蚀门栓',
  echo: '裂纹墙',
  wind: '风轮闸',
  glue: '空转齿轮',
  slam: '重压板',
  hook: '吊环',
  dash: '高速闸',
  battle: '隔离警报',
  relay: '检修联锁',
  lamp: '尘封暗门',
}
function link(a: string, b: string, rule = '') {
  const r = bounds(a),
    s = bounds(b)
  const dx = Math.sign(s.x - r.x),
    dz = Math.sign(s.z - r.z)
  if ((!dx && !dz) || (dx && dz) || Math.hypot(s.x - r.x, s.z - r.z) > 20)
    throw new Error('Invalid link ' + a + ' ' + b)
  const id = a + '-' + b
  const x0 = dx ? Math.min(r.x1, s.x1) + 1 : r.x - 1,
    x1 = dx ? Math.max(r.x0, s.x0) - 1 : r.x + 1
  const z0 = dz ? Math.min(r.z1, s.z1) + 1 : r.z - 1,
    z1 = dz ? Math.max(r.z0, s.z0) - 1 : r.z + 1
  if (x1 < x0 || z1 < z0) throw new Error('Overlap ' + id)
  passages.push({ id, zone: r.zone === 'hub' ? s.zone : r.zone, x0, x1, z0, z1 })
  if (rule) {
    const label =
      lockNames[rule] ?? (rule.startsWith('seal:') ? zones[rule.slice(5) as Zone].name + '印' : '检修门')
    const x = dx === 1 ? x0 : dx === -1 ? x1 : r.x,
      z = dz === 1 ? z0 : dz === -1 ? z1 : r.z
    locks.push({ id, room: a, to: b, x, z, dx, dz, side: !!dx, rule, label })
  }
}
function roads(zone: Zone, ...routes: string[]) {
  for (const route of routes) {
    const [path, rule] = route.split('/')
    for (let i = 1; i < path.length; i++) link(zone + path[i - 1], zone + path[i], rule)
  }
}
link('lobby', 'bathB', 'start')
roads(
  'bath',
  'BCF',
  'FI/water',
  'IL',
  'LK/relay',
  'KJ/seal:bath',
  'JG',
  'GD',
  'DA/battle',
  'AB/lever',
  'FE',
  'EH/glue',
  'HG',
  'EB/lever',
  'HI/lever',
)
link('bathG', 'forgeL', 'seal:bath')
link('bathI', 'gardenI', 'seal:bath')
roads(
  'forge',
  'LK',
  'KJ/water',
  'JF',
  'FG',
  'GH/fire',
  'HD',
  'DC',
  'CB',
  'AE',
  'EI/lever',
  'IJ',
  'BA/relay',
  'GK/lever',
  'LP/slam',
  'PO',
  'ON/fire',
  'NM',
  'MI/lever',
)
roads(
  'garden',
  'IJF',
  'FG/acid',
  'GH/relay',
  'HL/lever',
  'LK',
  'KJ/lever',
  'FB',
  'BA',
  'BC/battle',
  'CD',
  'HD/lever',
  'AE',
  'EI/acid',
  'IM/hook',
  'MN',
  'NO/acid',
  'OP',
  'PL/lever',
)
link('forgeA', 'mineE', 'seal:forge')
link('gardenD', 'millH', 'seal:garden')
roads('mine', 'EAB', 'BF', 'FG/echo', 'GC/relay', 'CD', 'DH', 'HG/lever')
roads('mill', 'HD', 'DC', 'CG/wind', 'GF', 'FE', 'EA', 'AB/relay', 'BF/lever')
link('mineD', 'iceP', 'seal:mine')
link('millA', 'stormM', 'seal:mill')
roads(
  'ice',
  'PON',
  'NM/echo',
  'MI',
  'IJ',
  'JF/frost',
  'FE',
  'EA',
  'AB',
  'BC/relay',
  'CD',
  'DH',
  'HL',
  'LK',
  'KO/lever',
  'KG',
  'GF/lever',
)
roads(
  'storm',
  'MN',
  'NO/wind',
  'OP',
  'PL',
  'LK/spark',
  'KJ',
  'JI',
  'IE',
  'EA',
  'AB/relay',
  'BC',
  'CD',
  'DH',
  'HG',
  'GF',
  'FJ/lever',
)
link('pump', 'coreK', 'all')
roads(
  'core',
  'KJ',
  'JG/relay',
  'GD',
  'DA/echo',
  'DE',
  'KL/frost',
  'LI',
  'IF/relay',
  'FC/spark',
  'FE',
  'EH/lever',
  'HK/lever',
  'EB/relay',
)
link('bathA', 'drain', 'lever')
link('bathC', 'cloister', 'lever')
link('mineH', 'drain', 'lever')
link('millE', 'cloister', 'lever')
link('mineD', 'tools', 'lever')
link('millA', 'vault', 'lever')

link('iceP', 'coreJ', 'all')
link('stormM', 'coreL', 'all')

export const seals: Partial<Record<Zone, string>> = {
  bath: '浴场',
  forge: '厨房',
  garden: '温室',
  mine: '矿脉',
  mill: '织厂',
  ice: '冰窖',
  storm: '钟楼',
}
export const bosses = Object.fromEntries(spawns.map((s) => [s.zone, s.room])) as Record<Zone, string>
function node(
  room: string,
  kind: string,
  label: string,
  data = '',
  dx = -3,
  dz = -2,
  id = kind + '-' + room,
) {
  const r = bounds(room)
  nodes.push({ id, room, kind, label, data, x: r.x + dx, z: r.z + dz })
}
const grants: Record<string, string> = {
  bathC: 'water',
  forgeF: 'fire',
  gardenF: 'acid',
  millD: 'wind',
  mineA: 'echo',
  iceI: 'frost',
  stormP: 'spark',
  forgeG: 'slam',
  gardenB: 'hook',
  mineB: 'lamp',
  stormJ: 'guard',
  iceN: 'dash',
}
for (const [room, id] of Object.entries(grants))
  node(room, 'skill', skills.find((s) => s.id === id)!.name, id, -2, -1)
const stops = [
  'lobby',
  'bathB',
  'bathL',
  'forgeL',
  'forgeB',
  'gardenI',
  'gardenG',
  'mineE',
  'mineG',
  'millH',
  'millA',
  'iceP',
  'iceB',
  'stormM',
  'stormA',
  'coreK',
  'coreE',
]
for (const rid of stops) {
  const r = bounds(rid)
  node(
    rid,
    'station',
    rid === 'lobby' ? '复生大厅' : roomById[rid].name,
    '',
    rid === 'lobby' ? -5 : r.x0 - r.x + 1.7,
    rid === 'lobby' ? 2.6 : r.z1 - r.z - 1.55,
  )
}
for (const room of ['bathD', 'forgeM', 'gardenP', 'millF', 'mineH', 'iceK', 'stormG', 'coreH'])
  node(room, 'heart', '扩容饭盒', '', 3, -2)
for (const room of ['bathE', 'bathH', 'forgeG', 'millE', 'mineD', 'coreJ'])
  node(room, 'source', '紫胶池', '', 3, 3)
const missing = [
  ['bathA', '藻叔', '我在鞋柜里泡了三天。出去后，第一件事是给鞋柜也办张澡票。'],
  ['bathH', '毛巾卷', '豆丁让我来找他那枚零钱，我找到十二枚。都得上交吗？'],
  ['forgeD', '面团', '别碰那个红钮，上次开保温模式，整间厨房飞到天花板上了。'],
  ['forgeO', '脆皮', '以前流进来的都是灰。这两天的灰会喊我小名。'],
  ['gardenE', '花洒姐', '植物不吃人，只吃工牌。你看它长出一脸员工编号。'],
  ['gardenL', '灯笼籽', '换班表上写着我已经下班三十年。外头还是夜里吗？'],
  ['mineF', '锤三', '矿里有个回声，总比我先说话。它今天说，谢谢桶仔。'],
  ['millG', '绕线婆婆', '复生管上连着每个人名字的线。有人把线全剪了。'],
  ['iceD', '阿霜', '我在冰里听见他们念一个名字，每念一次，那名字就短一点。'],
  ['iceL', '深夜配送员', '我送来的包裹是明年的。收件人是环境卫生部全体，含临时工。'],
  ['stormH', '准点', '上头的钟落后了一分钟。我就是那一分钟里走丢的。'],
  ['stormI', '小雷', '零号机接到了指示，要把缺勤人数清零。它先把花名册擦干净了。'],
  ['coreA', '白纸', '从前我负责给大家写名字。幸好还记得你，桶仔。'],
  ['coreC', '档案员', '备份找到了。把大家都找回来，我们一起做一次真正的交接。'],
]
for (const [room, name, txt] of missing) node(room, 'friend', name, txt, 3, 2)
const memos: Record<string, string> = {
  bathB: '浴场告示|涌泉刷在东边滴答浴池的工具盒里。捡到后，请勿对着同事试水压。',
  bathF: '水疗须知|把涌泉刷对准南边的红闸甩水。水柱能越过普通水池，也能熄灭地火。',
  bathG: '换岗路线|西门去厨房，东边过玻璃水槽去温室。两边的同事各有一半备用钥匙。',
  bathJ: '辞职信|有脚印的井盖先用水泡软再拖一遍。昨晚我顺着它滚回了大厅，考勤机说我旷工。',
  forgeK: '炉工涂鸦|水能灭火。火也能开路，只是大家更乐意让我去领罚单。',
  forgeC: '今日菜单|大火、中火、小火，三份全焦。客人给了满分，他们是炭。',
  forgeH: '事故报告|消防员用水冲电箱，下一秒看见了自己小时候的走马灯。',
  forgeN: '钟表匠的饭票|雷电是会走路的。在水上，它比你跑得快。',
  forgeP: '厨师私藏|桶底一震，隔壁的闹钟也会响。音叉尤其管用。',
  gardenA: '维生说明|吊环挑稳的勾。把卷索对准它，脚下的刺够不到你。',
  gardenC: '驱虫指南|长出紫牙的花不喜欢风。它会打喷嚏，把整片绿雾都吹走。',
  gardenK: '无名信|他们说每扇门都要有人守。没人说守门的会不会想进去看看。',
  gardenN: '育婴记录|把污渍擦干净之后，露出三个字。别忘我。',
  mineE: '升降笼须知|北边矿轨尽头挂着铃，摇铃可以把假墙敲出真声音。',
  mineD: '检票口|带上矿印去北边的永冬冰窖。别把打蜡靴穿进食堂。',
  millH: '换气口|北边露台有风琴杆。先找找上风口，再去给风箱换气。',
  millC: '退货单|卷索会勾住金色桩头。真正的风向，得看地上的碎布。',
  millE: '夜工记录|警告，墙内的脚步声来自隔壁复生大厅，并非闹鬼。',
  iceM: '过期收据|明天的冰淇淋已售罄，请昨天再来。',
  iceF: '冰窖留言|别在结冰的地板上跑。除非你赶着下班。',
  iceG: '深冻包裹|编号零的第一件藏品是一张全员合照。上面的人脸都被涂掉了。',
  stormO: '避雷提示|电极之间要留一点水，铜导线又被乌鸦叼走了。',
  stormF: '钟楼日志|钟声越来越密，交接却从没发生。零号清洗机还在加班。',
  stormD: '值班表背面|七个部门一起盖章，泵房北边那扇门才会开。',
  coreK: '被揉皱的工单|更正：清零指的是「积压的工单」，绝非「全体员工」。东西两边的档案还来得及抢救。',
  coreD: '停车说明|零号机的两张底片在西北和东北。让白纸和档案员先离开。',
  coreH: '编号 000|首个员工名叫桶仔。他的工作是确认下班时，谁都不会被留下。',
}
for (const [room, line] of Object.entries(memos)) {
  const [name, text] = line.split('|')
  node(room, 'letter', name, text, 2, -3)
}
// Relay sequences are read from the small plaques. Each row describes one spatial puzzle.
export const patterns: Record<string, { order: Element[]; hint: string; timed?: boolean }> = {
  bathL: { order: ['water', 'water'], hint: '用水柱洗亮两座蓝色喷头。' },
  forgeB: { order: ['fire', 'water', 'fire'], hint: '试炉三步，点火、淬水、复燃。按地砖标记顺序。' },
  gardenG: { order: ['acid', 'water', 'acid'], hint: '先化壳，后浇水，最后给另一颗种子去壳。' },
  mineG: {
    order: ['echo', 'echo', 'echo'],
    hint: '三音一拍。限时敲响三座音叉，震地可以一击齐鸣。',
    timed: true,
  },
  millA: { order: ['wind', 'acid', 'wind'], hint: '风吹两头，锈藏中间。按顺序驱动三座风机。' },
  iceB: { order: ['water', 'frost', 'fire'], hint: '注水、凝结、再融化。让机器记起四季。' },
  stormA: { order: ['water', 'spark', 'spark'], hint: '先铺水路，引一次雷，最后为远端充电。' },
  coreJ: {
    order: ['fire', 'wind', 'water', 'frost'],
    hint: '燃烧、送风、加水、凝霜。左边通往未寄出的信。',
  },
  coreI: {
    order: ['acid', 'echo', 'wind', 'spark'],
    hint: '去锈、听诊、通风、送电。右边保管着最后的档案。',
  },
  coreE: {
    order: ['water', 'spark', 'echo', 'fire'],
    hint: '带两位档案工回家，再依次冲洗、送电、鸣铃、点灯。',
  },
}
for (const [id, pat] of Object.entries(patterns)) {
  const loc = pat.timed
    ? [
        [-2, -1],
        [2, -1],
        [0, 2],
      ]
    : [
        [-3, -2],
        [3, -2],
        [3, 2],
        [-3, 2],
      ]
  pat.order.forEach((el, i) =>
    node(id, 'relay', '检修台 ' + (i + 1), el, ...(loc[i] as [number, number]), id + '-' + i),
  )
}
export const fixtures = (id: string) => nodes.filter((n) => n.room === id)
export type Terrain = P & { id: string; room: string; kind: string; w: number; d: number }
export const terrain: Terrain[] = []
const floorType: Record<Zone, string> = {
  bath: 'pool',
  forge: 'flame',
  garden: 'vine',
  mill: 'fog',
  mine: 'spike',
  ice: 'ice',
  storm: 'arc',
  core: 'flame',
  hub: 'pool',
}
const byRoom: Record<string, Terrain[]> = {}
export function terrainAt(id: string) {
  return byRoom[id] ?? []
}
function field(room: Chamber, kind: string, x: number, z: number, w: number, d: number) {
  const part = {
    room: room.id,
    id: room.id + '#' + terrain.length,
    kind,
    x: x + room.x,
    z: z + room.z,
    w,
    d,
  }
  terrain.push(part)
  ;(byRoom[room.id] ??= []).push(part)
}
// Deliberately leave a two-tile skirt around fixtures and entrances.
const plans = [
  [
    [-3, 0, 1, 4],
    [2, 1, 3, 1],
  ],
  [
    [-2, -3, 4, 1],
    [3, 3, 4, 1],
  ],
  [
    [0, -2, 1, 3],
    [0, 2, 1, 3],
  ],
  [
    [-3, -2, 2, 2],
    [3, 2, 2, 2],
  ],
  [[0, 0, 5, 2]],
  [
    [-4, 1, 2, 2],
    [0, -2, 2, 2],
    [4, 1, 2, 2],
  ],
  [
    [-3, 0, 1, 5],
    [3, 0, 1, 5],
  ],
  [
    [0, -3, 5, 1],
    [0, 3, 5, 1],
  ],
  [
    [-2, 1, 1, 4],
    [1, -1, 1, 4],
  ],
  [
    [-3, -1, 4, 1],
    [2, 1, 4, 1],
  ],
  [
    [-4, -2, 1, 1],
    [4, -2, 1, 1],
    [-4, 2, 1, 1],
    [4, 2, 1, 1],
  ],
  [[0, 0, 3, 3]],
  [
    [-2, -1, 3, 1],
    [2, 2, 1, 3],
  ],
  [[0, 0, 1, 5]],
  [[0, 0, 6, 1]],
]
for (const [i, r] of chambers.entries()) {
  const landmarks = fixtures(r.id)
  const boss = landmarks.some((n) => n.kind === 'boss')
  const occupied = (x: number, z: number, w: number, d: number) =>
    landmarks.some((n) => Math.abs(n.x - r.x - x) < w / 2 + 1.05 && Math.abs(n.z - r.z - z) < d / 2 + 1.05)
  if (!boss) {
    const plan = plans[(i * 7 + r.id.charCodeAt(0)) % plans.length]
    plan.forEach(([x, z, w, d], j) => {
      if (!occupied(x, z, w, d)) field(r, (i + j) % 3 === 0 ? 'stone' : floorType[r.zone], x, z, w, d)
    })
    if (i % 3 === 2 && !patterns[r.id]) node(r.id, 'post', '卷索桩', '', 4, -3.7)
    const safe =
      stops.includes(r.id) && !patterns[r.id] && !locks.some((l) => l.room === r.id && l.rule === 'battle')
    if (!safe) {
      const counts = [1, 2, 2, 1, 3, 1, 2]
      const points = [
        [-4, 2],
        [3, 0],
        [-2, -3],
        [1, 2],
        [-4, -3],
        [4, -3],
        [0, 0],
      ]
      let count = 0
      for (const [x, z] of points) {
        if (
          occupied(x, z, 0.7, 0.7) ||
          terrainAt(r.id).some(
            (t) => Math.abs(t.x - r.x - x) < t.w / 2 + 0.55 && Math.abs(t.z - r.z - z) < t.d / 2 + 0.55,
          )
        )
          continue
        spawns.push({
          room: r.id,
          id: r.id + '!' + count,
          boss: false,
          zone: r.zone,
          kind: (i + count * 2) % 6,
          x: r.x + x,
          z: r.z + z,
        })
        if (++count >= counts[i % counts.length]) break
      }
    }
  }
}
