// opponent-ai.js — Madame Hoot's readable brain. She scores every affordable card
// against the visible table (lethal first, then survival, then value and suit chains),
// so a player who reads her open hand can predict and counter her turn.
(function () {
  'use strict';
  const FP = window.FortunePaw;

  function scoreCard(state, card) {
    const rival = state.rival;
    const player = state.player;
    const smarts = state.difficultyInfo.rivalSmarts;
    const bonus = FP.engine.chainBonus(state, card);
    let score = 0;

    if (card.dmg) {
      const amount = Math.max(1, card.dmg + bonus + state.difficultyInfo.rivalDamage);
      const through = card.pierce ? amount : Math.max(0, amount - player.shield);
      score += through * 3;
      if (through >= player.hp) score += 1000;                 // take the win
      if (card.pierce && player.shield >= 5) score += 8;       // punish a big shield
    }
    if (card.shield) {
      const incoming = player.hand.reduce(function (sum, inst) {
        const c = FP.cardById(inst.cardId);
        return sum + (c.dmg && !c.pierce ? c.dmg : 0);
      }, 0);
      score += Math.min(card.shield + bonus, Math.max(3, incoming)) * (smarts >= 1 ? 1.6 : 0.7);
      if (rival.hp <= 12) score += 7;
    }
    if (card.heal) {
      const missing = rival.maxHp - rival.hp;
      score += Math.min(card.heal + bonus, missing) * (rival.hp <= 14 ? 2.6 : 0.9);
      if (missing === 0) score -= 12;                           // never heal at full health
    }
    if (card.draw) score += card.draw * 3.5;
    if (card.energy) score += 4;
    if (card.snatch && player.hand.length >= 4) score += 6;
    if (bonus > 0) score += 5;                                  // she loves a chain too
    score -= card.cost * 0.8;                                   // prefer efficient plays
    if (smarts === 0) score += state.rng() * 9;                 // Puppy plays a little loose
    return score;
  }

  // Index of the card she plays next, or -1 when she is done spending lanterns.
  function choosePlay(state) {
    let best = -1;
    let bestScore = 1.5; // below this, saving the card beats playing it
    state.rival.hand.forEach(function (instance, index) {
      const card = FP.cardById(instance.cardId);
      if (card.cost > state.rival.energy) return;
      const score = scoreCard(state, card);
      if (score > bestScore) { bestScore = score; best = index; }
    });
    return best;
  }

  FP.ai = { choosePlay: choosePlay, scoreCard: scoreCard };
})();
