import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { assemble, brass, copper, cream, deep, flat, ink, lilac, red, teal, violet } from './machines/parts';

export { Reviver } from './machines/Reviver';

function Enamel({ geometry }: { geometry: THREE.BufferGeometry }) {
  return (
    <mesh geometry={geometry} castShadow receiveShadow>
      <meshStandardMaterial vertexColors roughness={.45} metalness={.11} />
    </mesh>
  );
}

function Indicator({ geometry, on }: { geometry: THREE.BufferGeometry; on: boolean }) {
  const color = on ? '#53ffd2' : '#ff9931';
  return (
    <mesh geometry={geometry}>
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.2} />
    </mesh>
  );
}

const hopper = assemble(p => {
  p.drum(deep, [0, .12, 0], .45, .21, undefined, .51, 8);
  p.drum(brass, [0, .247, 0], .441, .083);
  p.drum(copper, [0, .36, 0], .32, .22);
  // Lathed profiles leave an open, recessed throat.
  p.add(teal, new THREE.LatheGeometry(
    [[.3, .416], [.6, .745], [.605, .83], [.54, .83], [.252, .51]]
      .map(([x, y]) => new THREE.Vector2(x, y)), 32
  ), [0, 0, 0]);
  p.ring(brass, [0, .85, 0], .585, .079);
  p.drum(ink, [0, .477, 0], .26, .068);
  p.ring(deep, [0, .559, 0], .292, .035);
  for (const s of [-1, 1]) {
    p.box(copper, [.607 * s, .8, 0], [.17, .17, .25], .04);
    p.drum(cream, [.617 * s, .889, 0], .05, .052, undefined, .05, 6);
    p.box(cream, [.069 * s, .684, .474], [.196, .063, .055], .016, [.64, 0, s * .56]);
  }
});
const hopperRing = assemble(p => p.ring(cream, [0, .636, 0], .359, .024));

export function Intake() {
  return <group>
    <Enamel geometry={hopper} />
    <Indicator geometry={hopperRing} on={false} />
  </group>;
}

const posts = assemble(p => {
  p.box(deep, [0, .038, 0], [3.22, .076, .36]);
  p.box(ink, [0, .067, 0], [3.05, .031, .215]);
  for (const x of [-1.55, 1.55]) {
    p.box(deep, [x, .93, 0], [.331, 1.78, .375], .064);
    p.box(teal, [x, .94, .165], [.202, 1.51, .122]);
    p.box(brass, [x, .94, .225], [.05, 1.42, .036], .012);
    p.box(copper, [x, .175, 0], [.47, .34, .5], .06);
    p.box(brass, [x, .323, 0], [.468, .086, .493]);
    p.box(brass, [x, 1.672, 0], [.455, .15, .485]);
    p.box(deep, [x, 1.768, 0], [.431, .137, .472]);
    p.ring(copper, [x, 1.837, 0], .171, .043);
  }
});
const postLamps = assemble(p => {
  for (const x of [-1.55, 1.55]) p.ball(cream, [x, 1.852, 0], [.158, .184, .158]);
});
const grille = assemble(p => {
  for (let i = -3; i <= 3; ++i) {
    const x = i * .398;
    p.box(deep, [x, .844, 0], [.14, 1.635, .138]);
    p.drum(copper, [x, 1.6, 0], .098, .123);
    p.drum(brass, [x, 1.787, 0], .01, .28, undefined, .139, 5);
    p.drum(brass, [x, .239, 0], .094, .103);
  }
  for (const y of [.526, 1.37]) {
    p.box(teal, [0, y, 0], [2.955, .132, .206]);
    for (const x of [-1.19, -.396, .396, 1.19]) p.drum(brass, [x, y, .112], .048, .037, flat);
  }
  p.drum(copper, [0, .971, .126], .42, .17, flat, .42, 8);
  p.drum(brass, [0, .971, .218], .365, .053, flat, .365, 8);
  p.drum(ink, [0, 1.031, .248], .113, .027, flat);
  p.drum(ink, [0, .888, .248], .047, .201, undefined, .096, 8);
});

export function Gate({ open }: { open: boolean }) {
  const door = useRef<THREE.Group>(null);
  const initialY = useRef(open ? -2 : 0);
  useFrame((_, dt) => {
    if (!door.current) return;
    const pos = door.current.position;
    pos.y = THREE.MathUtils.damp(pos.y, open ? -2 : 0, 8, dt);
    door.current.visible = pos.y > -1.92;
  });
  return <group>
    <Enamel geometry={posts} />
    <Indicator geometry={postLamps} on={open} />
    <group ref={door} position-y={initialY.current}>
      <Enamel geometry={grille} />
    </group>
  </group>;
}

const axle = assemble(p => {
  p.drum(ink, [0, .068, 0], .6, .125, undefined, .65);
  p.drum(deep, [0, .138, 0], .545, .064);
  p.ring(teal, [0, .15, 0], .489, .043);
  p.drum(copper, [0, .188, 0], .174, .167);
});

const wheel = assemble(p => {
  p.ring(copper, [0, .26, 0], .522, .105);
  p.ring(brass, [0, .34, 0], .529, .098);
  for (let i = 0; i < 10; ++i) {
    const a = i * Math.PI / 5;
    p.box(brass, [.673 * Math.sin(a), .303, .673 * Math.cos(a)], [.205, .201, .254], .034, [0, a, 0]);
    if (i % 2 === 0) {
      p.box(copper, [.316 * Math.sin(a), .284, .316 * Math.cos(a)], [.142, .141, .397], .03, [0, a, 0]);
      p.ball(cream, [.53 * Math.sin(a), .437, .53 * Math.cos(a)], [.045, .03, .045]);
    }
  }
  p.drum(brass, [0, .33, 0], .232, .155);
  p.drum(teal, [0, .434, 0], .171, .066, undefined, .171, 6);
  p.box(ink, [0, .467, 0], [.194, .023, .046]);
});
const jam = assemble(p => {
  p.ball(violet, [-.072, .396, .239], [.57, .181, .386]);
  p.ball(violet, [.434, .388, .136], [.283, .129, .211]);
  p.ball(violet, [-.368, .35, .511], [.261, .142, .232]);
  p.ball(violet, [.048, .376, -.205], [.288, .139, .325]);
  p.ball(lilac, [-.213, .567, .228], [.133, .041, .062]);
  p.ball(lilac, [.311, .504, .097], [.059, .046, .056]);
});
export function Rotor({ stuck }: { stuck: boolean }) {
  const gear = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (gear.current && !stuck) gear.current.rotation.y += dt * 1.17;
  });
  return <group>
    <Enamel geometry={axle} />
    <group ref={gear}><Enamel geometry={wheel} /></group>
    {stuck && <mesh geometry={jam} castShadow>
      <meshStandardMaterial vertexColors roughness={.24} emissive="#3e0753" />
    </mesh>}
  </group>;
}

const consoleBase = assemble(p => {
  p.box(deep, [0, .132, 0], [.838, .26, .612], .075);
  p.box(brass, [0, .234, 0], [.819, .084, .585]);
  p.box(teal, [0, .285, 0], [.73, .103, .528]);
  p.box(ink, [0, .341, 0], [.547, .04, .173]);
  p.drum(copper, [0, .354, 0], .161, .376, flat);
  p.drum(brass, [0, .354, .195], .075, .036, flat, .075, 6);
});
const handle = assemble(p => {
  p.drum(brass, [0, .332, 0], .055, .482);
  p.drum(cream, [0, .495, 0], .081, .097);
  p.ball(red, [0, .62, 0], [.155, .162, .167]);
  p.ball(cream, [-.046, .689, .136], [.035, .034, .027]);
});
const consoleLamp = assemble(p => p.box(cream, [0, .145, .309], [.399, .071, .038], .018));

export function Lever({ on }: { on: boolean }) {
  const grip = useRef<THREE.Group>(null);
  const initialAngle = useRef(on ? -.52 : .52);
  useFrame((_, dt) => {
    if (grip.current) grip.current.rotation.z = THREE.MathUtils.damp(grip.current.rotation.z, on ? -.52 : .52, 15, dt);
  });
  return <group>
    <Enamel geometry={consoleBase} />
    <Indicator geometry={consoleLamp} on={on} />
    <group ref={grip} position={[0, .352, 0]} rotation-z={initialAngle.current}>
      <Enamel geometry={handle} />
    </group>
  </group>;
}

const toolbox = assemble(p => {
  p.box(deep, [0, .109, 0], [1.135, .199, .681], .068);
  p.box(red, [0, .287, 0], [1.128, .31, .67], .074);
  p.box(copper, [0, .431, 0], [1.18, .09, .714]);
  p.box('#fa7338', [0, .525, 0], [1.167, .159, .702], .079);
  for (const x of [-.381, .381]) {
    p.box(brass, [x, .366, 0], [.112, .491, .722]);
    p.box(ink, [x, .42, .363], [.158, .183, .054]);
    p.box(cream, [x, .42, .394], [.104, .111, .04]);
  }
  for (const x of [-.231, .231]) p.box(brass, [x, .676, -.097], [.087, .169, .122]);
  p.box(ink, [0, .76, -.097], [.53, .114, .138], .041);
  // Raised upgrade mark, readable from above.
  for (const s of [-1, 1]) p.box(cream, [s * .084, .615, .164], [.238, .045, .076], .016, [0, -s * .596, 0]);
  p.box(cream, [0, .611, .204], [.077, .043, .202]);
});

export function Toolbox() {
  return <Enamel geometry={toolbox} />;
}
