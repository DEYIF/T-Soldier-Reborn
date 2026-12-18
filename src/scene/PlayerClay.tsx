import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { blink, type ClayActor } from './actors/clay';
import { janitor } from './actors/janitor';

const { smoothstep, lerp, damp } = THREE.MathUtils;
const sweepAngle = 1.21;
const dry = new THREE.Color('#ffffff'), wet = new THREE.Color('#cc6fff');
const sweepDry = new THREE.Color('#dbfff9'), sweepWet = new THREE.Color('#f6b9ff');
const clay = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.64 });
const enamel = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.11 });
const eyes = new THREE.MeshBasicMaterial({ vertexColors: true });
const lens = new THREE.MeshStandardMaterial({ color: '#fff8d0', emissive: '#ffbf44', emissiveIntensity: 1.65 });
const glass = new THREE.SphereGeometry(1, 20, 12);

export function PlayerClay({ actor, tint }: { actor: ClayActor; tint?: string }) {
  const root = useRef<THREE.Group>(null!);
  const tumble = useRef<THREE.Group>(null!);
  const body = useRef<THREE.Group>(null!);
  const head = useRef<THREE.Group>(null!);
  const face = useRef<THREE.MeshStandardMaterial>(null!);
  const gaze = useRef<THREE.Mesh>(null!);
  const tails = useRef<THREE.Mesh>(null!);
  const palm = useRef<THREE.Mesh>(null!);
  const left = useRef<THREE.Mesh>(null!);
  const right = useRef<THREE.Mesh>(null!);
  const grip = useRef<THREE.Group>(null!);
  const sleeve = useRef<THREE.Mesh>(null!);
  const pole = useRef<THREE.Group>(null!);
  const fibers = useRef<THREE.Mesh>(null!);
  const fuzz = useRef<THREE.MeshStandardMaterial>(null!);
  const trail = useRef<THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>>(null!);
  const stride = useRef(0);
  const speed = useRef(0);

  useFrame(({ clock }, dt) => {
    root.current.visible = actor.alive;
    if (!actor.alive) return;
    const { x, y, z, facing, hurt, roll, swing, loaded } = actor;
    root.current.position.set(x, y, z);
    root.current.rotation.y = facing;
    const t = clock.elapsedTime;
    speed.current = damp(speed.current, actor.move, 19, dt);
    const step = speed.current;
    stride.current += Math.min(dt, 0.06) * (8 + 8.4 * step);
    const strideAngle = stride.current;
    const foot = Math.sin(strideAngle) * step;
    const lift = Math.cos(strideAngle) * step;
    const pant = Math.sin(t * 2.98) * (1 - step);
    const bob = Math.abs(foot) * 0.075 + pant * 0.013;
    const curl = Math.sin(roll * Math.PI);
    // Rotate about the hips, tucking the feet and keeping the helmet clear.
    tumble.current.rotation.x = roll > 0 ? (1 - roll) * Math.PI * 2 : 0;
    tumble.current.scale.set(1 + curl * 0.1, 1 - curl * 0.18, 1);
    tumble.current.position.y = 0.72 + 0.18 * curl;
    left.current.position.set(-0.133, Math.max(0, lift * 0.136), foot * 0.166);
    right.current.position.set(0.133, Math.max(0, -lift * 0.136), -foot * 0.166);
    left.current.rotation.x = -foot * 0.24;
    right.current.rotation.x = foot * 0.24;

    // Settle the head and scarf a little behind the shoulders.
    const p = 1 - swing;
    const press = smoothstep(p, 0, 0.18) * (1 - smoothstep(p, 0.654, 1));
    const swipe = smoothstep(p, 0.165, 0.63);
    const recoil = Math.sin(hurt * Math.PI);
    body.current.position.y = bob + recoil * 0.038;
    body.current.rotation.y = 0.095 * foot + (0.26 - 0.64 * swipe) * press;
    head.current.rotation.set(-0.16 + step * 0.085 + lift * 0.035 - recoil * 0.19,
      Math.sin(t * 1.74) * 0.065 - body.current.rotation.y * 0.55, -foot * 0.059 - 0.036 * pant);
    gaze.current.scale.y = blink(t) * (1 - 0.57 * recoil);
    face.current.emissiveIntensity = hurt * 1.8;
    tails.current.rotation.x = step * 0.54 + 0.11 * Math.sin(6 * t) + 0.16 * lift;
    palm.current.position.set(-0.306, 0.427 + lift * 0.038, 0.044 - 0.114 * foot - 0.135 * press);

    // The grip travels around the waist. Pitch the shaft down to reach the
    // floor, then keep the loose cotton vertical through the contact phase.
    const yaw = lerp(1.148 + foot * 0.145, sweepAngle - swipe * 2 * sweepAngle, press);
    const reach = 0.39 + 0.155 * press;
    const height = lerp(0.497 + bob - foot * 0.045, 0.536, press);
    grip.current.position.set(Math.sin(yaw) * reach, height, Math.cos(yaw) * reach);
    grip.current.rotation.y = yaw;
    grip.current.scale.setScalar(1 - 0.28 * curl);
    sleeve.current.scale.z = 0.823 + press * 0.589;
    const pitch = lerp(0.56 + lift * 0.063 + pant * 0.034 + curl * 0.37, 1.829, press);
    pole.current.rotation.x = pitch;
    fibers.current.rotation.x = Math.PI - pitch - (1 - press) * (0.417 + Math.sin(t * 3.3) * 0.095 + foot * 0.16);
    fibers.current.scale.set(1 + press * 0.1, loaded ? 1.05 : 0.98, 1 + press * 0.12);
    if (tint) fuzz.current.color.set(tint);
    else fuzz.current.color.copy(loaded ? wet : dry);
    fuzz.current.emissive.set(tint ?? '#ab2bfa');
    fuzz.current.emissiveIntensity = tint ? 0.36 : loaded ? 0.42 : 0;

    const arc = trail.current;
    arc.visible = p > 0.17 && p < 0.829;
    if (arc.visible) {
      const back = smoothstep(p, 0.359, 0.829);
      arc.geometry.setDrawRange(Math.round(back * 48) * 6, Math.round((swipe - back) * 48) * 6);
      if (tint) arc.material.color.set(tint);
      else arc.material.color.copy(loaded ? sweepWet : sweepDry);
      arc.material.opacity = press * 0.61;
    }
  });

  return (
    <group ref={root} position={[actor.x, actor.y, actor.z]} rotation-y={actor.facing} visible={actor.alive}>
      <group ref={tumble} position-y={0.72}>
        <group position-y={-0.72}>
          <group dispose={null}>
            <mesh ref={left} geometry={janitor.boot} material={enamel} castShadow />
            <mesh ref={right} geometry={janitor.boot} material={enamel} castShadow />
            <group ref={body}>
              <mesh geometry={janitor.coat} material={clay} castShadow />
              <mesh ref={tails} position={[-0.242, 0.596, -0.116]} geometry={janitor.tails} material={clay} castShadow />
              <mesh ref={palm} geometry={janitor.glove} material={clay} castShadow />
              <group ref={head} position={[0, 0.907, 0.01]}>
                <mesh geometry={janitor.face} castShadow>
                  <meshStandardMaterial ref={face} vertexColors roughness={0.73} emissive="#ff4933" emissiveIntensity={0} />
                </mesh>
                <mesh ref={gaze} geometry={janitor.eyes} material={eyes} />
                <group rotation-x={-0.13}>
                  <mesh geometry={janitor.helmet} material={enamel} castShadow />
                  <mesh geometry={glass} material={lens} position={[0, 0.317, 0.443]} scale={[0.083, 0.083, 0.043]} />
                </group>
              </group>
            </group>
            <group ref={grip}>
              <mesh ref={sleeve} geometry={janitor.sleeve} material={clay} castShadow />
              <mesh geometry={janitor.glove} material={clay} castShadow />
              <group ref={pole}>
                <mesh geometry={janitor.stick} material={clay} castShadow />
                <mesh ref={fibers} geometry={janitor.cotton} position-y={0.995} castShadow>
                  <meshStandardMaterial ref={fuzz} vertexColors roughness={0.77} emissive="#ab2bfa" emissiveIntensity={0} />
                </mesh>
              </group>
            </group>
          </group>
        </group>
      </group>
      <mesh ref={trail} visible={false} position-y={0.073} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[1.423, 1.559, 48, 1, -Math.PI / 2 + sweepAngle, -sweepAngle * 2]} />
        <meshBasicMaterial transparent depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}
