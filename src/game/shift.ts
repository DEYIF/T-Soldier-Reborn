import {
  archive,
  areaAt,
  gates,
  intake,
  rooms,
  rotors,
  shortcut,
  souls,
  sources,
  stash,
  tool,
  type Point,
} from '../levels/layout.ts'
import { blocked, clearLine, distance, move, type Doors } from './collision.ts'
import { sound } from './audio.ts'
import { Combat } from './combat.ts'
import { elements, locks, nodes, zones, type Zone, type Element, type Terrain } from '../levels/castle.ts'
import * as campaign from './campaign.ts'
import { hatchPrompt, uncover } from './hatches.ts'
import { parcels, parcelPrompt, sweepParcel } from './parcels.ts'
import { greet } from './crew.ts'

function actor(x: number, z: number, facing = 0) {
  return { x, z, y: 0, facing, move: 0, roll: 0, swing: 0, hurt: 0, loaded: false, alive: true }
}
const enemySpawns = [
  [-13, 0],
  [-18.7, 1.5],
  [-13.4, -14],
  [-3, -14],
  [1, -11.3],
  [12.6, -2],
  [16, -12],
]
const start = { x: 0, z: 1.65 }
const makeEnemies = () =>
  enemySpawns.map(([x, z]) => ({
    ...actor(x, z),
    hp: 2,
    wind: 0,
    cooldown: 0.6,
    trapped: 0,
    home: { x, z },
  }))
type Enemy = ReturnType<typeof makeEnemies>[number]
export type Phase = 'title' | 'play' | 'map' | 'pause' | 'down' | 'end' | 'book'
export type Prompt = { key: string; label: string; action?: () => void }
type Burst = Point & { color: string; time: number }
type Talk = { speaker: string; lines: string[]; onClose?: () => void }
const mint = '#79ffcf',
  grape = '#d393ff'
const storageKey = 'castle-nightshift.1'
const near = (a: Point, b: Point, r = 1.65) => distance(a, b) <= r
const direction = (a: Point, b: Point) => Math.atan2(b.x - a.x, b.z - a.z)

export class Shift {
  phase: Phase = 'title'
  player = actor(start.x, start.z)
  porter = actor(-3.55, -1.55, 0.45)
  foreman = actor(1.85, -1.8, -0.45)
  doors: Doors = { west: false, stairs: false, service: false, shortcut: false, east: false, back: false }
  deliveries = 0
  firstBadge = 0
  carrying = false
  upgrade = false
  repaired = false
  complete = false
  bonus = false
  hp = 5
  enemies = makeEnemies()
  spills: Point[] = []
  particles: Burst[] = []
  visited: string[] = ['lobby']
  room: string = 'lobby'
  prompt: Prompt | null = null
  dialogue: Talk | null = null
  toast = ''
  toastTime = 0
  invulnerable = 0
  rollCooldown = 0
  shake = 0
  time = 0
  muted = false
  dx = 0
  dz = 0
  aim: number | null = null
  onChange = () => {}
  private rollAngle = 0
  private swingHit = false
  private saveTimer = 0
  combat = new Combat()
  element: Element = 'glue'
  charge = 100
  changes: Record<string, string> = {}
  dead: string[] = []
  found: string[] = []
  crests: Zone[] = []
  checkpoint = ''
  finished = false
  signedIn = 0
  finishTime = 0
  deaths = 0
  ringing = 0
  water: (Point & { until: number; room: string })[] = []
  iceX = 0
  iceZ = 0
  get zone() {
    return areaAt(this.player.x, this.player.z)?.zone ?? 'hub'
  }
  get guidance() {
    return this.complete ? campaign.guide(this, true) : this.goal
  }
  get rescued() {
    return campaign.followers.filter((n) => this.found.includes(n.id)).length
  }
  get delivered() {
    return parcels.filter((p) => this.changes['parcel:' + p.room] === 'done').length
  }
  get power() {
    return 1 + Math.floor(this.crests.length / 3)
  }
  fieldKind(t: Terrain) {
    return this.changes[t.id] ?? t.kind
  }
  has(skill: string) {
    return skill === 'glue'
      ? this.upgrade
      : nodes.some((n) => n.kind === 'skill' && n.data === skill && this.found.includes(n.id))
  }
  select(id: string) {
    if (!elements.includes(id as Element) || !this.has(id)) return
    this.element = id as Element
    sound.uiBlip()
    this.sync()
  }
  wheel(dir: number) {
    const available = elements.filter((e) => this.has(e))
    if (available.length)
      this.select(available[(available.indexOf(this.element) + dir + available.length) % available.length])
  }
  action(id: string) {
    if (this.player.swing) return
    campaign.action(this, id)
    if (this.player.swing) this.swingHit = true
  }
  travel(id: string) {
    const n = nodes.find((n) => n.id === id && n.kind === 'station')
    if (!n || !this.found.includes(id) || this.phase !== 'map') return
    campaign.transfer(this, n)
    this.setPhase('play')
    this.sync()
    sound.healChime()
    this.note('维修班车 · ' + n.label)
  }
  damage(amount: number) {
    if (this.phase !== 'play' || this.dialogue || this.invulnerable > 0) return
    this.player.hurt = 1
    this.invulnerable = 1.18
    this.shake = 0.23
    this.hp = Math.max(0, this.hp - amount)
    sound.playerHurt()
    this.burst(this.player, '#ff805c')
    if (this.hp === 0) {
      this.deaths++
      this.setPhase('down')
    }
    this.onChange()
  }
  winFight(id: string, zone?: Zone) {
    if (this.dead.includes(id)) return
    this.dead.push(id)
    if (zone) {
      this.crests.push(zone)
      this.found.push(id)
      this.hp = this.maxHp
      this.charge = 100
      sound.victoryFanfare()
      campaign.unlocked(this)
      const report: Record<Zone, string> = {
        bath: '西边厨房，东边温室。两个班组都发来了求救信号。地图上点亮的维修站能直接坐车回去。',
        forge: '厨房领班递来一把矿梯钥匙。排烟井底下还在打钻，维修单上却说那儿没有员工。',
        garden: '温室的根扎到了织厂里。露珠大棚北面有条小路，线头一直通向送风平台。',
        mine: '钻头停了，废票亭的北门重新升起。冰窖深处传来撕标签的声音。',
        mill: '窗外露出一截钟塔。工人们把写着自己名字的布条，悄悄缝进了袖口。',
        ice: '冰层裂开，露出一张「全员缺勤」的报表。上面有你的签字。你从没签过。',
        storm: '零号机的指令在钟里反复回响。工单清零。工单清零。它把人名也当成了污渍。',
        core: '桶仔用干净的那面拖把擦开玻璃，露出一条被盖住的小字。「保留所有姓名」。回大厅，把花名册送进回收斗。',
        hub: '',
      }
      this.talk('收回复生印 · ' + zones[zone].name, report[zone])
      if (this.crests.length === 7) this.dialogue?.lines.push('七枚印重合，回流泵房正北的总闸开了。')
    }
    this.progress()
  }
  freezeBrake(point: Point) {
    const r = rotors.find(
      (r) => (r.id === 'east' || r.id === 'service') && !this.doors[r.id] && near(r, point, 0.85),
    )
    if (!r) return false
    this.doors[r.id] = true
    this.burst(r)
    this.progress()
    return true
  }

  get maxHp() {
    return (
      (this.bonus ? 6 : 5) +
      this.found.filter((id) => id.startsWith('heart-')).length +
      Math.floor(this.delivered / 3)
    )
  }
  get remainingSouls() {
    const count = this.deliveries + Number(this.carrying)
    return count === 0 ? souls : count === 1 ? [souls[1 - this.firstBadge]] : []
  }
  get location() {
    return rooms.find((r) => r.id === this.room)?.name ?? '检修通道'
  }
  get goal() {
    if (this.complete) return campaign.guide(this)
    if (this.carrying) return '把工友送进复生舱旁的回收斗'
    if (this.deliveries < 2) return this.deliveries ? '接下一位工友去复生' : '扫起地上发光的工牌'
    if (!this.doors.stairs) return this.room === 'drain' ? '清掉北门传动轮上的紫胶' : '从大厅西门下到沉泥池'
    if (!this.doors.back && !this.doors.service) {
      if (this.room === 'vault') return '从里面拉开西侧库门'
      if (this.room === 'cloister') return '沿北边的管道去失物库'
      return this.upgrade ? '设法让工坊东面的齿轮停转' : '去检修工坊找工具'
    }
    if (!this.repaired) return '清理回流泵中心的堵塞物'
    if (!this.doors.shortcut) return '拉下泵房南面的手柄'
    return this.room === 'lobby' ? '检查回收斗' : '穿过刚打开的门'
  }
  get mode() {
    return this.repaired ? 'fixed' : this.doors.west ? 'blocked' : 'idle'
  }
  isStuck(id: string) {
    if (id === 'stairs') return !this.doors.stairs
    if (id === 'pump') return !this.repaired
    return id === 'service' ? this.doors.service : this.doors.east
  }
  private snapshot() {
    const { doors, deliveries, carrying, upgrade, repaired, complete, bonus, visited, spills } = this
    return {
      doors,
      hp: this.hp,
      element: this.element,
      charge: this.charge,
      dead: this.dead,
      found: this.found,
      crests: this.crests,
      changes: this.changes,
      finished: this.finished,
      signedIn: this.signedIn,
      finishTime: this.finishTime,
      checkpoint: this.checkpoint,
      time: this.time,
      deaths: this.deaths,
      ringing: this.ringing,
      deliveries,
      firstBadge: this.firstBadge,
      carrying,
      upgrade,
      repaired,
      complete,
      bonus,
      visited,
      spills,
      x: this.player.x,
      z: this.player.z,
      loaded: this.player.loaded,
      defeated: this.enemies.map((e) => !e.alive),
    }
  }
  readSave() {
    try {
      const record: ReturnType<Shift['snapshot']> | null = JSON.parse(
        localStorage.getItem(storageKey) || 'null',
      )
      if (
        record &&
        areaAt(record.x, record.z) &&
        Array.isArray(record.defeated) &&
        Array.isArray(record.visited) &&
        record.doors
      )
        return record
    } catch {
      /* Storage may be restricted in private browsing. */
    }
    return null
  }
  save() {
    if (this.phase === 'title') return
    try {
      localStorage.setItem(storageKey, JSON.stringify(this.snapshot()))
    } catch {
      /* keep playing in memory */
    }
  }
  begin(resume = false, south = false) {
    const saved = resume ? this.readSave() : null
    const { onChange, muted } = this
    Object.assign(this, new Shift(), { onChange, muted })
    this.phase = 'play'
    if (saved) {
      const { defeated, x, z, loaded = false, ...state } = saved
      Object.assign(this, state)
      this.player.x = x
      this.player.z = z
      this.player.loaded = loaded
      this.enemies.forEach((e, i) => (e.alive = !defeated[i]))
      this.hp = Math.min(this.maxHp, saved.hp ?? this.maxHp)
      this.room = areaAt(x, z)?.id ?? 'lobby'
      this.invulnerable = 2
      campaign.unlocked(this)
      if (this.complete && !this.found.includes('station-lobby')) this.found.push('station-lobby')
      if (this.hp <= 0) {
        this.retry()
        return
      }
    } else if (south) {
      this.deliveries = 2
      this.upgrade = this.repaired = this.complete = true
      Object.assign(this.doors, { west: true, stairs: true, service: true, shortcut: true })
      this.visited.push('west', 'drain', 'stairs', 'tools', 'service', 'pump', 'shortcut')
      this.found.push('station-lobby')
      this.checkpoint = 'station-lobby'
      this.enemies.slice(0, 5).forEach((e) => (e.alive = false))
      campaign.unlocked(this)
      this.talk(
        '老栓 · 二号门卫',
        '两位门卫到岗，回流泵也通了。可维修班的名字正在从花名册上消失！先去大厅南边的浴场看看。',
        '拧水夹已经装好了。按 F 吸附，Q 甩出。按 M 查地图，Tab 翻手册。',
      )
    } else {
      this.talk(
        '交班便条 · 早班组长',
        '大厅还有两位等着复生。用拖把扫起发光的工牌，送进回收斗。一次一位，上回他俩共用了一条尾巴。',
      )
    }
    this.sync()
    this.save()
    sound.uiBlip()
  }
  setPhase(next: Phase) {
    this.save()
    this.phase = next
    this.dx = this.dz = 0
    this.onChange()
  }
  retry() {
    const { loaded } = this.player
    Object.assign(this.player, actor(start.x, start.z), { loaded })
    this.enemies.forEach((e) => Object.assign(e, e.home, { wind: 0, cooldown: 1, trapped: 0 }))
    this.hp = this.maxHp
    this.room = 'lobby'
    const stop = nodes.find((n) => n.kind === 'station' && this.checkpoint === n.id)
    if (stop) campaign.transfer(this, stop)
    else this.combat.reset()
    this.invulnerable = 2
    this.sync()
    this.setPhase('play')
    this.note('工伤登记完毕。复生免费，工牌补办另算。')
  }
  toggleSound() {
    this.muted = !this.muted
    sound.setMuted(this.muted)
    sound.uiBlip()
    this.onChange()
  }
  talk(speaker: string, ...lines: string[]) {
    this.dialogue = { speaker, lines }
    this.toast = ''
    this.onChange()
  }
  advance() {
    const d = this.dialogue
    if (!d) return
    sound.uiBlip()
    d.lines.shift()
    if (!d.lines.length) {
      this.dialogue = null
      d.onClose?.()
    }
    this.sync()
  }
  note(text: string) {
    this.toast = text
    this.toastTime = 3
    this.onChange()
  }
  burst(point: Point, color = mint) {
    this.particles.push({ x: point.x, z: point.z, time: 0.46, color })
  }
  private sync() {
    this.porter.alive = this.deliveries >= 1
    this.foreman.alive = this.complete
    this.prompt = this.getPrompt()
    this.onChange()
  }
  progress() {
    this.sync()
    this.save()
  }
  private deposit() {
    if (this.crests.includes('core')) {
      campaign.finish(this)
      return
    }
    if (this.repaired && this.doors.shortcut && !this.complete) {
      this.complete = true
      campaign.unlocked(this)
      this.found.push('station-lobby')
      this.checkpoint = 'station-lobby'
      this.burst(this.foreman)
      sound.victoryFanfare()
      this.talk(
        '老栓 · 二号门卫',
        '噗——！你怎么从我身后的门回来了？这扇门我可守了十二年。',
        '等等……维修班的名字怎么从花名册上消失了？七座分厂都亮起了红灯。先去大厅南边的浴场，找找是谁在擦掉名字。按 Tab 翻工作手册。',
      )
      if (this.dialogue) this.dialogue.onClose = () => this.setPhase('end')
    } else if (this.carrying) {
      this.carrying = false
      this.deliveries++
      if (this.deliveries === 1) {
        this.burst(this.porter)
        sound.healChime()
        this.talk(
          '豆丁 · 一号门卫',
          '谢了，桶仔。刚才那位勇者又回头了，说我掉的零钱少了一枚。把老栓也捞回来吧。',
        )
      } else {
        this.shake = 0.25
        this.doors.west = true
        this.burst(intake, grape)
        sound.playerHurt()
        this.talk(
          '管道里的声音',
          '咚、咚、咚……别往下倒了！我卡在回流泵里了！',
          '维修班？他们也在这儿。西边沉泥池的门给你顶开了，快来！',
        )
      }
    } else {
      this.talk(
        '复生部 · 使用须知',
        this.complete
          ? '本班次无滞留工友。请取走各自的角和尾巴。'
          : this.doors.west
            ? '回流异常，暂停投放。请走西侧检修通道。'
            : '黄铜牌随本人回收。拖把扫一下，再送到这里。',
      )
    }
    this.progress()
  }

  getPrompt(): Prompt | null {
    const p = this.player
    const extra = hatchPrompt(this) ?? campaign.nearby(this) ?? parcelPrompt(this)
    if (extra) return extra
    const check = (label: string, action: () => void) => ({ key: 'E', label, action })
    const mop = (label: string) => ({ key: 'F', label })
    if (near(p, intake, 1.72))
      return check(
        this.crests.includes('core')
          ? '交回花名册'
          : this.carrying
            ? '送入回收斗'
            : this.repaired && !this.complete
              ? '检查回收斗'
              : '查看回收斗',
        () => this.deposit(),
      )
    if (!this.carrying && this.remainingSouls.some((s) => near(p, s, 1.9))) return mop('扫起工友的残骸')
    if (this.porter.alive && near(p, this.porter, 1.28))
      return check('和豆丁说话', () =>
        this.talk(
          '豆丁 · 一号门卫',
          this.finished
            ? '最后一班车走了，明晚还来吗？'
            : this.complete
              ? '夜班补贴好像在失物库。上回我丢了半天年假，也是去那儿找的。'
              : '东门那齿轮一转就锁门。上回它沾了点紫胶，我们白放了一整天假。',
        ),
      )
    if (this.foreman.alive && near(p, this.foreman, 1.26))
      return check('和老栓说话', () =>
        this.talk('老栓 · 二号门卫', '我在底下看见好几代人的午餐盒。别问我是怎么知道的。'),
      )
    if (!this.upgrade && near(p, tool))
      return check('打开检修箱', () => {
        this.upgrade = true
        this.burst(tool)
        sound.chestFanfare()
        this.talk(
          '领用工具 · 拧水夹',
          '现在能把紫胶留在拖把上了。靠近紫胶按 F 吸附，按 Q 甩向前方。',
          '紫胶能粘住污泥怪。铜盘里的紫胶取不完，别再拿同事的午餐盒去接了。',
        )
        this.progress()
      })
    if (!this.bonus && near(p, stash))
      return check('领取夜班补贴', () => {
        this.bonus = true
        this.hp = this.maxHp
        sound.healChime()
        this.burst(stash)
        this.talk(
          '失物招领 · 夜班补贴',
          '找到了！健康津贴，体力上限 +1。发放日期为去年六月，领取人是明天的你。',
        )
        this.progress()
      })
    if (!this.doors.shortcut && near(p, shortcut))
      return check('扳动南门手柄', () => {
        if (!this.repaired) {
          this.note('液压不足，回流泵还堵着。')
          return
        }
        this.doors.shortcut = true
        sound.healChime()
        this.burst(shortcut)
        this.progress()
      })
    if (!this.doors.back && near(p, archive, 1.35) && p.x > 10)
      return check('解开库门门闩', () => {
        this.doors.back = true
        sound.healChime()
        this.note('泵房与失物库连通了')
        this.progress()
      })
    for (const r of rotors) {
      if (!near(p, r, 2)) continue
      if (r.id === 'pump' || r.id === 'stairs') {
        if (this.isStuck(r.id)) return mop('擦掉齿轮上的紫胶')
      } else if (!this.isStuck(r.id)) {
        if (p.loaded) return { key: 'Q', label: '把紫胶甩上齿轮' }
        return check('查看制动器', () =>
          this.talk('安全警告', '齿轮停转时，安全门会自动弹开。严禁将紫胶、污泥怪等黏性物质靠近制动器！'),
        )
      }
    }
    if (this.spills.some((s) => near(p, s, 1.9)) || sources.some((s) => near(p, s, 1.9)))
      return mop(this.upgrade ? '吸附紫胶' : '清扫紫胶')
    if (!this.doors.shortcut && near(p, gates[3], 2))
      return check('查看北门', () =>
        this.talk('北门 · 泵房专用', '这边没有把手。锁舌和拉杆都装在门的另一边。'),
      )
    if (!this.doors.back && near(p, gates[5], 2))
      return check('查看库门', () => this.note('门闩在失物库里面。'))
    return greet(this)
  }
  interact() {
    if (this.phase !== 'play') return
    if (this.dialogue) {
      this.advance()
      return
    }
    const prompt = this.getPrompt()
    if (prompt?.action) prompt.action()
    else if (prompt?.key === 'F') this.sweep()
    else if (prompt?.key === 'Q') this.fling()
  }

  // 杆端、怪物残骸和地面溅落共享同一条制动规则。安全门弹开后自锁。
  spill(at: Point) {
    campaign.glueAt(this, at)
    for (const l of locks) if (l.rule === 'glue' && near(l, at, 1.2)) campaign.strikeLock(this, l, 'glue')
    this.burst(at, grape)
    const brake = rotors.find((r) => (r.id === 'service' || r.id === 'east') && near(at, r, 1.05))
    if (brake && (brake.id === 'service' || brake.id === 'east') && !this.doors[brake.id]) {
      this.doors[brake.id] = true
      this.note('齿轮卡住了，安全门弹开！')
      sound.healChime()
      this.progress()
      return
    }
    if (!this.spills.some((s) => near(s, at, 0.55))) {
      if (this.spills.length >= 24) this.spills.shift()
      this.spills.push({ x: at.x, z: at.z })
      this.onChange()
    }
  }
  private hit() {
    const p = this.player
    this.combat.sweep(this)
    sweepParcel(this)
    uncover(this)
    campaign.absorb(this)
    const inReach = (s: Point) => near(p, s, 2.03) && clearLine(p, s, this.doors)
    const badge = this.remainingSouls.find(inReach)
    if (!this.carrying && badge) {
      if (this.deliveries === 0) this.firstBadge = souls.indexOf(badge)
      this.carrying = true
      this.burst(badge)
      sound.cleanPop()
      this.progress()
      return
    }
    const stuck = rotors.find(
      (r) => (r.id === 'stairs' || r.id === 'pump') && this.isStuck(r.id) && inReach(r),
    )
    if (stuck) {
      if (stuck.id === 'stairs') this.doors.stairs = true
      else this.repaired = true
      this.burst(stuck)
      sound.healChime()
      this.note(stuck.id === 'stairs' ? '传动轮转起来了！北面的门开了。' : '回流恢复！有人在管道里欢呼。')
      p.loaded = this.upgrade
      this.progress()
    } else {
      const i = this.spills.findIndex(inReach)
      if (i >= 0 || sources.some(inReach) || nodes.some((n) => n.kind === 'source' && inReach(n))) {
        if (i >= 0) {
          this.spills.splice(i, 1)
          this.hp = Math.min(this.maxHp, this.hp + 1)
        }
        p.loaded = this.upgrade
        this.burst(p, grape)
        sound.cleanPop()
        this.sync()
      }
    }
    for (const e of this.enemies) {
      if (!e.alive || !inReach(e)) continue
      const a = direction(p, e)
      if ((this.aim !== null || !near(e, p, 0.85)) && Math.cos(p.facing - a) < -0.18) continue
      e.hurt = 1
      e.wind = 0
      e.cooldown = 0.68
      sound.enemyHit()
      this.shake = 0.085
      move(e, 0.52 * Math.sin(a), 0.52 * Math.cos(a), this.doors)
      this.burst(e, '#ffcc50')
      if (--e.hp <= 0) {
        e.alive = false
        this.spill(e)
      }
    }
  }
  sweep() {
    if (this.dialogue || this.phase !== 'play' || this.player.swing > 0 || this.player.roll > 0) return
    const p = this.player
    const enemy = this.enemies
      .filter((e) => e.alive && near(p, e, 2.12))
      .sort((a, b) => distance(a, p) - distance(b, p))[0]
    const target = [
      ...rotors.filter((r) => this.isStuck(r.id)),
      ...this.remainingSouls,
      ...this.spills,
      ...sources,
    ].find((s) => near(p, s, 2))
    const auto = enemy ?? this.combat.nearest(this) ?? target
    if (this.aim !== null) p.facing = this.aim
    else if (auto) p.facing = direction(p, auto)
    p.swing = 1
    this.swingHit = false
    sound.mopSweep()
  }
  fling() {
    const p = this.player
    if (this.dialogue || this.phase !== 'play' || p.swing > 0 || p.roll > 0) return
    if (this.element !== 'glue') {
      campaign.cast(this)
      this.swingHit = true
      return
    }
    if (!p.loaded) {
      this.note(this.upgrade ? '拖把是干的。找点紫胶，按 F 吸附。' : '还没有拧水夹。')
      return
    }
    p.loaded = false
    const target =
      this.aim === null &&
      rotors.find((r) => (r.id === 'service' || r.id === 'east') && !this.isStuck(r.id) && near(p, r, 2.1))
    if (target) p.facing = direction(p, target)
    else if (this.aim !== null) p.facing = this.aim
    const spot = { x: p.x, z: p.z }
    const d = target ? distance(p, target) : 3.65
    const dx = (d * Math.sin(p.facing)) / 20
    const dz = (d * Math.cos(p.facing)) / 20
    for (let i = 0; i < 20; i++) {
      // A throw lands at the first obstacle, without the player's wall slide.
      if (blocked(spot.x + dx, spot.z + dz, this.doors, 0.08)) break
      spot.x += dx
      spot.z += dz
      if (i % 4 === 0) this.burst(spot, grape)
      if (this.combat.splash(this, spot, 'glue')) break
      const e = this.enemies.find((e) => e.alive && near(spot, e, 0.62))
      if (e) {
        e.trapped = 3
        e.wind = 0
        break
      }
      if (
        rotors.some((r) => near(r, spot, 0.66) && (this.aim === null || distance(spot, r) < distance(p, r)))
      )
        break
    }
    p.swing = 1
    this.swingHit = true
    this.spill(spot)
    sound.mopSweep()
    this.sync()
  }
  roll() {
    const p = this.player
    if (this.rollCooldown || this.dialogue || this.phase !== 'play') return
    this.rollAngle = this.dx || this.dz ? Math.atan2(this.dx, this.dz) : p.facing
    p.roll = 1
    p.swing = 0
    p.facing = this.rollAngle
    this.invulnerable = Math.max(this.invulnerable, this.has('dash') ? 0.57 : 0.39)
    this.rollCooldown = 0.58
    sound.dodgeRoll()
  }
  private stepEnemy(e: Enemy, dt: number) {
    const p = this.player
    if (!e.alive) return
    e.hurt = Math.max(0, e.hurt - dt * 4)
    e.cooldown = Math.max(0, e.cooldown - dt)
    e.trapped = Math.max(0, e.trapped - dt)
    e.move = 0
    e.swing = 0
    if (e.trapped || e.hurt) return
    const d = distance(p, e)
    if (e.wind > 0) {
      e.wind = Math.max(0, e.wind - dt)
      e.swing = 1 - e.wind / 0.62
      if (!e.wind) {
        e.cooldown = 1.35
        if (d < 1.42 && !this.invulnerable && clearLine(e, p, this.doors)) {
          this.damage(1)
        }
      }
    } else if (d < 5.6 && clearLine(e, p, this.doors)) {
      e.facing = direction(e, p)
      if (d < 1.1 && !e.cooldown) e.wind = 0.62
      else if (d > 0.85) {
        e.move = 1
        move(e, Math.sin(e.facing) * dt * 1.66, Math.cos(e.facing) * dt * 1.66, this.doors)
      }
    }
  }
  tick(dt: number) {
    if (this.phase !== 'play' || this.dialogue) return
    const p = this.player
    if (!p.roll && this.aim !== null) p.facing = this.aim
    this.time += dt
    if (this.charge < 100) {
      const old = Math.floor(this.charge / 2)
      this.charge = Math.min(100, this.charge + dt * (this.has('lamp') ? 25 : 17))
      if (Math.floor(this.charge / 2) !== old) this.onChange()
    }
    const footing = campaign.fieldStep(this, dt)
    if (this.phase !== 'play') return
    this.shake = Math.max(0, this.shake - dt)
    this.invulnerable = Math.max(0, this.invulnerable - dt)
    this.rollCooldown = Math.max(0, this.rollCooldown - dt)
    p.hurt = Math.max(0, p.hurt - dt * 2.5)
    if (p.swing) {
      p.swing = Math.max(0, p.swing - dt / 0.34)
      if (p.swing < 0.62 && !this.swingHit) {
        this.hit()
        this.swingHit = true
      }
    }
    const len = Math.hypot(this.dx, this.dz)
    p.move = len ? 1 : 0
    if (p.roll) {
      p.roll = Math.max(0, p.roll - dt / 0.27)
      const rollSpeed = this.has('dash') ? 13 : 8
      move(
        p,
        Math.sin(this.rollAngle) * dt * rollSpeed,
        Math.cos(this.rollAngle) * dt * rollSpeed,
        this.doors,
      )
    } else {
      if (!p.swing) p.facing = this.aim ?? (len ? Math.atan2(this.dx, this.dz) : p.facing)
      if (len) {
        const speed = ((p.swing ? 2.2 : 4.75) * dt * footing) / len
        move(p, this.dx * speed, this.dz * speed, this.doors)
      }
    }
    const area = areaAt(p.x, p.z)
    if (area && area.id !== this.room) {
      this.room = area.id
      if (!this.visited.includes(this.room)) this.visited.push(this.room)
      this.progress()
    }
    for (const e of this.enemies) this.stepEnemy(e, dt)
    if (this.phase !== 'play') return
    this.combat.tick(this, dt)
    if (this.toast && (this.toastTime -= dt) <= 0) {
      this.toast = ''
      this.onChange()
    }
    this.particles = this.particles.filter((f) => (f.time -= dt) > 0)
    const next = this.getPrompt()
    if (this.prompt?.label !== next?.label) {
      this.prompt = next
      this.onChange()
    }
    this.saveTimer += dt
    if (this.saveTimer > 5) {
      this.saveTimer = 0
      this.save()
    }
  }
}
