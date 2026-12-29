// Windmill tutorial. Rules only; the game teaches the rest.
const TUT_STEPS = [
  { type: 'message', btn: 'Show me \u2192',
    msg: 'Welcome to Windmill. A turbine slows the wind behind it: that slower air is its wake. A turbine inside another turbine\u2019s wake loses output.' },
  { type: 'tap', at: { x: 4, y: 4 }, msg: 'Tap the glowing square to place a turbine.' },
  { type: 'wind', dir: 'E', btn: 'Next \u2192',
    msg: 'Wind blows E. The pale streak is the turbine\u2019s wake: it runs downwind, 6 squares long.' },
  { type: 'tap', at: { x: 4, y: 8 }, msg: 'Place a second turbine on the glowing square.' },
  { type: 'wind', dir: 'N', btn: 'Next \u2192',
    msg: 'Wind blows N. Your second turbine is in the first one\u2019s wake. The red border shows the hit; the new colour means it has lost output.' },
  { type: 'message', btn: 'Start playing \u2192', end: true,
    // The aim is Play's only: Learn has no goal by design (log D15, D21; C5).
    msg: () => (mode === 'play' ? 'The aim: by the end, no turbine has lost output. ' : '')
               + 'In this game, the wind blows only in the directions on the compass. Now play: try 8 directions, then 16.' },
];

const tut = { active: false, step: 0, turbines: [], used: [], lost: new Set(), gust: null, hits: [] };
const gameCellClick = handleCellClick;
handleCellClick = function (x, y) {
  if (!tut.active) return gameCellClick(x, y);
  const s = TUT_STEPS[tut.step];
  if (s.type !== 'tap' || x !== s.at.x || y !== s.at.y) return;
  tut.turbines.push({ x, y, rot: Math.round(Math.random() * 80 - 40) });
  tut.gust = null; tut.hits = [];
  showTut(tut.step + 1);
};

function tutDraw(view = {}) {
  const saved = turbines;
  turbines = tut.turbines;
  drawBoard(Object.assign({ gust: tut.gust, hits: tut.hits, lost: tut.lost }, view));
  turbines = saved;
}

function startTutorial() {
  if (replay) closeReplay();
  setting = 8; buildCompass(8);
  document.querySelectorAll('.set-btn').forEach(b => b.classList.toggle('active', b.dataset.setting === '8'));
  Object.assign(tut, { active: true, turbines: [], used: [], lost: new Set(), gust: null, hits: [] });
  $('status').hidden = true;
  $('tut-panel').hidden = false;
  $('app').classList.add('tut-on');
  showTut(0);
}

function showTut(n) {
  tut.step = n;
  const s = TUT_STEPS[n];
  if (s.type === 'wind') {
    tut.used.push(s.dir);
    const saved = turbines; turbines = tut.turbines;
    tut.hits = hitsForGust(tut.turbines, s.dir);
    turbines = saved;
    tut.hits.forEach(i => tut.lost.add(i));
    tut.gust = s.dir;
  }
  tutDraw({ freshGust: s.type === 'wind' });
  $('grid').classList.toggle('tut-dim', s.type === 'tap');
  paintCompass(dir => ({ active: dir === tut.gust, used: tut.used.includes(dir) && dir !== tut.gust,
                          added: false, tappable: false }));
  renderLegend([[COLOR.now, 'Wind now'], [COLOR.used, 'Used']]);
  setTurnLine('Tutorial', tut.gust ? `Wind blows ${tut.gust}` : '\u00a0');

  if (s.type === 'tap') {
    const g = svgEl('rect', { class: 'tut-glow', x: s.at.x * CELL + 4, y: (BOARD_N - 1 - s.at.y) * CELL + 4,
                              width: 92, height: 92, rx: 11 });
    $('hit-borders').appendChild(g);
    const cell = $(`cell-${s.at.x}-${s.at.y}`);
    cell.setAttribute('aria-label', `Square ${s.at.x}, ${s.at.y}: tap here`);
    setTimeout(() => cell.focus({ preventScroll: true }), 0);
  }

  $('tut-msg').textContent = typeof s.msg === 'function' ? s.msg() : s.msg;
  const act = $('tut-actions');
  act.innerHTML = '';
  if (s.btn) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'tut-btn'; b.textContent = s.btn;
    b.addEventListener('click', () => (s.end ? endTutorial() : showTut(n + 1)), { once: true });
    act.appendChild(b);
  }
  if (!s.end) {
    const k = document.createElement('button');
    k.type = 'button'; k.className = 'tut-btn tut-skip'; k.textContent = 'Skip tutorial';
    k.addEventListener('click', endTutorial, { once: true });
    act.appendChild(k);
  }
}

function endTutorial() {
  tut.active = false;
  $('grid').classList.remove('tut-dim');
  $('tut-panel').hidden = true;
  $('status').hidden = false;
  $('app').classList.remove('tut-on');
  resetGame();
}

document.addEventListener('DOMContentLoaded', () => {
  $('tutorial-btn').addEventListener('click', startTutorial);
});
