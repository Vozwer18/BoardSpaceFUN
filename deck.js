// Shared artwork. Each ruleset supplies its own rank and suit mapping.
function cardFace(rank, suit, animal) {
  const corner = "<span>" + rank + "<br>" + suit + "</span>";
  if ("JQK".includes(rank))
    return corner + `<em class="court ${animal} ${rank}"></em>` + corner;
  const n = rank === "A" ? 1 : Number(rank);
  const pips = [];
  const pip = (x, y) =>
    pips.push(
      `<b style="left:${x}%;top:${y}%;--flip:${y > 50 ? 180 : 0}deg">${suit}</b>`,
    );
  if (n % 2 && n !== 7) pip(50, 50);
  if (n === 2 || n === 3) {
    pip(50, 15);
    pip(50, 85);
  }
  if (n >= 4) {
    const rows = n >= 9 ? [14, 38, 62, 86] : n >= 6 ? [14, 50, 86] : [14, 86];
    for (const y of rows) {
      pip(33, y);
      pip(67, y);
    }
    if (n === 7) pip(50, 32);
    if (n === 8 || n === 10) {
      pip(50, 30);
      pip(50, 70);
    }
  }
  return corner + `<em class="pips p${n}">${pips.join("")}</em>` + corner;
}
