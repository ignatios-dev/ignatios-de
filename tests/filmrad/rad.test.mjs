import test from "node:test";
import assert from "node:assert/strict";
import { buildSpinPath, samplePath, slotAtPointer, targetRotation } from "../../public/filmrad/js/wheel-math.js";
import { drawFilms, fillSlots, randomInt, replaceFilm } from "../../public/filmrad/js/selection.js";

const films = (n) => Array.from({ length: n }, (_, i) => ({ tmdbId: i + 1 }));

test("Zeiger und ausgeloster Platz stimmen immer überein", () => {
  for (let count = 1; count <= 10; count++)
    for (let slot = 0; slot < count; slot++)
      for (const from of [0, 17.3, -412.9, 3600.01])
        for (const direction of [1, -1])
          for (const edge of [-0.38, 0, 0.38]) {
            const to = targetRotation({ from, slot, count, turns: 4, direction });
            const offset = (edge * 360) / count;
            assert.equal(slotAtPointer(to, count), slot);
            assert.equal(slotAtPointer(to + offset, count), slot, "auch vor dem Einrasten");
            assert.ok(Math.abs(to - from) >= 4 * 360 && Math.abs(to - from) < 5 * 360 + 1e-6);
            const path = buildSpinPath({ from, to, windup: 12 * direction, offset });
            assert.equal(samplePath(path, 0), from);
            assert.ok(Math.abs(samplePath(path, 1) - to) < 1e-9);
            assert.ok(path.every(Number.isFinite));
          }
});

test("randomInt verwirft den verzerrten Rest und ist gleichverteilt", () => {
  const values = [2 ** 32 - 1, 13];
  assert.equal(randomInt(10, (b) => (b[0] = values.shift())), 3);
  const hits = Array(10).fill(0);
  for (let i = 0; i < 100_000; i++) hits[randomInt(10)]++;
  assert.ok(hits.every((n) => n > 9_400 && n < 10_600), hits.join());
});

test("drawFilms zieht ohne Dubletten und tauscht zuerst Gezeigtes aus", () => {
  const pool = films(25);
  const first = drawFilms(pool, 10);
  const second = drawFilms(pool, 10, first);
  assert.equal(new Set(second.map((f) => f.tmdbId)).size, 10);
  assert.ok(second.every((film) => !first.includes(film)));
  assert.equal(drawFilms(films(4), 10).length, 4);
  assert.deepEqual(drawFilms([], 10), []);
});

test("replaceFilm besetzt nach oder verkleinert das Rad", () => {
  const pool = films(4);
  assert.deepEqual(replaceFilm(pool.slice(0, 3), 2, pool).map((f) => f.tmdbId), [1, 4, 3]);
  assert.deepEqual(replaceFilm(pool, 2, pool).map((f) => f.tmdbId), [1, 3, 4]);
});

test("fillSlots wiederholt alle Filme gleich oft", () => {
  assert.equal(fillSlots(films(10), 6).length, 10);
  assert.equal(fillSlots(films(4), 6).length, 8);
  assert.equal(fillSlots(films(1), 6).length, 6);
  assert.deepEqual(fillSlots([], 6), []);
});
