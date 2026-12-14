/**
 * The sky behind everything: a soft gradient from deep space down to a purple glow
 * at the horizon. It is a single full-screen quad, drawn by its own small shader.
 */
import * as THREE from 'three';
import { tuning } from '../tuning';

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    // Drawn straight to the screen, at the very back, whatever the camera does.
    gl_Position = vec4(position.xy, 0.99999, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 topColour;
  uniform vec3 bottomColour;
  varying vec2 vUv;
  void main() {
    float t = smoothstep(0.0, 1.0, vUv.y);
    vec3 colour = mix(bottomColour, topColour, t);
    // A faint glow low in the sky, behind the mountains.
    colour += vec3(0.12, 0.04, 0.16) * exp(-pow((vUv.y - 0.25) * 4.0, 2.0));
    gl_FragColor = vec4(colour, 1.0);
  }
`;

export class SkyView {
  readonly object: THREE.Mesh;

  constructor() {
    const material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        topColour: { value: new THREE.Color(tuning.colours.skyTop) },
        bottomColour: { value: new THREE.Color(tuning.colours.skyBottom) },
      },
      depthWrite: false,
      depthTest: false,
    });
    this.object = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
    this.object.frustumCulled = false;
    this.object.renderOrder = -1;
  }
}
