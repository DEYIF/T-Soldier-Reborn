import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { blink, type ClayActor } from './actors/clay';
import { crew } from './actors/crew';

type Props = { actor: ClayActor; kind: 'sludge' | 'porter' | 'foreman' };
const eyeMaterial = new THREE.MeshBasicMaterial({ vertexColors: true });
const warm = new THREE.Color('#ff4d10'), hit = new THREE.Color('#ffd3f1');
const { smoothstep } = THREE.MathUtils;

export function EnemyClay({ actor, kind }: Props) {
  const root = useRef<THREE.Group>(null!);
  const figure = useRef<THREE.Group>(null!);
  const eyes = useRef<THREE.Mesh>(null!);
  const coating = useRef<THREE.MeshStandardMaterial>(null!);
  const offset = useRef(actor.x * 1.27 + actor.z * 0.834);
  const slime = kind === 'sludge';
  const model = crew[kind];

  useFrame(({ clock }) => {
    root.current.visible = actor.alive;
    if (!actor.alive) return;
    root.current.position.set(actor.x, actor.y, actor.z);
    root.current.rotation.y = actor.facing;
    const t = clock.elapsedTime + offset.current;
    const pace = Math.sin(t * (slime ? 5.2 : 2.9));
    const hop = Math.max(0, Math.sin(t * 11.7)) * actor.move;
    const recoil = Math.sin(actor.hurt * Math.PI);
    // Anticipate a bite by compressing, then spring forward at impact.
    const windup = Math.sin(actor.swing * Math.PI);
    const bite = smoothstep(actor.swing, 0.77, 1);
    const height = 1 + pace * (slime ? 0.063 : 0.022) + 0.143 * hop - 0.21 * windup - 0.22 * recoil;
    const width = 1 / Math.sqrt(height) * (slime ? 1 : kind === 'porter' ? 1.062 : 1.17);
    figure.current.position.set(0, 0.126 * hop + 0.08 * recoil, 0.34 * bite - windup * 0.089);
    figure.current.rotation.set((slime ? -0.112 : -0.06) + 0.312 * bite - 0.157 * recoil,
      0.114 * Math.sin(t * 1.64), 0.042 * Math.sin(t * 3.24));
    figure.current.scale.set(width, height * (slime ? 1.095 : kind === 'porter' ? 1.06 : 1.158), width);
    eyes.current.scale.y = blink(t + 130) * (1 - 0.85 * recoil);
    coating.current.emissive.copy(actor.hurt ? hit : warm);
    coating.current.emissiveIntensity = actor.hurt * 1.025 + actor.swing * 0.818;
  });

  return (
    <group ref={root} visible={actor.alive} position={[actor.x, actor.y, actor.z]} rotation-y={actor.facing}>
      <group ref={figure}>
        <mesh geometry={model.body} castShadow>
          <meshStandardMaterial ref={coating} vertexColors roughness={slime ? 0.316 : 0.675} />
        </mesh>
        <mesh ref={eyes} geometry={model.eyes} position-y={model.eyeHeight} material={eyeMaterial} dispose={null} />
      </group>
    </group>
  );
}
