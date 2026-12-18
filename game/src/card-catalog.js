// card-catalog.js — the four suits and the twelve original cards of Fortune Paw Duel.
// Every card is data: cost in lanterns, one suit, and plain effect numbers the engine applies.
(function () {
  'use strict';

  const SUITS = {
    coin: { name: 'Coin', icon: '◉', label: 'Coin suit' },
    wave: { name: 'Wave', icon: '≈', label: 'Wave suit' },
    leaf: { name: 'Leaf', icon: '❧', label: 'Leaf suit' },
    star: { name: 'Star', icon: '★', label: 'Star suit' },
  };

  // dmg / shield / heal / draw / energy / pierce / drain / snatch (rival discards)
  const CARDS = [
    { id: 'golden-paw',   name: 'Golden Paw',    suit: 'coin', cost: 1, art: '🐾', dmg: 5,
      text: 'Deal 5 damage. A lucky slap.' },
    { id: 'coin-shower',  name: 'Coin Shower',   suit: 'coin', cost: 3, art: '🪙', dmg: 8, shield: 3,
      text: 'Deal 8 damage. Gain 3 shield.' },
    { id: 'jackpot-bell', name: 'Jackpot Bell',  suit: 'coin', cost: 2, art: '🔔', draw: 2, energy: 1,
      text: 'Draw 2 cards. Gain 1 lantern.' },
    { id: 'wave-slap',    name: 'Wave Slap',     suit: 'wave', cost: 1, art: '🌊', dmg: 4, draw: 1,
      text: 'Deal 4 damage. Draw 1 card.' },
    { id: 'tide-wall',    name: 'Tide Wall',     suit: 'wave', cost: 2, art: '🐚', shield: 9,
      text: 'Gain 9 shield. The tide holds.' },
    { id: 'undertow',     name: 'Undertow',      suit: 'wave', cost: 3, art: '🌀', dmg: 7, snatch: 1,
      text: 'Deal 7 damage. Rival discards a card.' },
    { id: 'sprout-snack', name: 'Sprout Snack',  suit: 'leaf', cost: 1, art: '🌱', heal: 5,
      text: 'Heal 5. Tastes like spring.' },
    { id: 'thorn-bark',   name: 'Thorn Bark',    suit: 'leaf', cost: 2, art: '🌵', dmg: 5, shield: 5,
      text: 'Deal 5 damage. Gain 5 shield.' },
    { id: 'old-tree',     name: 'Old Tree Nap',  suit: 'leaf', cost: 3, art: '🌳', heal: 9, draw: 1,
      text: 'Heal 9. Draw 1 card.' },
    { id: 'star-needle',  name: 'Star Needle',   suit: 'star', cost: 2, art: '✨', dmg: 6, pierce: true,
      text: 'Deal 6 piercing damage. Ignores shield.' },
    { id: 'moon-mirror',  name: 'Moon Mirror',   suit: 'star', cost: 2, art: '🌙', shield: 6, draw: 1,
      text: 'Gain 6 shield. Draw 1 card.' },
    { id: 'comet-dive',   name: 'Comet Dive',    suit: 'star', cost: 4, art: '☄️', dmg: 12,
      text: 'Deal 12 damage. The big finisher.' },
  ];

  const byId = {};
  CARDS.forEach(function (card) { byId[card.id] = card; });

  // The badge at the foot of a card: its headline numbers, readable at thumbnail size.
  function powerBadge(card) {
    const parts = [];
    if (card.dmg) parts.push('DMG ' + card.dmg + (card.pierce ? ' pierce' : ''));
    if (card.shield) parts.push('SHIELD ' + card.shield);
    if (card.heal) parts.push('HEAL +' + card.heal);
    if (card.draw) parts.push('DRAW +' + card.draw);
    if (card.energy) parts.push('◆ +' + card.energy);
    if (card.snatch) parts.push('DISCARD 1');
    return parts.join(' · ');
  }

  // A fresh 24-card deck: two copies of every design, as unique instances.
  function buildDeck(nextId) {
    const deck = [];
    CARDS.forEach(function (card) {
      deck.push({ uid: nextId(), cardId: card.id });
      deck.push({ uid: nextId(), cardId: card.id });
    });
    return deck;
  }

  window.FortunePaw = window.FortunePaw || {};
  window.FortunePaw.SUITS = SUITS;
  window.FortunePaw.CARDS = CARDS;
  window.FortunePaw.cardById = function (id) { return byId[id]; };
  window.FortunePaw.powerBadge = powerBadge;
  window.FortunePaw.buildDeck = buildDeck;
})();
