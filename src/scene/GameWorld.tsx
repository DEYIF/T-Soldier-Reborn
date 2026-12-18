import { useCallback, useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as T from 'three'
import type { Shift } from '../game/shift'
import {
  archive,
  coils,
  gates,
  intake,
  reviver,
  rotors,
  shortcut,
  souls,
  sources,
  stash,
  tool,
} from '../levels/layout'
import { Gate, Intake, Lever, Reviver, Rotor, Toolbox } from './Machines'
import { TileMap3D } from './TileMap3D'
import { EnemyClay } from './EnemyClay'
import { PlayerClay } from './PlayerClay'
import { VfxLayer, Spill, Spot } from './VfxLayer'
import { Battle } from './Battle'
import { Fields } from './Fields'
import { Works } from './Works'
import { Traps } from './Traps'
import { Parcels } from './Parcels'
import { sound } from '../game/audio'
import { skillColor } from '../game/campaign'

const showcase = {
  x: 0,
  y: 0,
  z: 1.3,
  facing: -0.19,
  move: 0,
  roll: 0,
  swing: 0,
  hurt: 0,
  loaded: false,
  alive: true,
}
const plane = new T.Plane(new T.Vector3(0, 1, 0), 0)
function Follow({ game }: { game: Shift }) {
  const sun = useRef<T.DirectionalLight>(null!)
  const center = useRef(new T.Vector3())
  const { gl, camera, raycaster } = useThree()
  const pointer = useRef<T.Vector2 | null>(null)
  const floorPoint = useRef(new T.Vector3())
  const aimAtPointer = useCallback(() => {
    if (!pointer.current || game.phase !== 'play' || game.dialogue) return
    raycaster.setFromCamera(pointer.current, camera)
    const point = raycaster.ray.intersectPlane(plane, floorPoint.current)
    if (!point) return
    const dx = point.x - game.player.x
    const dz = point.z - game.player.z
    // Keep the last heading when the pointer is directly under the player's feet.
    if (Math.hypot(dx, dz) > 0.06) game.aim = Math.atan2(dx, dz)
  }, [game, camera, raycaster])

  useEffect(() => {
    const canvas = gl.domElement
    function track(e: PointerEvent) {
      if (game.phase !== 'play' || game.dialogue) return
      const rect = canvas.getBoundingClientRect()
      pointer.current ??= new T.Vector2()
      pointer.current.set(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        1 - (2 * (e.clientY - rect.top)) / rect.height,
      )
      aimAtPointer()
    }
    function reset() {
      pointer.current = null
      game.aim = null
    }
    function click(e: PointerEvent) {
      if (game.phase !== 'play' || (e.button !== 0 && e.button !== 2)) return
      track(e)
      if (e.button === 2) game.fling()
      else game.sweep()
    }
    function prevent(e: Event) {
      e.preventDefault()
    }
    window.addEventListener('pointermove', track)
    window.addEventListener('blur', reset)
    document.documentElement.addEventListener('pointerleave', reset)
    canvas.addEventListener('pointerdown', click)
    canvas.addEventListener('contextmenu', prevent)
    return () => {
      window.removeEventListener('pointermove', track)
      window.removeEventListener('blur', reset)
      document.documentElement.removeEventListener('pointerleave', reset)
      canvas.removeEventListener('pointerdown', click)
      canvas.removeEventListener('contextmenu', prevent)
    }
  }, [gl, game, aimAtPointer])

  useFrame(({ clock, size }, delta) => {
    sound.score(
      game.phase === 'title' ? 'title' : game.zone,
      !!game.combat.boss,
      game.phase === 'title' || game.phase === 'play',
    )
    const dt = Math.min(delta, 0.09)
    for (let t = 0; t < dt; t += 1 / 60) game.tick(Math.min(dt - t, 1 / 60))
    const ratio = size.width / size.height
    const p = game.player
    const c = center.current
    if (game.phase === 'title') {
      pointer.current = null
      const narrow = ratio < 1.12
      const scale = narrow ? Math.min(2, 1.2 / ratio) : 1
      c.set(narrow ? 0.24 : 0.28 - ratio * 0.46, 0.83 - (narrow ? 0.37 : 0), 1.3)
      camera.position.set(
        c.x + 0.33 * Math.sin(clock.elapsedTime * 0.32),
        c.y + 1.19 * scale,
        c.z + 4.18 * scale,
      )
    } else {
      // On the return bridge, frame the lever, familiar machine and gate together.
      const reveal = game.doors.shortcut
        ? 1 - T.MathUtils.smoothstep(Math.hypot((p.x - 3) * 1.3, p.z + 7), 2.6, 5.4)
        : 0
      const desired = new T.Vector3(p.x - 1.1 * reveal, 0.25, p.z - 0.42 + 2.6 * reveal)
      c.lerp(desired, c.distanceTo(desired) > 5 ? 1 : 1 - Math.exp(-9 * dt))
      const scale = Math.max(1.06, Math.min(1.48, 1.42 / ratio)) + 0.1 * reveal
      camera.position.set(c.x + game.shake * (Math.random() - 0.5), c.y + 10.85 * scale, c.z + 9.3 * scale)
    }
    camera.lookAt(c)
    // A stationary cursor still points somewhere new when the camera follows a moving player.
    if (pointer.current && game.phase === 'play' && !game.dialogue) {
      camera.updateMatrixWorld()
      aimAtPointer()
      if (!p.roll && game.aim !== null) p.facing = game.aim
    }
    const light = sun.current
    light.position.set(c.x - 5, 12, c.z + 5)
    light.target.position.copy(c)
    light.target.updateMatrixWorld()
  }, -2)
  return (
    <>
      <directionalLight
        ref={sun}
        castShadow
        color="#ffe2aa"
        intensity={2.23}
        shadow-mapSize={[1536, 1536]}
        shadow-bias={-0.00036}
        shadow-normalBias={0.032}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
        shadow-camera-near={1}
        shadow-camera-far={35}
      />
      <hemisphereLight color="#fff6de" groundColor="#c090ac" intensity={1.66} />
      <directionalLight position={[2, 4, -8]} intensity={1.36} color="#aadffd" />
    </>
  )
}

function Warning({ enemy }: { enemy: Shift['enemies'][number] }) {
  const ring = useRef<T.Mesh>(null!)
  useFrame(() => {
    ring.current.visible = enemy.alive && (enemy.wind > 0 || enemy.trapped > 0)
    if (!ring.current.visible) return
    ring.current.position.set(enemy.x, 0.079, enemy.z)
    ring.current.scale.setScalar(enemy.trapped ? 0.6 : 1.42)
    ;(ring.current.material as T.MeshBasicMaterial).color.set(enemy.trapped ? '#d67fff' : '#ff5739')
  })
  return (
    <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[0.91, 1, 32]} />
      <meshBasicMaterial transparent opacity={0.84} />
    </mesh>
  )
}

function Crate() {
  return (
    <group>
      <mesh castShadow receiveShadow position={[0, 0.47, 0]}>
        <cylinderGeometry args={[0.51, 0.5, 0.92, 10]} />
        <meshStandardMaterial color="#95593a" />
      </mesh>
      {[0.18, 0.81].map((y) => (
        <mesh castShadow key={y} position={[0, y, 0]}>
          <cylinderGeometry args={[0.535, 0.535, 0.15, 10]} />
          <meshStandardMaterial color="#475255" />
        </mesh>
      ))}
      <mesh position={[0, 0.95, 0]}>
        <cylinderGeometry args={[0.31, 0.31, 0.04, 10]} />
        <meshStandardMaterial color="#bd895a" />
      </mesh>
    </group>
  )
}

function Cast({ game: g }: { game: Shift }) {
  return (
    <>
      <PlayerClay actor={g.player} tint={g.element === 'glue' ? undefined : skillColor(g.element)} />
      <Fields game={g} />
      <Traps game={g} />
      <Parcels game={g} />
      <Battle game={g} />
      <Works game={g} />
      <EnemyClay actor={g.porter} kind="porter" />
      <EnemyClay actor={g.foreman} kind="foreman" />
      {g.enemies.map((e, i) => (
        <group key={i}>
          <EnemyClay actor={e} kind="sludge" />
          <Warning enemy={e} />
        </group>
      ))}
      {g.spills.map((s, i) => (
        <Spill point={s} key={i} />
      ))}
      {sources.map((s, i) => (
        <Spill point={s} source key={i} />
      ))}
      {g.remainingSouls.map((s) => (
        <Spill point={s} soul key={s.x} />
      ))}
      {!g.upgrade && (
        <group position={[tool.x, 0, tool.z]}>
          <Toolbox />
          <Spot point={{ x: 0, z: 0 }} height={1.48} />
        </group>
      )}
      {!g.bonus && (
        <group position={[stash.x, 0, stash.z]}>
          <Toolbox />
          <Spot point={{ x: 0, z: 0 }} height={1.48} />
        </group>
      )}
      {!g.carrying && g.remainingSouls.map((s) => <Spot point={s} key={'badge' + souls.indexOf(s)} />)}
      {(g.carrying || (g.doors.shortcut && !g.complete)) && <Spot point={intake} height={1.65} />}
      {g.repaired && !g.doors.shortcut && <Spot point={shortcut} height={1.75} />}
      <VfxLayer game={g} />
    </>
  )
}

export function GameWorld({ game: g }: { game: Shift; revision: number }) {
  const title = g.phase === 'title'
  return (
    <>
      <color attach="background" args={['#102937']} />
      <fog attach="fog" args={['#133240', title ? 4 : 16, title ? 12 : 29]} />
      <Follow game={g} />
      <TileMap3D />
      <group position={[reviver.x, 0, reviver.z]}>
        <Reviver mode={title ? 'idle' : g.mode} />
        <pointLight
          position={[0, 2.15, 1.1]}
          distance={4.6}
          color={g.mode === 'blocked' ? '#db64fe' : '#70ffed'}
          intensity={6}
        />
      </group>
      <group position={[intake.x, 0, intake.z]}>
        <Intake />
      </group>
      {coils.map((s) => (
        <group key={s.x} position={[s.x, 0, s.z]}>
          <Crate />
        </group>
      ))}
      {gates.map((d) => (
        <group key={d.id} position={[d.x, 0, d.z]} rotation={[0, d.side ? Math.PI / 2 : 0, 0]}>
          <Gate open={!title && g.doors[d.id]} />
        </group>
      ))}
      {rotors.map((r) => (
        <group key={r.id} position={[r.x, 0, r.z]}>
          <Rotor stuck={g.isStuck(r.id)} />
        </group>
      ))}
      <group position={[shortcut.x, 0, shortcut.z]}>
        <Lever on={g.doors.shortcut} />
      </group>
      <group position={[archive.x, 0, archive.z]}>
        <Lever on={g.doors.back} />
      </group>
      {title ? <PlayerClay actor={showcase} /> : <Cast game={g} />}
    </>
  )
}
