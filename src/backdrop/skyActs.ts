/**
 * Sky activity: small, rare things crossing the distant haze behind the back
 * range, such as a jet, birds or a police spinner. Each theme lists the kinds
 * it uses. They move on the far plane, so they scroll with the back range.
 *
 * This is decoration only, so it uses Math.random, not the game's seeded random.
 */
import type { SkyActKind } from '../themes/themes';
import { tuning } from '../tuning';
import { VW } from '../game/world';
import { bg } from './pen';

const PF = tuning.parallax.far;

interface ActKind {
  /** Speed, the band of heights it flies in, and how long it lives (if not until it leaves). */
  v: number;
  y: readonly [number, number];
  life?: number;
  /** How much it falls as it goes, as a share of its speed. */
  dy?: number;
  draw(x: number, y: number, t: number, d: number, u: number): void;
}

const KINDS: Readonly<Record<SkyActKind, ActKind>> = {
  jet: {
    v: 60, y: [60, 200],
    draw(x, y, t, d) {
      bg.fillStyle = 'rgba(200,210,230,.7)';
      bg.fillRect(x - 6, y, 12, 1.5);
      bg.fillStyle = Math.sin(t * 6) > 0.5 ? '#FF4040' : 'rgba(0,0,0,0)';
      bg.fillRect(x - 6 * d, y, 2, 2);
      bg.fillStyle = 'rgba(255,255,255,.18)';
      bg.fillRect(d > 0 ? x - 160 : x + 6, y + 0.5, 154, 1);
    },
  },
  spinner: {
    v: 85, y: [80, 300],
    draw(x, y, t, d) {
      bg.fillStyle = 'rgba(30,24,20,.9)';
      bg.fillRect(x - 5, y, 10, 3);
      bg.fillStyle = Math.sin(t * 9) > 0 ? '#5FA8FF' : '#FF3A3A';
      bg.fillRect(x - 1, y - 1, 2, 2);
      bg.fillStyle = 'rgba(255,220,160,.35)';
      bg.fillRect(x + 5 * d, y + 1, 18 * d, 1);
    },
  },
  blimp: {
    v: 14, y: [90, 170],
    draw(x, y, t) {
      bg.fillStyle = 'rgba(40,30,26,.85)';
      bg.beginPath();
      bg.ellipse(x, y, 34, 9, 0, 0, Math.PI * 2);
      bg.fill();
      bg.fillStyle = `rgba(255,${120 + Math.sin(t) * 60},180,.75)`;
      bg.fillRect(x - 18, y - 3, 36, 6);
      const g = bg.createLinearGradient(x, y, x, y + 200);
      g.addColorStop(0, 'rgba(255,240,210,.14)');
      g.addColorStop(1, 'rgba(255,240,210,0)');
      bg.fillStyle = g;
      bg.beginPath();
      bg.moveTo(x - 2, y + 8);
      bg.lineTo(x + 2, y + 8);
      bg.lineTo(x + 30 + Math.sin(t * 0.5) * 30, y + 200);
      bg.lineTo(x - 10 + Math.sin(t * 0.5) * 30, y + 200);
      bg.fill();
    },
  },
  heli: {
    v: 40, y: [110, 240],
    draw(x, y, t, d) {
      bg.fillStyle = 'rgba(30,34,44,.85)';
      bg.fillRect(x - 5, y, 10, 4);
      bg.fillRect(x - 13 * (d > 0 ? 1 : -0.2), y + 1, 9, 1.5);
      bg.fillStyle = 'rgba(30,34,44,.6)';
      bg.fillRect(x - 9 + Math.sin(t * 40) * 3, y - 2, 18, 1);
      bg.fillStyle = Math.sin(t * 7) > 0.3 ? '#FF4040' : '#30E060';
      bg.fillRect(x, y + 4, 2, 2);
    },
  },
  birds: {
    v: 26, y: [90, 220],
    draw(x, y, t, d) {
      bg.strokeStyle = 'rgba(30,30,40,.55)';
      bg.lineWidth = 1;
      bg.beginPath();
      for (let i = 0; i < 7; i++) {
        const bx = x - Math.abs(i - 3) * 9 * d, by = y + Math.abs(i - 3) * 4 + Math.sin(t * 2 + i) * 2, f = Math.sin(t * 9 + i) * 2;
        bg.moveTo(bx - 3, by - f);
        bg.lineTo(bx, by);
        bg.lineTo(bx + 3, by - f);
      }
      bg.stroke();
    },
  },
  gulls: {
    v: 30, y: [70, 200],
    draw(x, y, t, d) {
      bg.strokeStyle = 'rgba(255,255,255,.75)';
      bg.lineWidth = 1.2;
      bg.beginPath();
      for (let i = 0; i < 4; i++) {
        const bx = x + i * 14 * d + Math.sin(i * 3) * 6, by = y + Math.sin(i * 5) * 8, f = Math.sin(t * 7 + i) * 2.5;
        bg.moveTo(bx - 4, by - f);
        bg.quadraticCurveTo(bx - 2, by - 2, bx, by);
        bg.quadraticCurveTo(bx + 2, by - 2, bx + 4, by - f);
      }
      bg.stroke();
    },
  },
  rays: {
    v: 22, y: [90, 220],
    draw(x, y, t, d) {
      for (let i = 0; i < 3; i++) {
        const bx = x - i * 22 * d, by = y + i * 7 + Math.sin(t + i) * 4, f = Math.sin(t * 2.5 + i) * 3;
        bg.fillStyle = 'rgba(120,230,220,.55)';
        bg.beginPath();
        bg.moveTo(bx - 8, by - f);
        bg.lineTo(bx + 4 * d, by);
        bg.lineTo(bx + 8, by - f);
        bg.lineTo(bx, by + 2);
        bg.fill();
        bg.fillStyle = 'rgba(200,255,250,.8)';
        bg.fillRect(bx - 1, by, 2, 1);
      }
    },
  },
  hwagon: {
    v: 55, y: [80, 260],
    draw(x, y, t, d) {
      bg.fillStyle = '#1A1A24';
      bg.fillRect(x - 9, y - 1, 18, 6);
      bg.fillStyle = '#4A4A66';
      bg.fillRect(x - 8, y, 16, 4);
      bg.fillStyle = Math.sin(t * 10) > 0 ? '#FF3030' : '#3060FF';
      bg.fillRect(x - 3, y - 3, 6, 2);
      bg.fillStyle = 'rgba(255,180,90,.6)';
      bg.fillRect(x - 9 * d - 4, y + 4, 4, 2);
    },
  },
  shooting: {
    v: 520, y: [20, 160], life: 1.1, dy: 0.32,
    draw(x, y, _t, d, u) {
      const g = bg.createLinearGradient(x, y, x - 70 * d, y - 22);
      g.addColorStop(0, `rgba(255,255,240,${0.9 * (1 - u)})`);
      g.addColorStop(1, 'rgba(255,255,240,0)');
      bg.strokeStyle = g;
      bg.lineWidth = 1.5;
      bg.beginPath();
      bg.moveTo(x, y);
      bg.lineTo(x - 70 * d, y - 22);
      bg.stroke();
    },
  },
};

interface Act {
  kind: ActKind;
  d: number;
  fx: number;
  y: number;
  age: number;
}

export class SkyActs {
  private readonly list: Act[] = [];
  private next = 2;
  private last: number | null = null;

  reset(): void {
    this.list.length = 0;
    this.next = 2;
  }

  update(kinds: readonly SkyActKind[], cam: number, t: number): void {
    const dt = this.last === null ? 0 : Math.min(0.1, t - this.last);
    this.last = t;
    this.next -= dt;
    if (this.next <= 0 && kinds.length && this.list.length < 3) {
      this.next = 4 + Math.random() * 7;
      const name = kinds[Math.floor(Math.random() * kinds.length)] ?? 'jet';
      const kind = KINDS[name], d = Math.random() < 0.5 ? 1 : -1;
      this.list.push({ kind, d, fx: cam * PF + (d > 0 ? -80 : VW + 80), y: kind.y[0] + Math.random() * (kind.y[1] - kind.y[0]), age: 0 });
    }
    for (let i = this.list.length - 1; i >= 0; i--) {
      const a = this.list[i];
      if (!a) continue;
      a.age += dt;
      a.fx += a.kind.v * a.d * dt;
      if (a.kind.dy) a.y += a.kind.v * a.kind.dy * dt;
      const sx = a.fx - cam * PF;
      if (sx < -260 || sx > VW + 260 || a.age > (a.kind.life || 90)) this.list.splice(i, 1);
    }
  }

  draw(cam: number, t: number): void {
    for (const a of this.list) a.kind.draw(a.fx - cam * PF, a.y, t, a.d, a.kind.life ? a.age / a.kind.life : 0);
  }
}
