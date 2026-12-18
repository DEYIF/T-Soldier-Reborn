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
export type Phase = 'title' | 'play' | 'map' | 'pause' | 'down' | 'end'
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

  get maxHp() {
    return this.bonus ? 6 : 5
  }
  get remainingSouls() {
    const count = this.deliveries + Number(this.carrying)
    return count === 0 ? souls : count === 1 ? [souls[1 - this.firstBadge]] : []
  }
  get location() {
    return rooms.find((r) => r.id === this.room)?.name ?? '检修通道'
  }
  get goal() {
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
    if (!this.complete) return this.room === 'lobby' ? '检查回收斗' : '穿过刚打开的门'
    if (!this.bonus) return '找找失物库里的夜班补贴'
    return '工单已结 · 自由巡查'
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
  begin(resume = false) {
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
      this.hp = this.maxHp
      this.room = areaAt(x, z)?.id ?? 'lobby'
      this.invulnerable = 2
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
  private burst(point: Point, color = mint) {
    this.particles.push({ x: point.x, z: point.z, time: 0.46, color })
  }
  private sync() {
    this.porter.alive = this.deliveries >= 1
    this.foreman.alive = this.complete
    this.prompt = this.getPrompt()
    this.onChange()
  }
  private progress() {
    this.sync()
    this.save()
  }
  private deposit() {
    if (this.repaired && this.doors.shortcut && !this.complete) {
      this.complete = true
      this.burst(this.foreman)
      sound.victoryFanfare()
      this.talk(
        '老栓 · 二号门卫',
        '噗——！总算出来了。维修班也回去了。他们说，堵住主泵的是我嚼的口香糖。',
        '对了，你在下面跑那么远，怎么从我身后的门回来了？这扇门我可守了十二年。',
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
    const check = (label: string, action: () => void) => ({ key: 'E', label, action })
    const mop = (label: string) => ({ key: 'F', label })
    if (near(p, intake, 1.72))
      return check(
        this.carrying ? '送入回收斗' : this.repaired && !this.complete ? '检查回收斗' : '查看回收斗',
        () => this.deposit(),
      )
    if (!this.carrying && this.remainingSouls.some((s) => near(p, s, 1.9))) return mop('扫起工友的残骸')
    if (this.porter.alive && near(p, this.porter, 1.28))
      return check('和豆丁说话', () =>
        this.talk(
          '豆丁 · 一号门卫',
          this.complete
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
    return null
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
      if (i >= 0 || sources.some(inReach)) {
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
    if (this.aim !== null) p.facing = this.aim
    else if (enemy || target) p.facing = direction(p, enemy || target!)
    p.swing = 1
    this.swingHit = false
    sound.mopSweep()
  }
  fling() {
    const p = this.player
    if (this.dialogue || this.phase !== 'play' || p.swing > 0 || p.roll > 0) return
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
    this.invulnerable = Math.max(this.invulnerable, 0.39)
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
          p.hurt = 1
          this.invulnerable = 1.1
          this.shake = 0.24
          this.hp--
          sound.playerHurt()
          this.burst(p, '#ff825c')
          if (this.hp <= 0) this.setPhase('down')
          this.onChange()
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
      move(p, Math.sin(this.rollAngle) * dt * 8, Math.cos(this.rollAngle) * dt * 8, this.doors)
    } else {
      if (!p.swing) p.facing = this.aim ?? (len ? Math.atan2(this.dx, this.dz) : p.facing)
      if (len) {
        const speed = ((p.swing ? 2.2 : 4.75) * dt) / len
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
