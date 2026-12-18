import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { assemble, brass, copper, cream, deep, flat, ink, lilac, mint, red, teal, violet } from './parts';

type Mode = 'idle' | 'blocked' | 'fixed';

const plumbing = assemble(p => {
  p.box(ink, [0, .1, 0], [2.76, .2, 1.55], .1);
  p.box(teal, [0, .23, 0], [2.65, .26, 1.45], .11);
  p.drum(copper, [0, .24, .12], .89, .21, undefined, .95);
  for (const s of [-1, 1]) {
    const x = s * 1.25;
    p.pipe(copper, .169, [
      [x, .25, .13], [x, .65, .13], [x, 1.92, -.24],
      [x, 2.35, -.27], [s * 1.1, 2.61, -.27], [s * .65, 2.61, -.27]
    ]);
    p.drum(deep, [x, .5, .13], .24, .4);
    p.drum(brass, [x, .7, .13], .26, .13);
    p.drum(teal, [x, 1.33, -.05], .19, .79, [-.28, 0, 0]);
    for (const i of [-1, 1]) {
      p.drum(brass, [x, 1.33 + i * .37, -.05 - i * .11], .219, .115, [-.28, 0, 0]);
    }
    p.drum(brass, [x, 2.14, -.26], .205, .11);
    p.drum(brass, [s * .93, 2.62, -.27], .21, .12, [0, 0, 1.57]);
    p.box(copper, [s * 1.08, .28, .59], [.42, .32, .22], .07);
    p.ball(brass, [s * 1.08, .43, .59], [.085, .056, .085]);
  }
  p.pipe(deep, .1, [[1.24, 1.38, -.1], [1.28, 1.43, .29], [1.22, 1.67, .36]]);
});

// Lean the glass barrel back so its lid doesn't hide the occupant in the game camera.
const vessel = assemble(p => {
  p.drum(deep, [0, -1.14, 0], .853, .35, undefined, .91);
  p.drum(teal, [0, -1.08, 0], .865, .2);
  p.drum(ink, [0, -.93, 0], .74, .09);
  p.drum(mint, [0, -.872, 0], .6, .04);
  p.drum(teal, [0, 1.07, 0], .779, .26, undefined, .865);
  for (const s of [-1, 1]) {
    p.ring(brass, [0, s * .94, 0], .784, .081);
    p.ring(copper, [0, s * 1.17, 0], .806, .045);
    p.drum(deep, [s * .762, 0, 0], .081, 1.85);
    p.drum(brass, [s * .762, 0, .056], .035, 1.85);
    p.drum(brass, [s * .55, 0, -.52], .05, 1.85);
    for (let i = -2; i <= 2; i++) {
      p.ball(cream, [.815 * Math.sin(i * .55), s * 1.06, .815 * Math.cos(i * .55)], [.06, .06, .06]);
    }
  }
  p.ball(teal, [0, 1.13, 0], [.76, .275, .76]);
  p.ring(brass, [0, 1.32, 0], .414, .047);
  p.drum(deep, [0, 1.4, 0], .289, .16);
  p.ring(brass, [0, 1.47, 0], .244, .05);

  // Paired brass devil horns atop the boiler.
  for (const s of [-1, 1]) {
    p.drum(copper, [s * .61, 1.28, .02], .18, .15, [0, 0, -s * .59]);
    p.drum(brass, [s * .735, 1.435, .02], .095, .32, [0, 0, -s * .72], .16);
    p.drum(cream, [s * .85, 1.635, .02], .008, .29, [0, 0, -s * .135], .115);
  }

  // Backplate behind the transparent window, plus the edge reflections.
  p.add(deep, new THREE.CylinderGeometry(.761, .761, 1.85, 24, 1, true, 1.56, Math.PI), [0, 0, 0]);
  p.ball('#d1fff6', [-.634, .31, .396], [.034, .39, .035]);
  p.ball('#d1fff6', [-.634, -.24, .396], [.03, .096, .03]);
  p.ball(mint, [.662, -.31, .35], [.03, .38, .028]);
});

const dial = assemble(p => {
  p.drum(ink, [0, 0, 0], .349, .23, flat);
  p.ring(brass, [0, 0, .1], .314, .055, [0, 0, 0]);
  p.drum(cream, [0, 0, .121], .285, .044, flat);
  for (let i = -3; i <= 3; i++) {
    const a = i * .55;
    p.box(i > 1 ? red : deep, [.22 * Math.sin(a), .22 * Math.cos(a), .145],
      [.025, .069, .018], .006, [0, 0, -a]);
  }
  p.drum(copper, [0, 0, .167], .05, .04, flat);
});

const valve = assemble(p => {
  p.drum(deep, [0, 0, 0], .132, .31, flat);
  p.ring(red, [0, 0, .18], .253, .052, [0, 0, 0]);
  for (const a of [0, Math.PI / 3, -Math.PI / 3]) {
    p.box(red, [0, 0, .18], [.055, .5, .054], .02, [0, 0, a]);
  }
  p.drum(brass, [0, 0, .2], .084, .085, flat, .084, 6);
});

const leak = assemble(p => {
  p.ball(violet, [-.36, -.82, .34], [.52, .2, .54]);
  p.ball(violet, [.26, -.86, .52], [.359, .12, .33]);
  p.ball(violet, [-.38, -1.035, .781], [.18, .36, .14]);
  p.ball(lilac, [-.464, -.74, .73], [.058, .05, .047]);
  p.ball(violet, [-1.02, .78, .12], [.42, .18, .26]);
  p.ball(violet, [-1.27, .66, .18], [.14, .31, .14]);
  p.ball(lilac, [-1.26, .881, .253], [.081, .054, .066]);
});

const ghost = (awake: boolean) => assemble(p => {
  const glow = awake ? '#89fff0' : '#fff5d9';
  p.ball(glow, [0, 0, 0], [.397, .392, .325]);
  for (const s of [-1, 1]) {
    p.ball(glow, [.385 * s, -.091, 0], [.1, .156, .094], [0, 0, s * (awake ? -.84 : .54)]);
    p.ball(ink, [.131 * s, .015, .31], [.045, awake ? .092 : .016, .031], [0, 0, -.23 * s]);
    p.ball('#ff8f7b', [.219 * s, -.064, .259], [.051, .027, .028]);
  }
  for (const x of [-.218, 0, .218]) p.ball(glow, [x, -.25, 0], [.133, .159, .186]);
  p.ball(ink, [0, -.084, .32], [.033, awake ? .037 : .022, .016]);
  p.ring(brass, [0, .486, 0], .184, .033, [.12, 0, -.15]);
});

const awake = ghost(true), sleepy = ghost(false);
const lamps = assemble(p => {
  p.ball('#ffffff', [0, 1.49, 0], [.215, .22, .215]);
  for (const s of [-1, 1]) p.ring('#ffffff', [0, .91 * s, 0], .742, .037);
});

export function Reviver({ mode }: { mode: Mode }) {
  const spirit = useRef<THREE.Group>(null);
  const needle = useRef<THREE.Group>(null);
  const fixed = mode === 'fixed';
  const blocked = mode === 'blocked';
  const lamp = fixed ? '#5affdd' : blocked ? '#ec6cff' : '#ffbe45';
  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    if (spirit.current) {
      spirit.current.position.y = (fixed ? .11 : -.17) + (fixed ? .083 : .042) * Math.sin(t * 2.25);
      spirit.current.rotation.z = Math.sin(t * 1.6) * .067;
    }
    if (needle.current) {
      const target = fixed ? -.2 : blocked ? -1.49 : 1.24;
      needle.current.rotation.z = THREE.MathUtils.damp(
        needle.current.rotation.z, target + (blocked ? .16 : .035) * Math.sin(t * 13), 10, dt
      );
    }
  });

  return (
    <group>
      <mesh geometry={plumbing} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={.49} metalness={.16} />
      </mesh>
      <group position={[0, 1.61, 0]} rotation={[-.226, 0, 0]}>
        <mesh geometry={vessel} castShadow receiveShadow>
          <meshStandardMaterial vertexColors roughness={.45} metalness={.12} side={THREE.DoubleSide} />
        </mesh>
        <mesh geometry={lamps}>
          <meshStandardMaterial color={lamp} emissive={lamp} emissiveIntensity={1.4} />
        </mesh>
        <mesh>
          <cylinderGeometry args={[.755, .755, 1.84, 40, 1, true, -Math.PI / 2, Math.PI]} />
          <meshStandardMaterial transparent depthWrite={false} opacity={.2} color={fixed ? mint : blocked ? lilac : '#68ffff'} roughness={.15} />
        </mesh>
        <group ref={spirit} position={[0, 0, .16]}>
          <mesh rotation={[-.49, 0, 0]} geometry={fixed ? awake : sleepy}>
            <meshStandardMaterial vertexColors emissive={fixed ? '#0f5c4c' : '#432e20'} roughness={.57} />
          </mesh>
        </group>
        {blocked && <mesh geometry={leak} castShadow>
          <meshStandardMaterial vertexColors roughness={.28} emissive="#32044b" />
        </mesh>}
      </group>
      <mesh geometry={valve} position={[-1.236, 1.4, .128]} rotation={[-.64, 0, 0]} castShadow>
        <meshStandardMaterial vertexColors roughness={.43} />
      </mesh>
      <group position={[1.21, 1.83, .423]} rotation={[-.78, 0, 0]}>
        <mesh geometry={dial} castShadow>
          <meshStandardMaterial vertexColors roughness={.56} />
        </mesh>
        <group ref={needle}>
          <mesh position={[0, .095, .163]}>
            <boxGeometry args={[.036, .22, .024]} />
            <meshStandardMaterial color={red} />
          </mesh>
        </group>
      </group>
    </group>
  );
}
