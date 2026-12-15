/** Neon Harbour: ferries on the water, the promenade, the pier and the container port. */
import { bg, box, dk, glowDisc, pick, poly, reflect } from '../pen';
import type { District } from './district';

function ferries(t: number): void {
  for (let i = 0; i < 2; i++) {
    const x = ((i * 380 + t * (14 + i * 6)) % 840) - 420, y = 2 + i * 4;
    reflect(() => {
      poly([[x - 90, y], [x - 76, y - 26], [x + 84, y - 26], [x + 100, y]], '#22345C');
      box(x - 50, 104, 26, 16, '#34487A', y - 26);
      box(x - 20, 50, 18, 12, '#3E5288', y - 52);
      bg.fillStyle = '#FFF1D6';
      for (let k = 0; k < 14; k++) bg.fillRect(x - 70 + k * 11, y - 16, 6, 5);
      bg.fillStyle = i ? '#FF9AE8' : '#8AF4FF';
      for (let k = 0; k < 10; k++) bg.fillRect(x - 44 + k * 10, y - 42, 6, 5);
      bg.fillRect(x - 80, y - 4, 170, 2);
    }, 0.55);
    glowDisc(x, y - 20, 110, i ? 'rgba(255,134,224,A)' : 'rgba(95,232,255,A)', 0.35);
  }
}

function promenade(): void {
  poly([[-380, 6], [-380, -16], [380, -16], [380, 6]], '#1A2440');
  bg.fillStyle = '#5FE8FF';
  bg.fillRect(-380, -20, 760, 3);
  bg.fillStyle = '#FF4FA8';
  bg.fillRect(-380, -10, 760, 2);
  for (let i = 0; i < 10; i++) {
    const x = -350 + i * 76;
    poly([[x - 2, -16], [x - 2, -90], [x + 2, -90], [x + 2, -16]], '#3A4A78');
    glowDisc(x, -92, 26, 'rgba(255,230,180,A)', 0.7);
    bg.fillStyle = '#FFF1D6';
    bg.fillRect(x - 4, -96, 8, 6);
  }
  const signs = [[-240, '#FF4FA8', 'rgba(255,79,168,A)'], [20, '#5FE8FF', 'rgba(95,232,255,A)'], [260, '#FFC21F', 'rgba(255,194,31,A)']] as const;
  for (const [x, c, glow] of signs) {
    bg.fillStyle = c;
    bg.fillRect(x - 40, -70, 80, 24);
    bg.fillStyle = '#0A1020';
    bg.fillRect(x - 32, -64, 50, 5);
    bg.fillRect(x - 32, -56, 64, 4);
    glowDisc(x, -58, 70, glow, 0.3);
  }
}

function pier(): void {
  reflect(() => {
    poly([[-300, 6], [-300, -14], [300, -14], [300, 6]], '#3A2A22');
    for (let i = 0; i < 13; i++) poly([[-296 + i * 50, 6], [-296 + i * 50, -14], [-290 + i * 50, -14], [-290 + i * 50, 6]], '#2A1E18');
  }, 0.4);
  bg.strokeStyle = 'rgba(255,220,160,.5)';
  bg.lineWidth = 1;
  bg.beginPath();
  for (let i = 0; i < 6; i++) {
    bg.moveTo(-300 + i * 120, -60);
    bg.quadraticCurveTo(-240 + i * 120, -40, -180 + i * 120, -60);
  }
  bg.stroke();
  for (let i = 0; i < 18; i++) {
    const x = -290 + i * 34, y = -52 + Math.sin(i * 0.9) * 6, red = i % 2 === 1;
    glowDisc(x, y, 14, red ? 'rgba(255,64,64,A)' : 'rgba(255,194,31,A)', 0.7);
    bg.fillStyle = red ? '#FF4040' : '#FFC21F';
    bg.fillRect(x - 3, y - 4, 6, 8);
  }
  for (const x of [-300, 300]) poly([[x - 4, -14], [x - 4, -70], [x + 4, -70], [x + 4, -14]], '#5A3A2A');
  poly([[-60, -14], [-60, -120], [-48, -120], [-48, -14]], '#C83A2A');
  poly([[48, -14], [48, -120], [60, -120], [60, -14]], '#C83A2A');
  poly([[-80, -120], [80, -120], [74, -132], [-74, -132]], '#E8402A');
  bg.fillStyle = '#5FE8FF';
  bg.fillRect(-50, -108, 100, 4);
}

function port(t: number): void {
  for (let i = 0; i < 3; i++) {
    const x = -260 + i * 200;
    poly([[x - 6, 6], [x - 6, -210], [x + 6, -210], [x + 6, 6]], '#2A3658');
    poly([[x - 70, -210], [x + 90, -210], [x + 90, -198], [x - 70, -198]], '#3A4A78');
    bg.fillStyle = Math.sin(t * 3 + i) > 0 ? '#FF3030' : '#4A1010';
    bg.fillRect(x + 84, -218, 6, 6);
    bg.strokeStyle = 'rgba(150,170,220,.6)';
    bg.lineWidth = 1.5;
    bg.beginPath();
    bg.moveTo(x + 40 + Math.sin(t * 0.4 + i) * 20, -198);
    bg.lineTo(x + 40 + Math.sin(t * 0.4 + i) * 20, -120);
    bg.stroke();
  }
  const cols = ['#FF4FA8', '#5FE8FF', '#FFC21F', '#3A8AFF', '#B45CFF'];
  for (let r = 0; r < 3; r++)
    for (let i = 0; i < 12; i++) {
      const x = -330 + i * 56, y = -r * 22, c = pick(cols, i + r * 2);
      poly([[x, y], [x, y - 20], [x + 52, y - 20], [x + 52, y]], dk(c, 0.35));
      bg.fillStyle = c;
      bg.fillRect(x + 2, y - 19, 48, 2);
    }
}

export const HARBOUR: readonly District[] = [ferries, promenade, pier, port, ferries];
