import { describe, expect, it } from 'vitest';
import { Abductions, type Carrier } from '../../src/game/Abductions';
import { Blasts } from '../../src/game/Blasts';
import { Lander } from '../../src/game/invaders';
import { Man, REACTION_VERSIONS } from '../../src/game/men';
import { Play } from '../../src/game/Play';
import { GROUND_Y, VH, VW, World } from '../../src/game/world';
import { tuning } from '../../src/tuning';
import { seeded } from './helpers';

const STEP = 1 / 60;

/** A man walking at x 1000, and a lander flying just above him. */
function setUp(seed = 4): { random: () => number; abductions: Abductions; man: Man; lander: Lander } {
  const random = seeded(seed);
  const man = new Man();
  man.stand(1000, random);
  const lander = new Lander();
  lander.spawn(random);
  Object.assign(lander, { x: 1000, xd: 1000, y: 60, vx: 0 });
  return { random, abductions: new Abductions(random, { rests: false }), man, lander };
}

/** Runs the abductions and the men for a while, with no ship, until `done` or the time runs out. */
function run(abductions: Abductions, landers: Lander[], men: Man[], seconds: number, random: () => number, ship: Carrier | null = null, done: () => boolean = () => false): void {
  for (let i = 0; i < seconds * 60 && !done(); i++) {
    abductions.update(STEP, landers, men, ship, 1);
    for (const m of men) m.update(STEP, ship, random);
  }
}

const ship = (x: number, y: number, facing: 1 | -1 = 1, vx = 0): Carrier => ({ x, y, alive: true, facing, vx });

describe('abduction', () => {
  it('lets 2 men be taken at once at first, then one more each biome, up to 4', () => {
    expect([1, 3, 4, 6, 7, 12, 30].map(Abductions.limit)).toEqual([2, 2, 3, 3, 4, 4, 4]);
  });

  it('rests between abductions, and at the start of a game, so they do not come too often', () => {
    const random = seeded(6);
    const abductions = new Abductions(random);
    abductions.reset();
    const men = [0, 1].map((i) => {
      const m = new Man();
      m.stand(1000 + i * 500, random);
      return m;
    });
    const landers = men.map((m) => {
      const l = new Lander();
      l.spawn(random);
      Object.assign(l, { x: m.x, xd: m.x, y: 60, vx: 0 });
      return l;
    });
    const taking = (): number => landers.filter((l) => l.mode !== 'flying').length;
    // Hold the landers still over the men while the time passes.
    const wait = (seconds: number): void => {
      for (let i = 0; i < seconds * 60; i++) {
        for (const l of landers) if (l.mode === 'flying') Object.assign(l, { y: 60 });
        abductions.update(STEP, landers, men, null, 1);
      }
    };
    wait(tuning.abduction.restMin - 0.5);
    expect(taking()).toBe(0);
    wait(tuning.abduction.restExtra + 1);
    expect(taking()).toBe(1);
    // The second must wait for a fresh rest, even though the limit allows two.
    wait(tuning.abduction.restMin - 1);
    expect(taking()).toBe(1);
  });

  it('starts when a lander passes over a man, and the man stops and picks his reactions', () => {
    const { random, abductions, man, lander } = setUp();
    abductions.update(STEP, [lander], [man], null, 1);
    expect(lander.mode).toBe('descending');
    expect(lander.prey).toBe(man);
    expect(man.state).toBe('targeted');
    for (const v of man.reactions) expect(v).toBeLessThan(REACTION_VERSIONS);
    const x = man.x;
    run(abductions, [lander], [man], 0.3, random);
    expect(man.x).toBe(x);
  });

  it('picks different reactions for different men, so the player never knows what is coming', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed < 30; seed++) {
      const { abductions, man, lander } = setUp(seed);
      abductions.update(STEP, [lander], [man], null, 1);
      seen.add(man.reactions.join());
    }
    expect(seen.size).toBeGreaterThan(5);
  });

  it('never takes more men at once than the limit', () => {
    const random = seeded(5);
    const abductions = new Abductions(random, { rests: false });
    const men = [0, 1, 2, 3].map((i) => {
      const m = new Man();
      m.stand(1000 + i * 500, random);
      return m;
    });
    const landers = men.map((m) => {
      const l = new Lander();
      l.spawn(random);
      Object.assign(l, { x: m.x, xd: m.x, y: 60, vx: 0 });
      return l;
    });
    abductions.update(STEP, landers, men, null, 1);
    expect(landers.filter((l) => l.mode !== 'flying').length).toBe(2);
  });

  it('moves slowly straight down to him, freezes him in the beam, grabs him and rises straight up', () => {
    const { random, abductions, man, lander } = setUp();
    abductions.update(STEP, [lander], [man], null, 1);
    let froze = false;
    run(abductions, [lander], [man], 10, random, null, () => {
      froze ||= man.state === 'beamed';
      return lander.mode === 'rising';
    });
    expect(froze).toBe(true);
    expect(man.state).toBe('carried');
    expect(lander.xd).toBe(1000);
    const y = lander.y;
    run(abductions, [lander], [man], 1, random);
    expect(lander.y).toBeCloseTo(y + tuning.abduction.riseSpeed, 0);
    expect(lander.xd).toBe(1000);
    expect(man.y).toBeCloseTo(lander.y - tuning.abduction.carryDrop, 5);
  });

  it('eats the man when it reaches the top of the screen, then flies on', () => {
    const { random, abductions, man, lander } = setUp();
    let escaped = 0;
    abductions.escaped.connect(() => escaped++);
    run(abductions, [lander], [man], 30, random, null, () => !man.alive);
    expect(man.alive).toBe(false);
    expect(man.state).toBe('dead');
    expect(escaped).toBe(1);
    expect(lander.mode).toBe('flying');
    expect(lander.y).toBeGreaterThanOrEqual(VH / 2 - tuning.landers.topGap - 1);
  });

  it('frees the man if the lander is shot before it grabs him', () => {
    const { random, abductions, man, lander } = setUp();
    abductions.update(STEP, [lander], [man], null, 1);
    lander.alive = false;
    abductions.release(lander);
    expect(man.state).toBe('walking');
    expect(lander.mode).toBe('flying');
    run(abductions, [lander], [man], 1, random);
    expect(man.x).not.toBe(1000);
  });

  it('drops the man if the lander is shot while carrying him: he falls gently, and dies if he falls too far', () => {
    const { random, abductions, man, lander } = setUp();
    run(abductions, [lander], [man], 30, random, null, () => man.y > GROUND_Y + tuning.men.deadlyFall + 40);
    lander.alive = false;
    abductions.release(lander);
    expect(man.state).toBe('falling');
    // Gentle: after a second he has fallen less than his top speed.
    const y = man.y;
    run(abductions, [lander], [man], 1, random);
    expect(y - man.y).toBeLessThan(tuning.men.fallMax);
    run(abductions, [lander], [man], 10, random, null, () => !man.alive);
    expect(man.state).toBe('dead');
  });

  it('lets a man dropped from low down land and walk on', () => {
    const { random, abductions, man, lander } = setUp();
    run(abductions, [lander], [man], 30, random, null, () => lander.mode === 'rising' && man.y > GROUND_Y + 20);
    lander.alive = false;
    abductions.release(lander);
    run(abductions, [lander], [man], 10, random, null, () => man.state === 'walking');
    expect(man.alive).toBe(true);
    expect(man.state).toBe('walking');
    expect(man.y).toBe(GROUND_Y);
  });

  it('keeps the lander spinning while it abducts, and lets it ease back onto its path with no jump', () => {
    const { random, abductions, man, lander } = setUp();
    abductions.update(STEP, [lander], [man], null, 1);
    const t = lander.t;
    run(abductions, [lander], [man], 30, random, null, () => !man.alive);
    expect(lander.t).toBeGreaterThan(t + 5);
    // Escaped at the top: on its next step it is still where it was.
    const y = lander.y;
    lander.update(STEP, random);
    expect(Math.abs(lander.y - y)).toBeLessThan(2);
  });

  it('gives up if its man is shot, and flies on', () => {
    const { random, abductions, man, lander } = setUp();
    run(abductions, [lander], [man], 30, random, null, () => lander.mode === 'rising');
    man.die();
    abductions.update(STEP, [lander], [man], null, 1);
    expect(lander.mode).toBe('flying');
    expect(lander.prey).toBe(null);
  });
});

describe('rescue', () => {
  /** A man falling from a height at x 1000. */
  function falling(random: () => number, x = 1000, y = 100): Man {
    const m = new Man();
    m.stand(x, random);
    m.y = y;
    m.release();
    return m;
  }

  it('catches a falling man when the ship flies into him, for 500 points', () => {
    const random = seeded(6);
    const abductions = new Abductions(random, { rests: false });
    let points = 0;
    abductions.points.connect((n) => (points += n));
    const man = falling(random);
    abductions.update(STEP, [], [man], ship(1000, 300), 1);
    expect(man.state).toBe('falling');
    abductions.update(STEP, [], [man], ship(1000, man.hitY), 1);
    expect(man.state).toBe('caught');
    expect(points).toBe(tuning.rescue.catchScore);
  });

  it('hangs each man caught after the first a little further forward, below the ship, legs swinging with it', () => {
    const random = seeded(7);
    const abductions = new Abductions(random, { rests: false });
    const a = falling(random), b = falling(random, 1000, 110);
    const s = ship(1000, 105);
    abductions.update(STEP, [], [a, b], s, 1);
    expect([a.state, b.state]).toEqual(['caught', 'caught']);
    run(abductions, [], [a, b], 1, random, s);
    expect(b.x - a.x).toBeCloseTo(tuning.rescue.holdStep, 0);
    expect(a.y).toBe(s.y - tuning.rescue.hangDrop);
    // Flying fast to the right, their legs swing back.
    run(abductions, [], [a, b], 1, random, ship(1000, 105, 1, 900));
    expect(a.swing).toBeLessThan(-0.2);
  });

  it('sets the men down one at a time, each at least 5% of the screen width from any man on the ground, then they celebrate', () => {
    const random = seeded(8);
    const abductions = new Abductions(random, { rests: false });
    let points = 0;
    abductions.points.connect((n) => (points += n));
    const caught = [0, 1, 2].map((i) => {
      const m = falling(random);
      m.catchOn(i);
      return m;
    });
    const standing = new Man();
    standing.stand(1000, random);
    const men = [...caught, standing];
    // The ship flies down low and holds still over the man on the ground: nobody lets go too close to him.
    const low = ship(1000, GROUND_Y + tuning.ship.minHeight);
    run(abductions, [], men, 2, random, low);
    expect(caught.every((m) => m.state === 'caught')).toBe(true);
    // Moving along, they let go one at a time. Each, as he lets go, is well away from every man already down.
    let x = 1000;
    const down: Man[] = [standing];
    for (let i = 0; i < 8 * 60; i++) {
      x += 60 * STEP;
      abductions.update(STEP, [], men, ship(x, low.y), 1);
      for (const m of caught) {
        if (m.state !== 'falling' || down.includes(m)) continue;
        for (const o of down) expect(Math.abs(m.x - o.x)).toBeGreaterThanOrEqual(VW * tuning.rescue.spacing);
        down.push(m);
      }
      for (const m of men) m.update(STEP, null, random);
    }
    expect(down.length).toBe(4);
    expect(caught.every((m) => m.state === 'walking' || m.state === 'landing')).toBe(true);
    // 500 times the number set down together: 500, 1000, 1500.
    expect(points).toBe(tuning.rescue.setDownScore * (1 + 2 + 3));
  });

  it('never sets a man down on top of a man a lander is coming for', () => {
    const random = seeded(12);
    const abductions = new Abductions(random, { rests: false });
    const man = falling(random);
    man.catchOn(0);
    const cowering = new Man();
    cowering.stand(1000, random);
    cowering.target(random);
    run(abductions, [], [man, cowering], 2, random, ship(1000, GROUND_Y + tuning.ship.minHeight));
    expect(man.state).toBe('caught');
  });

  it('makes a man set down celebrate before he walks on', () => {
    const random = seeded(9);
    const abductions = new Abductions(random, { rests: false });
    const man = falling(random);
    man.catchOn(0);
    run(abductions, [], [man], 3, random, ship(1000, GROUND_Y + tuning.ship.minHeight), () => man.state === 'walking');
    expect(man.state).toBe('walking');
    expect(man.celebrate).toBeGreaterThan(0);
    const x = man.x;
    man.update(0.5, null, random);
    expect(man.x).toBe(x);
  });

  it('drops every man on the cable when the ship is lost', () => {
    const random = seeded(10);
    const abductions = new Abductions(random, { rests: false });
    const men = [falling(random), falling(random)];
    men.forEach((m, i) => m.catchOn(i));
    abductions.shipLost(men);
    expect(men.every((m) => m.state === 'falling')).toBe(true);
  });
});

describe('abduction in play', () => {
  function setUp(): Play {
    const world = new World();
    const play = new Play(world, new Blasts(world), seeded(11));
    play.start('planetoid');
    return play;
  }

  it('kills a man hit by the laser, but never with a smart bomb', () => {
    const play = setUp();
    const man = play.men[0];
    if (!man) throw new Error('no man');
    man.state = 'falling';
    Object.assign(man, { x: play.ship.x + 100, y: play.ship.y - tuning.men.middle });
    expect(play.laserTargets().some((t) => t.target === man)).toBe(true);
    expect(play.targets().some((t) => t.target === man)).toBe(false);
    play.fire();
    expect(man.alive).toBe(false);
  });

  it('drops the man alive when the laser hits the lander, and kills him only when it hits his body', () => {
    const shoot = (beamY: (lander: { y: number }, man: { hitY: number }) => number): { lander: Lander; man: Man } => {
      const play = setUp();
      for (const l of play.landers) l.alive = false;
      const lander = play.landers[0], man = play.men[0];
      if (!lander || !man) throw new Error('missing');
      lander.spawn(Math.random);
      man.grab();
      Object.assign(lander, { x: play.ship.x + 150, xd: play.ship.x + 150, y: 100, mode: 'rising', prey: man });
      Object.assign(man, { x: lander.xd, y: lander.y - tuning.abduction.carryDrop });
      play.ship.facing = 1;
      play.ship.y = beamY(lander, man) - tuning.laser.heightOffset;
      play.fire();
      return { lander, man };
    };
    // Through the very bottom of the lander's hit area: the lander dies, the man falls alive.
    const low = shoot((l) => l.y - tuning.laser.hitLanders + 1);
    expect(low.lander.alive).toBe(false);
    expect(low.man.alive).toBe(true);
    expect(low.man.state).toBe('falling');
    // Through his body: he dies.
    const body = shoot((_, m) => m.hitY);
    expect(body.man.alive).toBe(false);
  });

  it('drops the man when a lander carrying him is shot', () => {
    const play = setUp();
    const lander = play.landers[0], man = play.men[0];
    if (!lander || !man) throw new Error('missing');
    for (const m of play.men) m.stand(m.x, Math.random);
    man.grab();
    Object.assign(lander, { mode: 'rising', prey: man });
    play.kill(lander, 'lander', false);
    expect(man.state).toBe('falling');
    expect(lander.mode).toBe('flying');
  });

  it('keeps abducting landers from firing missiles, and from being steered by the flock', () => {
    const play = setUp();
    const world = new World();
    world.camX = 1000;
    for (const l of play.landers) l.alive = false;
    const lander = play.landers[0];
    if (!lander) throw new Error('no lander');
    lander.spawn(Math.random);
    Object.assign(lander, { x: 1000, xd: 1000, y: 0, mode: 'descending', fireIn: 0 });
    play.missiles.update(STEP, [lander], { x: 1000, y: 0, alive: true }, world, Math.random);
    expect(play.missiles.inFlight(lander)).toBe(false);
  });

  it('brings every man back for a new game, while the dead stay dead from one level to the next', () => {
    const play = setUp();
    play.men[0]?.die();
    Man.dropAll(play.men, seeded(1));
    expect(play.men[0]?.alive).toBe(false);
    play.start('planetoid');
    expect(play.men.every((m) => m.alive)).toBe(true);
  });
});
