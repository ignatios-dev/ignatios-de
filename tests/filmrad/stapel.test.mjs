import test from "node:test";
import assert from "node:assert/strict";
import { dealOrder, dealTimes } from "../../public/filmrad/js/deck-timing.js";
import { drawFilms, fillSlots, randomInt, replaceFilm } from "../../public/filmrad/js/selection.js";

const films = (n) => Array.from({ length: n }, (_, i) => ({ tmdbId: i + 1 }));

test("Letzte Karte ist immer der ausgeloste Film", () => {
  for (let count = 1; count <= 12; count++)
    for (let winner = 0; winner < count; winner++) {
      const order = dealOrder({ winner, count, deals: 27 });
      assert.equal(order.length, 27);
      assert.equal(order.at(-1), winner);
      assert.ok(order.every((slot) => slot >= 0 && slot < count));
      if (count > 1) assert.ok(order.every((slot, i) => slot !== order[i - 1]), "nie zweimal dieselbe Karte");
    }
});

test("Karten fallen immer langsamer und enden genau zur Dauer", () => {
  for (const duration of [3900, 4250, 4600]) {
    const times = dealTimes({ duration });
    const gaps = times.slice(1).map((t, i) => t - times[i]);
    assert.equal(times[0], 0);
    assert.ok(Math.abs(times.at(-1) - duration) < 1e-6);
    assert.ok(gaps.every((gap, i) => i === 0 || gap >= gaps[i - 1] - 1e-6));
    assert.ok(gaps[0] >= 80 && gaps[0] < 110 && gaps.at(-1) > 400, `${gaps[0]} … ${gaps.at(-1)}`);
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

test("replaceFilm besetzt nach oder verkleinert den Stapel", () => {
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
