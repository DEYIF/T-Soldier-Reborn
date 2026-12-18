import { nodes } from '../levels/castle.ts'
import { clearLine, distance } from './collision.ts'
import type { Prompt, Shift } from './shift.ts'

const roster: Record<string, [string, number, number, string]> = {
  bathA: [
    'lobby',
    -5.28,
    -2.91,
    '上面问我，洗衣管为什么通向大厅。我说，因为当年画图的也是个想早点打卡的人。',
  ],
  bathH: ['drain', -11.2, 2.6, '从紫胶上走过去只会脏鞋。把胶甩到矿井的尖刺上，脏的可就是尖刺了。'],
  forgeD: ['tools', -11.24, -16.15, '铸铁桶底原来是我的平底锅。你要是敲响三支音叉，厨房就免费给你煎个蛋。'],
  forgeO: ['drain', -18.9, -2.94, '我用那枚听话的铁盖挡过一锅热汤。后来才知道那叫搪瓷桶盖。'],
  gardenE: ['cloister', 10.99, -2.88, '工牌种在地里，长出了工资单。一阵风吹过，扣完税只剩这片叶子。'],
  gardenL: ['cloister', 18.88, -2.63, '一层胶、一点火。咦？你也想到了？千万别在花圃里试。'],
  mineF: ['tools', -17.76, -10.16, '冰冻的怪用拖把敲得碎。换空响铃也行，我们矿上叫它远程碎冰。'],
  millG: ['cloister', 11.47, 2.77, '错投的包裹退回来三回了。你能帮我吹过蓝槽吗？温室那箱……记得轻点。'],
  iceD: ['vault', 17.4, -10.03, '你能拿霜绒套把高温闸也冷下来。别冷太久，里面还有我的盒饭。'],
  iceL: ['vault', 12.23, -16.16, '我把六张错投单贴在包裹边了。红按钮能退货，别的部门都没有这待遇。'],
  stormH: ['pump', -4.96, -16.05, '打卡机快了一分钟。我把它调准，整个早班居然都迟到了。'],
  stormI: ['pump', 4.86, -10.35, '拖把上的水能把电引到两座检修台上。我在前台演示过，现在调到泵房来了。'],
  coreA: [
    'lobby',
    4.74,
    -3.09,
    '我替你补好了考勤记录。你上月迟到的那次也补好了。别谢我，那天迟到的是整座城。',
  ],
  coreC: ['lobby', 4.85, 2.63, '花名册的最后一行空着。你是不是忘了把自己的名字也写上去？'],
}
export const crew = nodes
  .filter((n) => n.kind === 'friend')
  .map((n) => {
    const [room, x, z, line] = roster[n.room]
    return { id: n.id, name: n.label, room, x, z, line }
  })
export function greet(g: Shift): Prompt | null {
  if (!g.complete) return null
  const friend = crew.find(
    (n) =>
      n.room === g.room &&
      g.found.includes(n.id) &&
      distance(n, g.player) < 1.4 &&
      clearLine(g.player, n, g.doors),
  )
  if (!friend) return null
  return {
    key: 'E',
    label: '和' + friend.name + '说话',
    action: () => g.talk(friend.name + ' · 已归队', friend.line),
  }
}
