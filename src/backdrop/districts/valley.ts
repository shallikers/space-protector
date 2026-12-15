/** Green Valley: farms, a windmill, a village, an orchard and wind turbines. */
import { bg, blades, box, cyl, fields, glowDisc, house, poly, sails, tree } from '../pen';
import type { District } from './district';

function farmstead(): void {
  fields(-300, 300, ['#5E7F2E', '#B59A3E', '#4E6E2A', '#9C7F2E']);
  house(-250, 110, 70, 55, 60, '#A8322A', '#5A2A22', 1, 0.2);
  poly([[-205, 0], [-205, -42], [-185, -42], [-185, 0]], '#3A1A14');
  poly([[-250, -70], [-195, -125], [-140, -70], [-146, -70], [-195, -119], [-244, -70]], '#E8DCC8');
  cyl(-120, 36, 150, '#B8BCC4');
  cyl(-78, 30, 120, '#A0A6B0');
  house(10, 90, 60, 40, 50, '#E2D6BC', '#4A3A44', 3, 0.7);
  box(50, 10, 26, 6, '#6E5A50', -78);
  for (let i = 0; i < 6; i++) cyl(140 + i * 24, 18, 14, '#D9B45A', 0, 'flat');
  for (let i = 0; i < 12; i++) poly([[-300 + i * 50, -2], [-300 + i * 50, -14], [-296 + i * 50, -14], [-296 + i * 50, -2]], '#6A5040');
  tree(270, 90, '#3E7A3A');
  tree(300, 70, '#4E8A3A');
}

function windmill(t: number): void {
  fields(-330, 330, ['#6E8F34', '#C9A84A', '#5A7A2E', '#A8883A']);
  poly([[-40, 0], [-24, -170], [10, -170], [26, 0]], '#E4D8C4');
  poly([[10, -170], [26, 0], [40, -8], [20, -170]], '#9C907E');
  poly([[-30, -170], [-8, -200], [22, -170]], '#5A3A2E');
  poly([[-8, -200], [22, -170], [30, -176]], '#3A2620');
  sails(-6, -176, 120, t * 0.9, '#F2EADA');
  for (let i = 0; i < 9; i++) tree(-300 + i * 22 + (i > 4 ? 380 : 0), 50 + (i % 3) * 14, i % 2 ? '#3E7A3A' : '#56903E');
  house(150, 70, 44, 30, 40, '#D8C8A6', '#6A3A2E', 7, 0.6);
}

function village(): void {
  fields(-360, 360, ['#5A7A2E', '#4A6A28']);
  box(-60, 120, 70, 50, '#B8AE9A');
  poly([[-60, -70], [0, -112], [60, -70]], '#6E6470');
  poly([[0, -112], [60, -70], [85, -85], [25, -127]], '#4A4250');
  box(-110, 44, 140, 34, '#C4BAA4');
  poly([[-110, -140], [-88, -250], [-66, -140]], '#8A8496');
  poly([[-88, -250], [-66, -140], [-49, -150]], '#5A5466');
  glowDisc(-88, -110, 14, 'rgba(255,214,138,A)', 0.8);
  bg.fillStyle = '#FFD28A';
  bg.fillRect(-94, -118, 12, 16);
  const homes = [[-330, '#D9CCB0'], [-260, '#C9A07A'], [-190, '#E0D4BC'], [110, '#D2B48C'], [180, '#E4D8C0'], [250, '#C8B090']] as const;
  homes.forEach(([x, c], i) => house(x, 56, 40 + (i % 2) * 10, 26, 34, c, i % 2 ? '#5A3A30' : '#4A4A5A', i * 5, 0.75));
  tree(-150, 70, '#3E7A3A');
  tree(330, 80, '#4E8A3A', 'pine');
}

function turbines(t: number): void {
  fields(-360, 360, ['#4E6E2A', '#6E8F34']);
  for (let i = 0; i < 5; i++) {
    const x = -280 + i * 140, h = 220 + (i % 2) * 40, y = -h;
    poly([[x - 4, 0], [x - 2, y], [x + 2, y], [x + 4, 0]], '#E6EAF0');
    poly([[x, 0], [x + 2, y], [x + 4, 0]], '#A8AEB8');
    box(x - 8, 18, 8, 8, '#E6EAF0', y + 2);
    blades(x, y - 2, 90, t * (1.1 + i * 0.13) + i, i % 2 ? '#F2F4F8' : '#DCE0E8');
    bg.fillStyle = Math.sin(t * 3 + i) > 0.6 ? '#FF4040' : '#5A1010';
    bg.fillRect(x - 2, y - 8, 4, 4);
  }
  for (let i = 0; i < 14; i++) tree(-350 + i * 52, 34 + (i % 3) * 8, i % 2 ? '#3E7A3A' : '#2E6A32');
}

function orchard(): void {
  fields(-360, 360, ['#6E8F34', '#5A7A2E', '#7A9A3A']);
  for (let r = 0; r < 2; r++) for (let i = 0; i < 12; i++) tree(-330 + i * 58 + r * 26, 60 - r * 10, r ? '#3E7A3A' : '#56903E');
  bg.fillStyle = '#E8402A';
  for (let i = 0; i < 40; i++) {
    const x = -330 + (i % 12) * 58 + Math.sin(i * 7) * 12, y = -36 - Math.abs(Math.sin(i * 3.1)) * 18;
    bg.fillRect(x, y, 4, 4);
  }
  house(-40, 80, 50, 34, 44, '#C9A07A', '#4A3A30', 11, 0.6);
  box(60, 60, 30, 40, '#8A6A4A');
}

export const VALLEY: readonly District[] = [farmstead, windmill, village, orchard, turbines];
