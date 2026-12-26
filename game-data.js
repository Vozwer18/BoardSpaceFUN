const clean = (s) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");
const currency = (n, map) =>
  ["$", "₫", "✦", "¥"][map] +
  (n * [1, 25000, 5, 7][map]).toLocaleString("en-US");
const durations = [15, 20, 30, 45, 50, 60, 70, 80, 90];
function playerStats(cash) {
  return {
    cash,
    pos: 0,
    laps: 0,
    skip: 0,
    frozen: 0,
    detained: false,
    jailTurns: 0,
    pendingTrip: null,
    loans: 0,
    tax: 0,
    shield: 0,
    escape: 0,
    free: 0,
    half: 0,
    reroll: 0,
    earth: [],
    fire: [],
    earthHits: 0,
    fireHits: 0,
    waterHits: 0,
    trail: [],
    junctions: {},
  };
}
if (typeof module !== "undefined")
  module.exports = { playerStats, currency, durations, clean };
