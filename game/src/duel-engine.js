// duel-engine.js — pure rules for Fortune Paw Duel: turns, lanterns, suit chains,
// shields, drawing, damage and the win/loss verdict. No DOM in here.
(function () {
  'use strict';
  const FP = window.FortunePaw;

  const DIFFICULTIES = {
    puppy:  { label: 'Puppy',  rivalHp: 26, rivalDamage: -1, rivalSmarts: 0 },
    lucky:  { label: 'Lucky',  rivalHp: 30, rivalDamage: 0,  rivalSmarts: 1 },
    tycoon: { label: 'Tycoon', rivalHp: 34, rivalDamage: 1,  rivalSmarts: 2 },
  };

  // Small seeded RNG so ?seed= games (and screenshots) are reproducible.
  function makeRng(seed) {
    let state = (seed >>> 0) || 1;
    return function () {
      state = (state * 1664525 + 1013904223) >>> 0;
      return state / 4294967296;
    };
  }

  function shuffle(rng, list) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = list[i]; list[i] = list[j]; list[j] = tmp;
    }
    return list;
  }

  function makeFighter(name, hp) {
    return { name: name, hp: hp, maxHp: hp, shield: 0, hand: [], deck: [], discardPile: [], energy: 0, maxEnergy: 3 };
  }

  function newDuel(options) {
    const difficulty = DIFFICULTIES[options.difficulty] || DIFFICULTIES.lucky;
    const rng = makeRng(options.seed);
    let uid = 1;
    const nextId = function () { return uid++; };
    const player = makeFighter('You', 30);
    const rival = makeFighter('Madame Hoot', difficulty.rivalHp);
    player.deck = shuffle(rng, FP.buildDeck(nextId));
    rival.deck = shuffle(rng, FP.buildDeck(nextId));
    const state = {
      rng: rng, difficulty: options.difficulty, difficultyInfo: difficulty,
      player: player, rival: rival, round: 1, phase: 'player', // player | rival | over
      lastSuit: null, chain: 0, discardedThisTurn: false,
      log: [], lastPlayed: null, winner: null,
      stats: { cardsPlayed: 0, damageDealt: 0, damageTaken: 0, bestChain: 0 },
    };
    drawCards(state, player, 5);
    drawCards(state, rival, 5);
    startTurn(state, player);
    log(state, 'The duel begins. Madame Hoot\'s hand is face-up — plan around it!');
    return state;
  }

  function log(state, line) {
    state.log.push(line);
    if (state.log.length > 30) state.log.shift();
  }

  function drawCards(state, fighter, count) {
    let drawn = 0;
    while (drawn < count && fighter.hand.length < 8) {
      if (fighter.deck.length === 0) {
        if (fighter.discardPile.length === 0) break;
        fighter.deck = shuffle(state.rng, fighter.discardPile);
        fighter.discardPile = [];
        log(state, fighter.name + ' reshuffles the discard pile.');
      }
      fighter.hand.push(fighter.deck.pop());
      drawn++;
    }
    return drawn;
  }

  // A turn: shield halves (it guarded you through the rival's turn), lanterns refill
  // and grow by one each round up to six, then draw two (the opener draws none extra).
  function startTurn(state, fighter) {
    fighter.shield = Math.floor(fighter.shield / 2);
    fighter.maxEnergy = Math.min(6, 2 + state.round);
    fighter.energy = fighter.maxEnergy;
    state.lastSuit = null;
    state.chain = 0;
    state.discardedThisTurn = false;
  }

  function chainBonus(state, card) {
    return state.lastSuit === card.suit && state.chain >= 1 ? 2 : 0;
  }

  // Apply one card for `actor` against `target`. Returns an event list for floaters/sound.
  function playCard(state, actor, target, handIndex) {
    const instance = actor.hand[handIndex];
    if (!instance || state.phase === 'over') return null;
    const card = FP.cardById(instance.cardId);
    if (card.cost > actor.energy) return null;
    actor.hand.splice(handIndex, 1);
    actor.discardPile.push(instance);
    actor.energy -= card.cost;

    const bonus = chainBonus(state, card);
    state.chain = bonus > 0 ? state.chain + 1 : 1;
    state.lastSuit = card.suit;
    if (actor === state.player) {
      state.stats.cardsPlayed++;
      state.stats.bestChain = Math.max(state.stats.bestChain, state.chain);
    }
    const events = [];
    const boosted = bonus > 0 ? ' Chain +2!' : '';

    if (card.dmg) {
      let amount = card.dmg + bonus;
      if (actor === state.rival) amount = Math.max(1, amount + state.difficultyInfo.rivalDamage);
      const dealt = dealDamage(state, target, amount, card.pierce);
      events.push({ kind: 'hurt', side: target === state.player ? 'player' : 'rival', amount: dealt });
      if (actor === state.player) state.stats.damageDealt += dealt;
      else state.stats.damageTaken += dealt;
    }
    if (card.shield) {
      actor.shield += card.shield + bonus;
      events.push({ kind: 'shield', side: actor === state.player ? 'player' : 'rival', amount: card.shield + bonus });
    }
    if (card.heal) {
      const healed = Math.min(actor.maxHp - actor.hp, card.heal + bonus);
      actor.hp += healed;
      events.push({ kind: 'heal', side: actor === state.player ? 'player' : 'rival', amount: healed });
    }
    if (card.draw) drawCards(state, actor, card.draw);
    if (card.energy) actor.energy += card.energy;
    if (card.snatch && target.hand.length > 0) {
      const at = Math.floor(state.rng() * target.hand.length);
      const lost = target.hand.splice(at, 1)[0];
      target.discardPile.push(lost);
      log(state, target.name + ' loses ' + FP.cardById(lost.cardId).name + ' to the undertow.');
    }
    log(state, actor.name + ' plays ' + card.name + ' (' + FP.SUITS[card.suit].name + ' ' + card.cost + '◆).' + boosted);
    state.lastPlayed = { actor: actor.name, card: card, bonus: bonus };
    checkVerdict(state);
    return events;
  }

  function dealDamage(state, target, amount, pierce) {
    let remaining = amount;
    if (!pierce && target.shield > 0) {
      const soaked = Math.min(target.shield, remaining);
      target.shield -= soaked;
      remaining -= soaked;
      if (soaked > 0) log(state, target.name + '\'s shield soaks ' + soaked + '.');
    }
    target.hp = Math.max(0, target.hp - remaining);
    return remaining;
  }

  // Once per turn: trade a card you do not want for one more lantern.
  function discardForEnergy(state, handIndex) {
    if (state.phase !== 'player' || state.discardedThisTurn) return false;
    const instance = state.player.hand[handIndex];
    if (!instance) return false;
    state.player.hand.splice(handIndex, 1);
    state.player.discardPile.push(instance);
    state.player.energy += 1;
    state.discardedThisTurn = true;
    log(state, 'You discard ' + FP.cardById(instance.cardId).name + ' for +1 ◆.');
    return true;
  }

  function endPlayerTurn(state) {
    if (state.phase !== 'player') return;
    state.phase = 'rival';
    startTurn(state, state.rival);
    drawCards(state, state.rival, 2);
  }

  function endRivalTurn(state) {
    if (state.phase !== 'rival' || state.winner) return;
    state.round++;
    state.phase = 'player';
    startTurn(state, state.player);
    drawCards(state, state.player, 2);
    log(state, '— Round ' + state.round + ': your lanterns refill to ' + state.player.energy + ' ◆ —');
  }

  function checkVerdict(state) {
    if (state.rival.hp <= 0) { state.winner = 'player'; state.phase = 'over'; }
    else if (state.player.hp <= 0) { state.winner = 'rival'; state.phase = 'over'; }
    return state.winner;
  }

  FP.DIFFICULTIES = DIFFICULTIES;
  FP.engine = {
    newDuel: newDuel, playCard: playCard, discardForEnergy: discardForEnergy,
    endPlayerTurn: endPlayerTurn, endRivalTurn: endRivalTurn, chainBonus: chainBonus,
    drawCards: drawCards, log: log, checkVerdict: checkVerdict,
  };
})();
