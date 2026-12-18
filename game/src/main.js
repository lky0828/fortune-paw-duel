// main.js — wires the table together: difficulty choice, mouse and keyboard play,
// Madame Hoot's animated turn, win/loss screens, restart, and the ?shot= scenes
// used to photograph the real game for screenshots/.
(function () {
  'use strict';
  const FP = window.FortunePaw;
  const $ = function (id) { return document.getElementById(id); };
  const params = new URLSearchParams(window.location.search);

  let difficulty = 'lucky';
  let seed = Number(params.get('seed')) || Math.floor(Math.random() * 1e9);
  let state = null;
  let selected = -1;
  let rivalTimer = null;

  const ui = {
    get selected() { return selected; },
    onPick: function (index) {
      if (!state || state.phase !== 'player') return;
      if (selected === index) playSelected();       // second click plays the card
      else { selected = index; draw(); }
    },
  };

  function draw() { if (state) FP.render.render(state, ui); }

  function startDuel() {
    clearTimeout(rivalTimer);
    state = FP.engine.newDuel({ difficulty: difficulty, seed: seed });
    selected = -1;
    $('title-screen').classList.add('hidden');
    $('end-screen').classList.add('hidden');
    draw();
  }

  function announce(events, actorSide) {
    FP.render.floatEvents(events);
    events.forEach(function (event) {
      if (event.kind === 'hurt' && event.amount > 0) { FP.sound.play('hurt'); FP.render.shakeFighter(event.side); }
      if (event.kind === 'heal') FP.sound.play('heal');
      if (event.kind === 'shield') FP.sound.play('shield');
    });
    if (actorSide === 'player') FP.sound.play('card');
  }

  function playSelected() {
    if (!state || state.phase !== 'player' || selected < 0) return;
    const events = FP.engine.playCard(state, state.player, state.rival, selected);
    if (!events) { FP.sound.play('hurt'); return; }  // not enough lanterns
    selected = -1;
    announce(events, 'player');
    draw();
    if (state.winner) showEnd();
  }

  function discardSelected() {
    if (!state || selected < 0) return;
    if (FP.engine.discardForEnergy(state, selected)) {
      selected = -1;
      FP.sound.play('coin');
      draw();
    }
  }

  function endTurn() {
    if (!state || state.phase !== 'player') return;
    selected = -1;
    FP.engine.endPlayerTurn(state);
    draw();
    rivalTimer = setTimeout(rivalStep, 650);
  }

  // Madame Hoot plays one card at a time so her open-hand plan is easy to follow.
  function rivalStep() {
    if (!state || state.phase !== 'rival') return;
    const index = FP.ai.choosePlay(state);
    if (index < 0 || state.winner) {
      FP.engine.endRivalTurn(state);
      draw();
      if (state.winner) showEnd();
      return;
    }
    const events = FP.engine.playCard(state, state.rival, state.player, index);
    if (events) announce(events, 'rival');
    draw();
    if (state.winner) { showEnd(); return; }
    rivalTimer = setTimeout(rivalStep, 780);
  }

  function showEnd() {
    const won = state.winner === 'player';
    const card = document.querySelector('.end-card');
    card.classList.toggle('lost', !won);
    $('end-emoji').textContent = won ? '🏆🪙🐾' : '🦉🌙';
    $('end-title').textContent = won ? 'VICTORY!' : 'DEFEAT';
    $('end-text').textContent = won
      ? 'Madame Hoot tips her hat. Zhaocai does a happy spin — the coins are yours!'
      : 'Madame Hoot hoots softly and keeps the pot. Read her open hand and try again!';
    $('end-stats').innerHTML =
      '<div><strong>' + state.round + '</strong>rounds</div>' +
      '<div><strong>' + state.stats.damageDealt + '</strong>damage dealt</div>' +
      '<div><strong>' + state.stats.cardsPlayed + '</strong>cards played</div>' +
      '<div><strong>×' + Math.max(1, state.stats.bestChain) + '</strong>best suit chain</div>';
    $('end-screen').classList.remove('hidden');
    FP.sound.play(won ? 'win' : 'lose');
    draw();
  }

  // ---- screenshot scenes: deterministic mid-game states, rendered by the real code ----
  function shotScene(name) {
    seed = 20261218;
    difficulty = 'lucky';
    startDuel();
    if (name === 'title') { $('title-screen').classList.remove('hidden'); return; }
    // A lively mid-duel table: some damage done, shields up, a chain in progress.
    state.round = 4;
    state.player.hp = 21; state.player.shield = 6; state.player.energy = 4; state.player.maxEnergy = 6;
    state.rival.hp = 17; state.rival.shield = 4; state.rival.energy = 2;
    state.lastSuit = 'coin'; state.chain = 2;
    state.stats = { cardsPlayed: 9, damageDealt: 17, damageTaken: 9, bestChain: 2 };
    state.lastPlayed = { actor: 'You', card: FP.cardById('golden-paw'), bonus: 2 };
    state.log = [
      'Madame Hoot plays Tide Wall (Wave 2◆).',
      'You play Jackpot Bell (Coin 2◆).',
      'You play Golden Paw (Coin 1◆). Chain +2!',
      'Madame Hoot\'s shield soaks 4.',
      '— Round 4: your lanterns refill to 6 ◆ —',
    ];
    // Guarantee a photogenic, readable pair of hands.
    const give = function (fighter, ids) {
      fighter.hand = ids.map(function (id, i) { return { uid: 900 + i, cardId: id }; });
    };
    give(state.player, ['coin-shower', 'wave-slap', 'sprout-snack', 'star-needle', 'comet-dive']);
    give(state.rival, ['undertow', 'moon-mirror', 'thorn-bark', 'old-tree']);
    if (name === 'win') {
      state.rival.hp = 0; state.winner = 'player'; state.phase = 'over';
      state.round = 7; state.stats.damageDealt = 34; state.stats.cardsPlayed = 16; state.stats.bestChain = 3;
      draw(); showEnd(); return;
    }
    if (name === 'loss') {
      state.player.hp = 0; state.winner = 'rival'; state.phase = 'over';
      state.round = 8; state.stats.damageDealt = 22; state.stats.cardsPlayed = 15;
      draw(); showEnd(); return;
    }
    draw();
  }

  // ---- input wiring ----
  document.querySelectorAll('[data-difficulty]').forEach(function (button) {
    button.addEventListener('click', function () {
      difficulty = button.getAttribute('data-difficulty');
      document.querySelectorAll('[data-difficulty]').forEach(function (b) {
        b.classList.toggle('chosen', b === button);
      });
      FP.sound.play('coin');
    });
  });
  $('start-btn').addEventListener('click', function () { seed = Math.floor(Math.random() * 1e9); startDuel(); FP.sound.play('coin'); });
  $('again-btn').addEventListener('click', function () { seed = Math.floor(Math.random() * 1e9); startDuel(); });
  $('restart-btn').addEventListener('click', function () { seed = Math.floor(Math.random() * 1e9); startDuel(); });
  $('end-turn-btn').addEventListener('click', endTurn);
  $('discard-btn').addEventListener('click', discardSelected);
  $('help-btn').addEventListener('click', function () { $('help-screen').classList.remove('hidden'); });
  $('help-close-btn').addEventListener('click', function () { $('help-screen').classList.add('hidden'); });
  $('sound-btn').addEventListener('click', function () {
    $('sound-btn').textContent = FP.sound.toggle() ? '♪ Sound on' : '♪ Sound off';
  });

  document.addEventListener('keydown', function (event) {
    const titleOpen = !$('title-screen').classList.contains('hidden');
    const endOpen = !$('end-screen').classList.contains('hidden');
    if (event.key === 'Enter' || event.key === ' ') {
      if (titleOpen) { event.preventDefault(); $('start-btn').click(); return; }
      if (endOpen) { event.preventDefault(); $('again-btn').click(); return; }
      if (event.key === 'Enter') { event.preventDefault(); playSelected(); }
      return;
    }
    if (!state || titleOpen || endOpen) return;
    const key = event.key.toLowerCase();
    if (/^[1-8]$/.test(key)) {
      const index = Number(key) - 1;
      if (index < state.player.hand.length) { selected = index; draw(); }
    } else if (key === 'e') endTurn();
    else if (key === 'd') discardSelected();
    else if (key === 'r') { seed = Math.floor(Math.random() * 1e9); startDuel(); }
    else if (key === 'h') $('help-screen').classList.toggle('hidden');
    else if (key === 'm') $('sound-btn').click();
    else if (key === 'arrowright' || key === 'arrowleft') {
      const count = state.player.hand.length;
      if (count) {
        selected = selected < 0 ? 0 : (selected + (key === 'arrowright' ? 1 : count - 1)) % count;
        draw();
      }
    }
  });

  // Boot: a live duel behind the title screen, or a named screenshot scene.
  const shot = params.get('shot');
  if (shot) shotScene(shot);
  else { startDuel(); $('title-screen').classList.remove('hidden'); }
})();
