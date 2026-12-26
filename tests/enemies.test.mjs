import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { Script } from 'node:vm';

// Run the game's own targeting, movement, attack and patch functions without WebGL.
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const start = html.indexOf('function inPoison(');
const end = html.indexOf('function hitAliens(', start);
assert.ok(start >= 0 && end > start, 'Cannot locate enemy logic in index.html');
const combat = new Script('"use strict";\n' + html.slice(start, end), {
  filename: 'index.html',
  lineOffset: html.slice(0, start).split('\n').length - 2,
});
const noop = () => {};

function alien(x, z = 0) {
  return {
    x, z, stage: 1, cool: 1.1, windup: 0, think: 0, plantTime: 0, plantTarget: null,
    hp: 95, maxHp: 95, phase: 0, hit: 0,
    model: { position: { set: noop }, rotation: {} }, body: { position: {} },
    limbs: Array.from({ length: 4 }, () => ({ rotation: {} })), skin: { emissive: { set: noop } },
    bar: { position: { set: noop }, quaternion: { copy: noop } }, fill: { scale: {}, position: {} },
    ring: { position: {}, scale: { set: noop }, material: { color: { set: noop } } },
  };
}

function patch(x, blades = 2) {
  return { x, z: 0, state: 0, neighbors: [], roots: Array.from({ length: blades }, () => ({ char: 0 })) };
}

function field(enemies, list) {
  const game = {
    enemies, list, zones: [], camera: { position: { x: 20, z: 0 } }, edge: 28,
    elapsed: 0, ended: false, health: 100, damageFlash: 0,
    cleared: 0, active: 0, burnedBlades: 0, regrown: 0, wilted: 0,
    clamp: (x, min, max) => Math.max(min, Math.min(x, max)),
    encodeBlade: noop, refreshMaps: noop, showNotice: noop,
  };
  combat.runInNewContext(game);
  for (const g of list) game.wiltPatch(g);
  game.advance = (steps, dt = 1 / 60) => {
    for (let i = 0; i < steps; i++) {
      game.elapsed += dt;
      game.updateEnemies(dt);
    }
  };
  return game;
}

test('an alien four units away reaches and restores a cleared patch within 600 frames', () => {
  for (const e of [alien(4), alien(2.4, 3.2)]) {
    const g = patch(0);
    const game = field([e], [g]);
    game.advance(600);
    assert.equal(g.state, 0, `patch still cleared, distance ${Math.hypot(e.x, e.z)}`);
    assert.equal(game.regrown, 1);
    assert.equal(game.cleared, 0);
    assert.equal(game.burnedBlades, 0);
  }
});

test('planting starts strictly inside 0.9 and requires 1.05 seconds in range', () => {
  for (const distance of [0, 0.8, 0.9, 1.05, 1.15]) {
    const e = alien(distance), g = patch(0);
    const game = field([e], [g]);
    if (distance >= 0.9) {
      game.advance(1);
      assert.ok(e.x < distance);
      assert.equal(e.plantTime, 0);
      for (let i = 0; i < 10 && e.x >= 0.9; i++) game.advance(1);
      assert.ok(e.x < 0.9);
    }
    const stop = e.x;
    game.advance(20, 0.05);
    assert.equal(e.x, stop);
    assert.equal(g.state, 2);
    game.advance(1, 0.05);
    assert.equal(g.state, 0);
  }
});

test('player pursuit keeps the 1.15 stop threshold and 1.05 travel limit', () => {
  const e = alien(1.16);
  const game = field([e], []);
  game.camera.position.x = 0;
  game.advance(1, 0.05);
  assert.equal(e.x, 1.05);
  e.x = 1.15;
  game.advance(1, 0.05);
  assert.equal(e.x, 1.15);
});

test('a nearby player interrupts planting for pursuit and a telegraphed attack', () => {
  const e = alien(0), g = patch(0.8);
  const game = field([e], [g]);
  e.cool = 0;
  game.advance(16, 0.05);
  assert.ok(e.plantTime > 0);
  game.camera.position.x = 5.6;
  game.advance(1, 0.05);
  assert.ok(e.x > 0);
  assert.equal(e.plantTime, 0);
  game.camera.position.x = 1.1;
  game.advance(1, 0.05);
  assert.equal(e.plantTime, 0);
  assert.ok(e.windup > 0);
  assert.equal(game.health, 100);
  game.advance(15, 0.05);
  assert.equal(game.health, 84.8);
  assert.equal(game.regrown, 0);
  game.camera.position.x = 20;
  game.advance(20, 0.05);
  assert.equal(g.state, 2);
  game.advance(1, 0.05);
  assert.equal(g.state, 0);
});

test('active poison excludes targets and neighbors until it expires', () => {
  const e = alien(0), near = patch(-0.3), safe = patch(0.8);
  safe.neighbors = [0];
  const game = field([e], [near, safe]);
  const zone = { x: -5.1, z: 0, radius: 5, life: 5.2 };
  game.zones.push(zone);
  game.advance(22, 0.05);
  assert.equal(e.plantTarget, null);
  assert.equal(safe.state, 0);
  assert.equal(near.state, 2);
  assert.equal(game.cleared, 1);
  assert.equal(game.burnedBlades, 2);
  zone.life = 0;
  game.advance(60, 0.05);
  assert.equal(near.state, 0);
  assert.equal(game.cleared, 0);
  assert.equal(game.burnedBlades, 0);
});

test('new poison invalidates a cached target without transferring its timer', () => {
  const e = alien(0), first = patch(-0.45), second = patch(0.65);
  const game = field([e], [first, second]);
  game.advance(16, 0.05);
  assert.equal(e.plantTarget, first);
  game.zones.push({ x: -5.1, z: 0, radius: 5, life: 5.2 });
  game.advance(1, 0.05);
  assert.equal(e.plantTarget, second);
  game.advance(19, 0.05);
  assert.equal(game.regrown, 0);
  game.advance(1, 0.05);
  assert.equal(second.state, 0);
  assert.equal(first.state, 2);
});

test('two aliens sharing a target restore at most three patches once, counting each blade', () => {
  const list = [patch(0, 1), patch(1, 2), patch(-1, 3), patch(1.5, 4)];
  list[0].neighbors = [1, 2, 3];
  const game = field([alien(0), alien(0)], list);
  assert.equal(game.cleared, 4);
  assert.equal(game.burnedBlades, 10);
  game.advance(21, 0.05);
  assert.deepEqual(list.map(g => g.state), [0, 0, 0, 2]);
  assert.equal(game.regrown, 3);
  assert.equal(game.cleared, 1);
  assert.equal(game.burnedBlades, 4);
  assert.equal(game.plantAt(list[0]), 0);
  assert.equal(game.burnedBlades, 4);
});

test('poison clearing a partly burned patch and replanting it preserve both counts', () => {
  const g = patch(0, 3);
  const game = field([alien(0.8)], []);
  game.list.push(g);
  g.state = 1;
  g.roots[0].char = 1;
  game.active = game.burnedBlades = 1;
  const zone = { x: 0, z: 0, radius: 5 };
  assert.equal(game.wipeZone(zone), 1);
  assert.equal(game.wipeZone(zone), 0);
  assert.equal(game.active, 0);
  assert.equal(game.cleared, 1);
  assert.equal(game.burnedBlades, 3);
  game.advance(21, 0.05);
  assert.equal(game.cleared, 0);
  assert.equal(game.burnedBlades, 0);
  assert.equal(g.out, 0);
  assert.ok(g.roots.every(r => r.char === 0 && r.heat === 0 && r.lit === 0));
});
