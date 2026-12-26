const test = require("node:test");
const assert = require("node:assert/strict");
const { groups } = require("../hand-sort.js");

test("Sâm groups runs, triples and quads before pairs and singles without changing the hand", () => {
  const hand = Object.freeze([0, 4, 8, 17, 18, 28, 36, 37, 38, 48]);
  assert.deepEqual(groups(hand), [[48, 0, 4, 8], [36, 37, 38], [17, 18], [28]]);
  assert.deepEqual(groups([4, 5, 6, 7, 21, 0, 1]), [
    [4, 5, 6, 7],
    [0, 1],
    [21],
  ]);
  assert.deepEqual(groups([0, 44, 48]), [[44, 48, 0]]);
  assert.deepEqual(groups([40, 44, 48]), [[40, 44, 48]]);
  assert.deepEqual(groups([4, 5, 9, 12, 8, 0]), [
    [0, 4, 8],
    [5, 9, 12],
  ]);
});

test("Phỏm keeps the legal meld layout together, then disjoint pairs and near runs, then singles", () => {
  assert.deepEqual(groups([0, 44, 24, 25, 8, 12, 16, 31], [[8, 12, 16]]), [
    [8, 12, 16],
    [0, 44],
    [24, 25],
    [31],
  ]);
  assert.deepEqual(groups([0, 48, 2, 10, 19], []), [[0, 48], [2, 10], [19]]);
  assert.deepEqual(groups([0, 3, 4, 7], []), [
    [0, 3],
    [4, 7],
  ]);
  assert.deepEqual(groups([16, 5, 7, 8], []), [
    [5, 7],
    [8, 16],
  ]);
  assert.deepEqual(groups([], []), []);
});

test("Numbered cards have a single central suit and two corner indices in both games", () => {
  const { readFileSync } = require("node:fs");
  const { runInNewContext } = require("node:vm");
  const face = runInNewContext(
    readFileSync(require.resolve("../deck.js"), "utf8") + "\ncardFace",
  );
  for (const animal of ["cat", "duck"])
    for (let n = 2; n <= 10; n++)
      for (const suit of ["♥", "♦", "♣", "♠"]) {
        const markup = face(String(n), suit, animal);
        assert.equal(
          markup.split("<span>" + n + "<br>" + suit + "</span>").length,
          3,
        );
        assert.equal(markup.split("<b>" + suit + "</b>").length, 2);
      }
});
