// table-render.js — draws the felt table from engine state: both open hands,
// health bars, lanterns, the suit-chain meter, the battle log and floating numbers.
(function () {
  'use strict';
  const FP = window.FortunePaw;
  const $ = function (id) { return document.getElementById(id); };

  function cardElement(instance, options) {
    const card = FP.cardById(instance.cardId);
    const suit = FP.SUITS[card.suit];
    const el = document.createElement(options.clickable ? 'button' : 'div');
    el.className = 'card suit-' + card.suit;
    el.setAttribute('aria-label', card.name + ', ' + suit.name + ' suit, cost ' + card.cost + '. ' + card.text);
    el.innerHTML =
      '<span class="cost" title="Cost in lanterns">' + card.cost + '</span>' +
      '<span class="suit-icon" title="' + suit.label + '">' + suit.icon + '</span>' +
      '<div class="art" aria-hidden="true">' + card.art + '</div>' +
      '<div class="card-name">' + card.name + '</div>' +
      '<div class="card-text">' + card.text + '</div>' +
      '<div class="power">' + FP.powerBadge(card) + '</div>' +
      (options.keyHint ? '<span class="key-hint">' + options.keyHint + '</span>' : '');
    return el;
  }

  function renderHand(container, fighter, options) {
    container.innerHTML = '';
    fighter.hand.forEach(function (instance, index) {
      const card = FP.cardById(instance.cardId);
      const el = cardElement(instance, { clickable: options.clickable, keyHint: options.clickable ? String(index + 1) : null });
      if (options.clickable) {
        el.type = 'button';
        const affordable = card.cost <= fighter.energy && options.active;
        el.classList.toggle('playable', affordable);
        el.classList.toggle('unaffordable', !affordable);
        el.classList.toggle('selected', options.selected === index);
        el.classList.toggle('chain-ready', affordable && options.lastSuit === card.suit);
        el.addEventListener('click', function () { options.onPick(index); });
      }
      container.appendChild(el);
    });
    if (fighter.hand.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'last-played';
      empty.textContent = 'No cards in hand';
      container.appendChild(empty);
    }
  }

  function renderFighter(prefix, fighter) {
    $(prefix + '-hp').textContent = fighter.hp + ' / ' + fighter.maxHp;
    $(prefix + '-hp-fill').style.width = Math.max(0, (fighter.hp / fighter.maxHp) * 100) + '%';
    $(prefix + '-shield').textContent = '🛡 ' + fighter.shield;
    $(prefix + '-deck').textContent = 'Deck ' + fighter.deck.length;
  }

  function render(state, ui) {
    renderFighter('opp', state.rival);
    renderFighter('player', state.player);
    $('difficulty-label').textContent = '· ' + state.difficultyInfo.label;
    $('opp-energy').textContent = '◆'.repeat(Math.max(0, state.rival.energy)) || '—';

    const banner = $('turn-banner');
    if (state.phase === 'over') banner.textContent = state.winner === 'player' ? '🏆 You win the duel!' : '🦉 Madame Hoot wins';
    else if (state.phase === 'rival') banner.textContent = 'Madame Hoot is playing… · Round ' + state.round;
    else banner.textContent = 'Your turn · Round ' + state.round;
    banner.classList.toggle('rival-turn', state.phase === 'rival');

    renderHand($('opp-hand'), state.rival, { clickable: false });
    renderHand($('player-hand'), state.player, {
      clickable: true, active: state.phase === 'player',
      selected: ui.selected, lastSuit: state.lastSuit, onPick: ui.onPick,
    });

    let orbs = '';
    for (let i = 0; i < state.player.maxEnergy; i++) {
      orbs += '<span class="' + (i < state.player.energy ? '' : 'spent') + '">◆</span>';
    }
    $('energy-orbs').innerHTML = orbs + ' <span style="font-size:14px">' + state.player.energy + ' lanterns</span>';

    if (state.lastPlayed) {
      const lp = state.lastPlayed;
      $('last-played').innerHTML = lp.actor + ' played <strong>' + lp.card.name + '</strong> ' +
        FP.SUITS[lp.card.suit].icon + ' ' + FP.powerBadge(lp.card) + (lp.bonus ? ' · <span style="color:#7dff9a">CHAIN +2</span>' : '');
    }
    const pips = [1, 2, 3].map(function (n) { return state.chain >= n ? '●' : '○'; }).join(' ');
    $('chain-pips').textContent = pips;
    $('chain-text').textContent = state.lastSuit
      ? 'play ' + FP.SUITS[state.lastSuit].name + ' ' + FP.SUITS[state.lastSuit].icon + ' again for +2 power'
      : 'same suit next = +2 power';

    const logEl = $('battle-log');
    logEl.innerHTML = '';
    state.log.slice(-5).forEach(function (line) {
      const li = document.createElement('li');
      li.textContent = line;
      logEl.appendChild(li);
    });

    $('end-turn-btn').disabled = state.phase !== 'player';
    $('discard-btn').disabled = state.phase !== 'player' || state.discardedThisTurn || ui.selected < 0;
    $('status').textContent = banner.textContent + '. You ' + state.player.hp + ' health, Madame Hoot ' + state.rival.hp + ' health.';
  }

  // Floating damage / heal / shield numbers over the middle of the table.
  function floatEvents(events) {
    const box = $('floaters');
    events.forEach(function (event, i) {
      if (!event.amount) return;
      const el = document.createElement('div');
      el.className = 'floater ' + event.kind;
      el.textContent = (event.kind === 'hurt' ? '-' : '+') + event.amount +
        (event.kind === 'hurt' ? ' ♥' : event.kind === 'heal' ? ' ♥' : ' 🛡');
      el.style.left = (event.side === 'rival' ? 58 : 30) + i * 7 + '%';
      el.style.top = (event.side === 'rival' ? '-46px' : '34px');
      box.appendChild(el);
      setTimeout(function () { el.remove(); }, 1200);
    });
  }

  function shakeFighter(side) {
    const el = document.querySelector(side === 'rival' ? '.fighter-card.rival' : '.fighter-card.player');
    if (!el) return;
    el.classList.remove('shake');
    void el.offsetWidth;
    el.classList.add('shake');
  }

  FP.render = { render: render, floatEvents: floatEvents, shakeFighter: shakeFighter };
})();
