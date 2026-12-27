const { randomInt, randomUUID } = require("node:crypto");
const { distribute } = require("./card-settlement.cjs");
const {
  card,
  points,
  ordered,
  combinations,
  findBestPhoms,
  checkU,
  isUKhan,
  canEat,
  pendingEaten,
  rankPlayers,
  sendCardsToPrevPhoms,
} = require("./phom-rules.cjs");

function deal(dealer, rng = randomInt, count = 4) {
  const noc = Array.from({ length: 52 }, (_, id) => card(id));
  for (let i = 51; i > 0; i--) {
    const j = rng(i + 1);
    [noc[i], noc[j]] = [noc[j], noc[i]];
  }
  const hands = Array.from({ length: count }, () => []);
  for (let i = 0; i < 9 * count + 1; i++)
    hands[(dealer + i) % count].push(noc.pop());
  return { hands, noc };
}
const ids = (cards) => cards.map((c) => c.id);
function payouts(players, winner, reason, chotVictim, enableDenChot) {
  const transfers = [];
  let denSeat = null,
    denReason = null;
  const pay = (from, multiple, why) =>
    transfers.push({ from, to: winner.i, multiple, why });
  if (reason === "points") {
    for (const [place, p] of rankPlayers(players).entries()) {
      p.place = place + 1;
      if (place) pay(p.i, p.isMom ? 5 : place, p.isMom ? "mom" : "rank");
    }
  } else {
    winner.place = 1;
    const eaten = winner.eatenCards;
    if (
      reason !== "khan" &&
      eaten.length === 3 &&
      eaten.every((c) => c.sourcePlayerId === eaten[0].sourcePlayerId)
    ) {
      denSeat = eaten[0].sourcePlayerId;
      denReason = "three";
    } else if (enableDenChot && chotVictim != null && chotVictim !== winner.i) {
      denSeat = chotVictim;
      denReason = "chot";
    }
    const price = reason === "tron" ? 10 : 5;
    if (denSeat != null) pay(denSeat, (players.length - 1) * price, "den");
    else for (const p of players) if (p !== winner) pay(p.i, price, reason);
  }
  return {
    transfers,
    result: { winner: winner.i, reason, denSeat, denReason },
  };
}
function createPhom(
  settings,
  seats,
  send,
  settle,
  draw = deal,
  { first, onDone, room } = {},
) {
  const members = seats.slice();
  const order = members.flatMap((p, i) => (p ? [i] : []));
  const count = order.length;
  if (count < 2 || seats.length > 4) throw Error("Expected 2–4 players");
  const dealerIndex = order.includes(first)
    ? order.indexOf(first)
    : randomInt(count);
  const dealer = order[dealerIndex],
    id = randomUUID();
  const { hands, noc } = draw(dealerIndex, randomInt, count);
  const balances = new Map(
    order.map((i) => [
      i,
      settings.practice || members[i].bot ? Infinity : members[i].balance,
    ]),
  );
  const players = order.map((i, index) => ({
    i,
    name: members[i].name,
    pic: members[i].pic,
    hand: hands[index],
    eatenCards: [],
    discardedCards: [],
    phoms: [],
    sent: [],
    isMom: null,
    turnOrder: (index + count - dealerIndex) % count,
    place: null,
    delta: 0,
  }));
  const bySeat = (i) => players.find((p) => p.i === i);
  let meldOrder = 0;
  const transfers = [];
  let phase = "DEALING",
    turn = dealer,
    serial = 0,
    timer,
    deadline = 0,
    stopped = false,
    last = null,
    result = null,
    chotVictim = null,
    legal = [],
    hint = null,
    preview = null,
    meldChoices = [],
    event = { action: "DEALING", seat: dealer };
  // Eating rotates the piles without advancing the count of public discards.
  // The fourth slot follows the pile, not the number of turns a seat has played.
  const finalDiscard = (p) => p.discardedCards.length === 3;
  function snapshot(i) {
    const reveal = !!result;
    const viewer = bySeat(i);
    return {
      type: "phom",
      id,
      phase,
      turn,
      serial,
      dealer,
      noc: noc.length,
      finalRound: finalDiscard(bySeat(turn)),
      last,
      event,
      result,
      remaining: Math.max(0, deadline - Date.now()),
      chotVictim,
      isChotEaten: chotVictim !== null,
      transfers: transfers.map((v) => ({ ...v })),
      ...(turn === i && !reveal
        ? {
            legal,
            hint,
            preview,
            meldChoices: phase === "SHOWDOWN_MELD" ? meldChoices : undefined,
            drawn: event.action === "DRAW" ? viewer.hand.at(-1)?.id : undefined,
          }
        : {}),
      // Only the owner receives this suggestion, including between turns.
      sortMelds:
        !reveal && viewer
          ? findBestPhoms(viewer.hand, pendingEaten(viewer))?.phoms.map(
              (group) => ids(ordered(group)),
            )
          : undefined,
      players: players.map((p) => ({
        i: p.i,
        name: p.name,
        pic: p.pic,
        delta: p.delta,
        count: p.hand.length,
        hand:
          i === p.i || reveal ? ids(p.hand).sort((a, b) => a - b) : undefined,
        phoms: p.phoms.map(ids),
        eatenCards: p.eatenCards.slice(),
        discardedCards: p.discardedCards.slice(),
        sent: p.sent.slice(),
        isMom: p.isMom,
        place: p.place,
        points: !reveal || p.isMom === null ? null : points(p.hand),
      })),
    };
  }
  function broadcast() {
    seats.forEach((s, i) => {
      if (s && !s.bot) send(i, snapshot(i));
    });
  }
  function finish(winner, reason) {
    clearTimeout(timer);
    deadline = 0;
    const final = payouts(
      players,
      winner,
      reason,
      chotVictim,
      settings.enableDenChot,
    );
    result = final.result;
    transfers.push(...final.transfers);
    distribute(transfers, players, balances, settings.stake);
    phase = "saving";
    serial++;
    broadcast();
    const receipt = {
      game: "phom",
      id,
      room,
      stake: settings.stake,
      dealer,
      result,
      transfers,
      players: players.map((p) => ({
        i: p.i,
        name: p.name,
        id: members[p.i].playerId ?? null,
        place: p.place,
        points: p.isMom === null ? null : points(p.hand),
        isMom: p.isMom,
        delta: p.delta,
        details: {
          hand: ids(p.hand),
          phoms: p.phoms.map(ids),
          discardedCards: p.discardedCards,
          eatenCards: p.eatenCards,
          sent: p.sent,
        },
      })),
    };
    async function save() {
      try {
        if (!settings.practice) await settle(receipt);
      } catch (err) {
        console.error("Phom settlement", id, err.code);
        if (!stopped) timer = setTimeout(save, 3000);
        return;
      }
      if (stopped) return;
      phase = "done";
      broadcast();
      onDone?.(result);
    }
    save();
  }
  function schedule(next, options, suggest, plan = null) {
    clearTimeout(timer);
    phase = next;
    serial++;
    legal = options;
    hint = suggest;
    preview = plan;
    const duration = seats[turn].bot ? 950 : 15000;
    deadline = Date.now() + duration;
    timer = setTimeout(() => answer(turn, { id, serial, ...hint }), duration);
    broadcast();
  }
  function discard(p, c) {
    p.hand = p.hand.filter((x) => x.id !== c.id);
    last = { ...c, sourcePlayerId: p.i, chot: finalDiscard(p) };
    p.discardedCards.push(last);
    event = { action: "DISCARD", seat: p.i, card: c.id };
    if (!p.hand.length) return finish(p, "gui");
    if (players.every((q) => q.discardedCards.length === 4))
      return finish(rankPlayers(players)[0], "points");
    turn = order[(order.indexOf(turn) + 1) % count];
    const eat = canEat(bySeat(turn), last);
    schedule("TURN_ACTION", eat ? ["DRAW", "EAT"] : ["DRAW"], {
      action: eat ? "EAT" : "DRAW",
    });
  }
  function afterPickup(p) {
    // A taken final discard can give an already laid player another turn.
    const required = pendingEaten(p);
    const plans = combinations(p.hand, required);
    const win = checkU(p.hand, required, plans);
    if (win) {
      p.phoms = win.phoms;
      p.isMom = false;
      p.hand = [];
      if (win.remainingCards.length)
        p.discardedCards.push({
          ...win.remainingCards[0],
          sourcePlayerId: p.i,
          chot: finalDiscard(p),
        });
      return finish(p, win.reason);
    }
    if (finalDiscard(p)) {
      if (p.isMom !== null && !plans[0].phoms.length) return afterMeld(p);
      // Do not break a meld just to send its cards. Compare the legal layouts
      // by deadwood after sending and the last discard.
      const targets = players.filter((q) => q.isMom !== null);
      let best;
      for (const plan of plans) {
        if (findBestPhoms(plan.remainingCards).phoms.length) continue;
        const sent = sendCardsToPrevPhoms(plan.remainingCards, targets);
        if (
          !best ||
          sent.score < best.score ||
          (sent.score === best.score && plan.points < best.plan.points)
        )
          best = { plan, score: sent.score };
      }
      // Offer only subsets of legal layouts. This also ensures that a
      // staged lay leaves a separate meld available for each taken card.
      const choices = new Map();
      for (const { phoms } of plans) {
        for (let mask = 1; mask < 1 << phoms.length; mask++) {
          const groups = phoms.filter((_, i) => mask & (1 << i)).map(ids);
          // A manual selection is a flat set of card IDs, not a grouping.
          const key = groups
            .flat()
            .sort((a, b) => a - b)
            .join(",");
          if (!choices.has(key)) choices.set(key, groups);
        }
      }
      meldChoices = [...choices.values()];
      return schedule(
        "SHOWDOWN_MELD",
        ["MELD"],
        { action: "MELD" },
        best.plan.phoms.map(ids),
      );
    }
    const allowed = [
      ...new Set(plans.flatMap((plan) => ids(plan.remainingCards))),
    ];
    const preferred = plans[0].remainingCards.reduce((a, b) =>
      a.rank > b.rank ? a : b,
    );
    schedule("TURN_DISCARD", allowed, {
      action: "DISCARD",
      card: preferred.id,
    });
  }
  function afterMeld(p) {
    const { moves, discard: best } = sendCardsToPrevPhoms(p.hand, players);
    const allowed = ids(p.hand);
    if (moves.length) allowed.push("SEND");
    schedule(
      "TURN_DISCARD",
      allowed,
      moves.length ? { action: "SEND" } : { action: "DISCARD", card: best.id },
      moves.map((m) => ({ id: m.card.id, seat: m.seat, k: m.k })),
    );
  }
  function answer(i, msg) {
    if (
      stopped ||
      result ||
      i !== turn ||
      msg.id !== id ||
      msg.serial !== serial
    )
      return false;
    const p = bySeat(i),
      { action } = msg;
    if (action === "DISCARD") {
      if (
        phase !== "TURN_DISCARD" ||
        !Number.isInteger(msg.card) ||
        !legal.includes(msg.card)
      )
        return false;
      discard(
        p,
        p.hand.find((c) => c.id === msg.card),
      );
    } else if (typeof action !== "string" || !legal.includes(action))
      return false;
    else if (action === "DRAW" || action === "EAT") {
      const eat = action === "EAT";
      if (eat) {
        // Eating consumes no stock. Move each open stack one seat forward:
        // the eater inherits the gap left by the card they just picked up.
        bySeat(last.sourcePlayerId).discardedCards.pop();
        const stacks = players.map((q) => q.discardedCards);
        players.forEach(
          (q, k) => (q.discardedCards = stacks[(k + count - 1) % count]),
        );
        p.eatenCards.push(last);
        p.hand.push(last);
        if (last.chot) chotVictim = last.sourcePlayerId;
        transfers.push({
          from: last.sourcePlayerId,
          to: i,
          multiple: last.chot ? 4 : Math.min(3, p.eatenCards.length),
          why: last.chot ? "chot" : "eat",
        });
      } else p.hand.push(noc.pop());
      event = { action, seat: i, ...(eat ? { card: last.id } : {}) };
      last = null;
      afterPickup(p);
    } else if (action === "MELD") {
      let chosen = preview;
      if (msg.cards !== undefined) {
        if (
          !Array.isArray(msg.cards) ||
          msg.cards.length < 3 ||
          msg.cards.length > p.hand.length
        )
          return false;
        chosen = meldChoices.find((groups) => {
          const cards = groups.flat();
          return (
            cards.length === msg.cards.length &&
            cards.every((c) => msg.cards.includes(c))
          );
        });
        if (!chosen) return false;
      }
      if (p.isMom === null) p.turnOrder = meldOrder++;
      p.phoms.push(
        ...chosen.map((group) =>
          group.map((id) => p.hand.find((c) => c.id === id)),
        ),
      );
      p.isMom = !p.phoms.length;
      p.hand = p.hand.filter((c) => !p.phoms.flat().includes(c));
      event = { action, seat: i };
      if (!p.hand.length) finish(p, "gui");
      else if (msg.cards !== undefined) afterPickup(p);
      else afterMeld(p);
    } else if (action === "SEND") {
      for (const m of preview) {
        const target = bySeat(m.seat);
        const c = p.hand.find((c) => c.id === m.id);
        target.phoms[m.k] = ordered([...target.phoms[m.k], c]);
        p.hand = p.hand.filter((a) => a !== c);
        p.sent.push(m);
      }
      event = { action, seat: i, count: preview.length };
      if (!p.hand.length) finish(p, "gui");
      else afterMeld(p);
    } else return false;
    return true;
  }
  return {
    id,
    snapshot,
    answer,
    start() {
      if (phase !== "DEALING" || stopped) return;
      const khan =
        settings.enableUKhan &&
        players
          .slice()
          .sort((a, b) => a.turnOrder - b.turnOrder)
          .find((p) => isUKhan(p.hand));
      if (khan) return finish(khan, "khan");
      afterPickup(bySeat(dealer));
    },
    stop() {
      stopped = true;
      clearTimeout(timer);
    },
    replace(i) {
      if (i === turn && !result) schedule(phase, legal, hint, preview);
    },
    resume() {},
    get done() {
      return phase === "done";
    },
  };
}
module.exports = { deal, payouts, createPhom };
