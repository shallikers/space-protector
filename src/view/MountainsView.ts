/**
 * The placeholder mountains: rows of low-poly peaks, each one world wide and looping.
 *
 * Each row sits at its own depth behind the play plane. The camera's perspective
 * makes deeper rows scroll more slowly, which gives the parallax. Because each
 * row loops exactly once round the world, the parallax stays seamless at the join.
 *
 * The mesh is a faceted strip built from the ridge: a front foot, a slope, the
 * ridge line and a back slope, with jittered points so every facet catches the
 * angled light differently.
 */
import * as THREE from 'three';
import type { SeededRandom } from '../core/random';
import { type Ridge, ridgeHeightAt } from '../game/terrain';
import { RepeatedStrip } from './repeat';

/** Rows of points across the strip, from front to back: depth offset, share of the ridge height. */
const BANDS: ReadonlyArray<readonly [number, number]> = [
  [2.5, -40], // a skirt hanging far down, so nothing shows beneath the row
  [2.5, 0],
  [1.2, 0.5],
  [0, 1],
  [-2.5, 0.55],
  [-5, 0.15],
];

function buildRowGeometry(ridge: Ridge, random: SeededRandom): THREE.BufferGeometry {
  // Take the ridge's points, plus a point between each pair, so the slopes are faceted.
  const xs: number[] = [];
  ridge.points.forEach((point, i) => {
    const next = ridge.points[i + 1];
    const nextX = next ? next.x : ridge.width;
    xs.push(point.x, (point.x + nextX) / 2);
  });
  const columns = xs.length;
  // Fixed jitter per column and band, so the strip's last column matches its first.
  const jitter = xs.map(() => BANDS.map(() => [random.range(-0.35, 0.35), random.range(-0.12, 0.12)] as const));

  const positions: number[] = [];
  for (let c = 0; c <= columns; c++) {
    const column = c % columns;
    const x = (xs[column] ?? 0) + (c === columns ? ridge.width : 0);
    BANDS.forEach(([z, share], b) => {
      const [dx, dh] = jitter[column]?.[b] ?? [0, 0];
      const edge = b === 0 || b === 3;
      const px = edge ? x : x + dx;
      const height = share < 0 ? share : ridgeHeightAt(ridge, px) * (share + (b > 0 && b < 3 ? dh : 0));
      positions.push(px, height, z);
    });
  }

  const indices: number[] = [];
  const rows = BANDS.length;
  for (let c = 0; c < columns; c++) {
    for (let b = 0; b < rows - 1; b++) {
      const a = c * rows + b;
      const d = (c + 1) * rows + b;
      indices.push(a, d, a + 1, d, d + 1, a + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export interface MountainRowStyle {
  depth: number;
  colour: number;
}

export class MountainsView {
  readonly object = new THREE.Group();
  readonly #strips: RepeatedStrip[] = [];

  constructor(rows: ReadonlyArray<{ ridge: Ridge; style: MountainRowStyle }>, random: SeededRandom) {
    for (const { ridge, style } of rows) {
      const geometry = buildRowGeometry(ridge, random);
      const material = new THREE.MeshStandardMaterial({ color: style.colour, roughness: 0.9, flatShading: true });
      const strip = new RepeatedStrip(() => new THREE.Mesh(geometry, material), ridge.width);
      strip.object.position.z = style.depth;
      this.object.add(strip.object);
      this.#strips.push(strip);
    }
  }

  follow(cameraX: number): void {
    for (const strip of this.#strips) strip.follow(cameraX);
  }
}
