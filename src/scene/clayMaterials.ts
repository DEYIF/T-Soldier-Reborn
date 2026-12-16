import * as THREE from 'three';

/**
 * 统一黏土材质配置工厂：低金属度 + 柔和光泽，呈现手工陶土/塑料玩具质感
 */
export function clayProps(color: string, roughness = 0.52, emissive = '#000000', emissiveIntensity = 0) {
  return {
    color,
    roughness,
    metalness: 0.06,
    clearcoat: 0.18,
    clearcoatRoughness: 0.45,
    emissive,
    emissiveIntensity,
  } as const;
}

export const SHARED_SPHERE_GEO = new THREE.SphereGeometry(1, 20, 16);
export const SHARED_CAPSULE_GEO = new THREE.CapsuleGeometry(0.5, 0.7, 6, 14);
