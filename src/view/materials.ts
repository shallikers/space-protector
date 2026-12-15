/**
 * The shared three.js materials and lights, as in the demo.
 *
 * The demo was built on an older three.js, which treated colours and light
 * strengths differently. The renderers here switch colour management off and
 * the lights are scaled by pi, so the models look the same as in the demo.
 */
import * as THREE from 'three';

export function setupColour(): void {
  THREE.ColorManagement.enabled = false;
}

/** The same key light, sky fill and pink rim light in every scene. */
export function addLights(scene: THREE.Scene): void {
  const key = new THREE.DirectionalLight(0xffffff, 1.1 * Math.PI);
  key.position.set(-4, 5, 6);
  scene.add(key);
  scene.add(new THREE.HemisphereLight(0xc9b8d8, 0x2a0f4a, 0.6 * Math.PI));
  const rim = new THREE.DirectionalLight(0xff4fa8, 0.35 * Math.PI);
  rim.position.set(5, -2, -4);
  scene.add(rim);
}

/** A flat-shaded low-poly surface. */
export const mat = (color: number, options: THREE.MeshStandardMaterialParameters = {}): THREE.MeshStandardMaterial =>
  new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.55, metalness: 0.08, ...options });

/** An unlit colour. */
export const flat = (color: number, opacity = 1): THREE.MeshBasicMaterial =>
  new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 });

/** A glowing colour that adds light to what is behind it: flames, beams and sparks. */
export const glowMat = (color: number): THREE.MeshBasicMaterial =>
  new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 1,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.SrcAlphaFactor,
    blendDst: THREE.OneFactor,
    blendSrcAlpha: THREE.OneFactor,
    blendDstAlpha: THREE.OneFactor,
  });

/** A WebGL renderer on a canvas, with a clear background, set up to match the demo's colours. */
export function makeRenderer(canvas: HTMLCanvasElement, width: number, height: number, pixelRatio: number, antialias = true): THREE.WebGLRenderer {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias, alpha: true, preserveDrawingBuffer: true });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(width, height, false);
  renderer.setClearColor(0x000000, 0);
  return renderer;
}
