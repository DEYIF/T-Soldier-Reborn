import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** Mutable simulation snapshot. The scene reads it every frame, without React state. */
export interface ClayActor {
  x: number;
  y: number;
  z: number;
  facing: number;
  move: number;
  roll: number;
  swing: number;
  hurt: number;
  loaded: boolean;
  alive: boolean;
}

type Point = [number, number, number];
const origin: Point = [0, 0, 0];

/** Bake a single vertex-coloured mesh for each independently animated part. */
export class Sculpt {
  private readonly pieces: THREE.BufferGeometry[] = [];

  add(shape: THREE.BufferGeometry, paint: string, at: Point = origin, rotation: Point = origin) {
    shape.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rotation)));
    shape.translate(...at);
    shape.deleteAttribute('uv');
    const count = shape.attributes.position.count;
    if (!shape.index) shape.setIndex(Array.from({ length: count }, (_, i) => i));
    const color = new THREE.Color(paint);
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) color.toArray(colors, i * 3);
    shape.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    this.pieces.push(shape);
  }

  ball(paint: string, at: Point, size: Point, rotation: Point = origin, quality = 12) {
    const shape = new THREE.SphereGeometry(1, quality, Math.max(6, Math.ceil(quality * 0.7)));
    this.add(shape.scale(...size), paint, at, rotation);
  }

  box(paint: string, at: Point, size: Point, radius: number, rotation: Point = origin) {
    this.add(new RoundedBoxGeometry(...size, 1, radius), paint, at, rotation);
  }

  turn(paint: string, profile: [number, number][], at: Point = origin, rotation: Point = origin) {
    const points = profile.map(([r, y]) => new THREE.Vector2(r, y));
    this.add(new THREE.LatheGeometry(points, 32), paint, at, rotation);
  }

  line(paint: string, radius: number, path: Point[], segments = 10) {
    const curve = new THREE.CatmullRomCurve3(path.map(p => new THREE.Vector3(...p)));
    this.add(new THREE.TubeGeometry(curve, segments, radius, 8), paint);
  }

  star(paint: string, at: Point, radius: number, rotation: Point = origin) {
    const shape = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const a = i * Math.PI / 5;
      const r = radius * (i % 2 ? 0.51 : 1);
      if (!i) shape.moveTo(0, r);
      else shape.lineTo(Math.sin(a) * r, Math.cos(a) * r);
    }
    shape.closePath();
    this.add(new THREE.ExtrudeGeometry(shape, {
      depth: 0.006, bevelSegments: 2, bevelSize: radius * 0.045, bevelThickness: 0.004,
    }), paint, at, rotation);
  }

  bake(): THREE.BufferGeometry {
    const result = mergeGeometries(this.pieces);
    this.pieces.length = 0;
    return result;
  }
}

export function blink(time: number) {
  const t = time % 5.4;
  const distance = Math.min(Math.abs(t - 1.15), Math.abs(t - 4.6), Math.abs(t - 4.85));
  return THREE.MathUtils.smoothstep(distance, 0, 0.092) * 0.93 + 0.07;
}
