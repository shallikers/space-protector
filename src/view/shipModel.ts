/**
 * The placeholder low-poly ship model, pointing along +x.
 *
 * It is plane-like, as in Planetoid: a faceted body, swept wings, a tail fin,
 * a magenta stripe and a jet flame. It will be replaced by the hero model later.
 */
import * as THREE from 'three';
import { tuning } from '../tuning';

export interface ShipModelParts {
  root: THREE.Group;
  /** The jet flame, scaled with thrust. */
  jet: THREE.Mesh;
}

function prism(points: Array<[number, number]>, thickness: number, material: THREE.Material): THREE.Mesh {
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false });
  geometry.translate(0, 0, -thickness / 2);
  return new THREE.Mesh(geometry, material);
}

export function buildShipModel(): ShipModelParts {
  const c = tuning.colours;
  const hull = new THREE.MeshStandardMaterial({ color: c.shipHull, roughness: 0.45, metalness: 0.25, flatShading: true });
  const stripe = new THREE.MeshStandardMaterial({ color: c.shipStripe, roughness: 0.4, flatShading: true, emissive: c.shipStripe, emissiveIntensity: 0.25 });
  const dark = new THREE.MeshStandardMaterial({ color: c.shipDetail, roughness: 0.6, flatShading: true });

  const root = new THREE.Group();

  // The body: a long, six-sided spike, pointed at the front.
  const body = new THREE.Mesh(new THREE.ConeGeometry(0.26, 2.2, 6), hull);
  body.rotation.z = -Math.PI / 2;
  body.scale.set(1, 1, 0.8);
  root.add(body);
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.2, 0.5, 6), dark);
  tail.rotation.z = -Math.PI / 2;
  tail.position.x = -1.35;
  root.add(tail);

  // The swept wings, lying flat across the body.
  const wings = prism([[0.3, 0], [-0.75, 1.15], [-1.05, 1.15], [-0.85, 0], [-1.05, -1.15], [-0.75, -1.15]], 0.07, hull);
  wings.rotation.x = Math.PI / 2;
  root.add(wings);

  // The tail fin and the magenta stripe down each side.
  const fin = prism([[-0.65, 0], [-1.25, 0.62], [-1.45, 0.62], [-1.3, 0]], 0.06, stripe);
  root.add(fin);
  const stripeBar = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.06, 0.44), stripe);
  stripeBar.position.set(-0.25, 0.02, 0);
  root.add(stripeBar);

  // The jet: a flame behind the tail, glowing orange, sized by thrust.
  const jetMaterial = new THREE.MeshBasicMaterial({ color: c.jet, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
  const jet = new THREE.Mesh(new THREE.ConeGeometry(0.17, 1, 6), jetMaterial);
  jet.geometry.translate(0, -0.5, 0);
  jet.rotation.z = -Math.PI / 2;
  jet.position.x = -1.6;
  root.add(jet);

  const scale = tuning.ship.length / 3.1;
  root.scale.setScalar(scale);
  return { root, jet };
}
