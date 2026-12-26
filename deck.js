// Shared artwork. Each ruleset supplies its own rank and suit mapping.
function cardFace(rank, suit, animal) {
  const corner = "<span>" + rank + "<br>" + suit + "</span>";
  if ("JQK".includes(rank))
    return corner + `<em class="court ${animal} ${rank}"></em>` + corner;
  return corner + `<em class="pips"><b>${suit}</b></em>` + corner;
}
