/**
 * A holding page until the first game screen arrives.
 *
 * It shows a low-poly ship turning under a light, to prove the build,
 * the hosting and three.js all work end to end.
 */
import * as THREE from 'three';

const canvas = document.querySelector<HTMLCanvasElement>('#game');
if (!canvas) throw new Error('The page has no #game canvas');

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
camera.position.set(0, 0.8, 6);

// A simple low-poly ship: a flat-shaded body with two swept wings.
const material = new THREE.MeshStandardMaterial({ color: 0xffc21f, roughness: 0.4, metalness: 0.2, flatShading: true });
const ship = new THREE.Group();
const body = new THREE.Mesh(new THREE.ConeGeometry(0.35, 2.2, 5), material);
body.rotation.z = -Math.PI / 2;
ship.add(body);
const wing = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.06, 1.8), material);
wing.position.x = -0.3;
ship.add(wing);
scene.add(ship);

scene.add(new THREE.AmbientLight(0x8f78dc, 0.8));
const key = new THREE.PointLight(0xffffff, 40);
key.position.set(2, 3, 4);
scene.add(key);

function resize(): void {
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

renderer.setAnimationLoop((time: number) => {
  ship.rotation.y = time / 1500;
  ship.rotation.x = Math.sin(time / 900) * 0.2;
  renderer.render(scene, camera);
});

// A testing aid: browser tests wait for this before checking the page.
(window as Window & { spaceProtector?: { ready: boolean } }).spaceProtector = { ready: true };
