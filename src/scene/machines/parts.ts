import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

type XYZ = [number, number, number];

// Bake a rigid assembly into a single vertex-coloured mesh, shared by all copies.
export function assemble(build: (parts: Parts) => void) {
  const parts = new Parts();
  build(parts);
  return mergeGeometries(parts.shapes);
}

export const flat: XYZ = [Math.PI / 2, 0, 0];
export const teal = '#188b83', deep = '#154b50', ink = '#142431', mint = '#64d5b0';
export const brass = '#f1aa47', copper = '#b85c31', cream = '#ffecb4', red = '#f24d30';
export const violet = '#913fce', lilac = '#d987ff';

class Parts {
  shapes: THREE.BufferGeometry[] = [];

  add(color: string, geo: THREE.BufferGeometry, pos: XYZ, rotation?: XYZ) {
    if (rotation) geo.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rotation)));
    geo.translate(...pos);
    const g = geo.index ? geo.toNonIndexed() : geo;
    const count = g.getAttribute('position').count;
    const rgb = new THREE.Color(color);
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; ++i) rgb.toArray(colors, i * 3);
    g.deleteAttribute('uv');
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    this.shapes.push(g);
  }

  box(color: string, pos: XYZ, size: XYZ, radius = 0.03, rotation?: XYZ) {
    this.add(color, new RoundedBoxGeometry(...size, 1, radius), pos, rotation);
  }

  ball(color: string, pos: XYZ, size: XYZ, rotation?: XYZ) {
    this.add(color, new THREE.SphereGeometry(1, 16, 10).scale(...size), pos, rotation);
  }

  drum(color: string, pos: XYZ, radius: number, height: number, rotation?: XYZ, bottom = radius, sides = 24) {
    this.add(color, new THREE.CylinderGeometry(radius, bottom, height, sides), pos, rotation);
  }

  ring(color: string, pos: XYZ, radius: number, tube: number, rotation: XYZ = flat) {
    this.add(color, new THREE.TorusGeometry(radius, tube, 8, 32), pos, rotation);
  }

  pipe(color: string, radius: number, points: XYZ[]) {
    const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
    this.add(color, new THREE.TubeGeometry(curve, points.length * 4, radius, 10), [0, 0, 0]);
  }
}
