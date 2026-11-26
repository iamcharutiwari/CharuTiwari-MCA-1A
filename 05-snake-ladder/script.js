/**
 * Snake & Ladder – Interactive Board Game
 * Version 2.0 — Real Board Look
 *
 * Game logic: unchanged (FR-01 … FR-12)
 * Visual upgrade:
 *   - Colorful row-based cell backgrounds (like a physical board)
 *   - Real snakes: thick S-curve SVG body + head (eyes + tongue)
 *   - Real ladders: two wooden rails + rungs
 */

(function () {
  'use strict';

  // ═══════════════════════════════════════════════════════════
  // 1. GAME DATA
  // ═══════════════════════════════════════════════════════════
  const SNAKES = {
    99: 7,
    91: 28,
    87: 23,
    74: 53,
    62: 19,
    64: 60,
    49: 11,
    46: 25,
    17: 2,
  };

  const LADDERS = {
    4:  25,
    13: 46,
    33: 49,
    42: 63,
    50: 69,
    57: 76,
    27: 44,
    63: 81,
    80: 98,
  };

  const DICE_EMOJI     = ['', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
  const CONFETTI_COLORS = ['#7C3AED','#2563EB','#F59E0B','#EF4444','#22C55E','#EC4899'];

  // ── Board cell colours — 10 rows × 2 alternating shades ──
  // Index 0 = bottom row (cells 1-10), index 9 = top row (91-100)
  const ROW_COLORS = [
    ['#FFF59D', '#FFF176'],  // row  1-10  : sunny yellow
    ['#B3E5FC', '#81D4FA'],  // row 11-20  : sky blue
    ['#C8E6C9', '#A5D6A7'],  // row 21-30  : mint green
    ['#FFCC80', '#FFB74D'],  // row 31-40  : warm orange
    ['#E1BEE7', '#CE93D8'],  // row 41-50  : soft purple
    ['#B2DFDB', '#80CBC4'],  // row 51-60  : seafoam teal
    ['#F8BBD0', '#F48FB1'],  // row 61-70  : candy pink
    ['#C5CAE9', '#9FA8DA'],  // row 71-80  : periwinkle
    ['#DCEDC8', '#C5E1A5'],  // row 81-90  : lime green
    ['#FFF9C4', '#FFEE58'],  // row 91-100 : golden yellow
  ];

  // ── Snake body colours (one per snake, in definition order) ──
  const SNAKE_COLORS = [
    '#E53935',  // deep red        — 99→7
    '#2E7D32',  // dark forest grn — 91→28
    '#6A1B9A',  // deep purple     — 87→23
    '#E65100',  // burnt orange    — 74→53
    '#00838F',  // dark cyan       — 62→19
    '#AD1457',  // dark pink       — 64→60
    '#283593',  // navy blue       — 49→11
    '#4E342E',  // dark brown      — 46→25
    '#558B2F',  // olive green     — 17→2
  ];

  const SVG_NS = 'http://www.w3.org/2000/svg';

  // ═══════════════════════════════════════════════════════════
  // 2. STATE
  // ═══════════════════════════════════════════════════════════
  let state = {
    positions: [0, 0],
    current:   0,
    rolling:   false,
    gameOver:  false,
    mode:      'pvp',
    soundOn:   true,
    theme:     'dark',
  };

  // ═══════════════════════════════════════════════════════════
  // 3. DOM REFERENCES
  // ═══════════════════════════════════════════════════════════
  const $ = id => document.getElementById(id);

  const gameBoard    = $('gameBoard');
  const boardSvg     = $('boardSvg');
  const rollBtn      = $('rollBtn');
  const diceFace     = $('diceFace');
  const diceResult   = $('diceResult');
  const statusPill   = $('statusPill');
  const activityLog  = $('activityLog');

  const p1PosEl      = $('p1Pos');
  const p2PosEl      = $('p2Pos');
  const p1FillEl     = $('p1Fill');
  const p2FillEl     = $('p2Fill');
  const p1Card       = $('p1Card');
  const p2Card       = $('p2Card');
  const p1Badge      = $('p1TurnBadge');
  const p2Badge      = $('p2TurnBadge');

  const newGameBtn   = $('newGameBtn');
  const soundBtn     = $('soundBtn');
  const themeBtn     = $('themeBtn');
  const howToBtn     = $('howToBtn');
  const howToModal   = $('howToModal');
  const closeHowTo   = $('closeHowTo');
  const winnerModal  = $('winnerModal');
  const winnerTitle  = $('winnerTitle');
  const winnerSub    = $('winnerSub');
  const playAgainBtn = $('playAgainBtn');
  const confettiWrap = $('confettiWrap');
  const modePvP      = $('modePvP');
  const modePvC      = $('modePvC');
  const p2Token      = $('p2Token');
  const p2Name       = $('p2Name');
  const ladderList   = $('ladderList');
  const snakeList    = $('snakeList');

  // ═══════════════════════════════════════════════════════════
  // 4. SOUND ENGINE
  // ═══════════════════════════════════════════════════════════
  let audioCtx = null;
  function getAudio() {
    if (!audioCtx) try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (_) {}
    return audioCtx;
  }
  function beep(freq, type, dur, vol = 0.15) {
    if (!state.soundOn) return;
    const ctx = getAudio(); if (!ctx) return;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.connect(g); g.connect(ctx.destination);
    o.type = type; o.frequency.setValueAtTime(freq, ctx.currentTime);
    g.gain.setValueAtTime(vol, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    o.start(); o.stop(ctx.currentTime + dur);
  }
  function playDiceSound()  { [200,320,180,280].forEach((f,i) => setTimeout(() => beep(f,'square',.07,.12), i*80)); }
  function playMoveSound()  { beep(520,'sine',.12,.1); }
  function playSnakeSound() { [400,300,200,150].forEach((f,i) => setTimeout(() => beep(f,'sawtooth',.12,.15), i*70)); }
  function playLadderSound(){ [300,400,500,650].forEach((f,i) => setTimeout(() => beep(f,'sine',.1,.12), i*60)); }
  function playWinSound()   { [523,659,784,1047].forEach((f,i) => setTimeout(() => beep(f,'sine',.3,.2), i*120)); }

  // ═══════════════════════════════════════════════════════════
  // 5. SVG HELPERS
  // ═══════════════════════════════════════════════════════════
  function svgEl(tag, attrs) {
    const el = document.createElementNS(SVG_NS, tag);
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
    return el;
  }
  function makeLine(x1, y1, x2, y2, stroke, strokeWidth, extra = {}) {
    return svgEl('line', { x1, y1, x2, y2, stroke, 'stroke-width': strokeWidth, 'stroke-linecap': 'round', ...extra });
  }
  function makeCircle(cx, cy, r, fill, extra = {}) {
    return svgEl('circle', { cx, cy, r, fill, ...extra });
  }
  function makePath(d, stroke, strokeWidth, fill = 'none', extra = {}) {
    return svgEl('path', { d, stroke, 'stroke-width': strokeWidth, fill, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', ...extra });
  }

  /** Darken a hex colour by a factor (0–1) */
  function darken(hex, factor = 0.65) {
    const r = parseInt(hex.slice(1,3),16);
    const g = parseInt(hex.slice(3,5),16);
    const b = parseInt(hex.slice(5,7),16);
    return `rgb(${Math.round(r*factor)},${Math.round(g*factor)},${Math.round(b*factor)})`;
  }

  /** Lighten a hex colour */
  function lighten(hex, factor = 1.4) {
    const r = parseInt(hex.slice(1,3),16);
    const g = parseInt(hex.slice(3,5),16);
    const b = parseInt(hex.slice(5,7),16);
    return `rgb(${Math.min(255,Math.round(r*factor))},${Math.min(255,Math.round(g*factor))},${Math.min(255,Math.round(b*factor))})`;
  }

  // ═══════════════════════════════════════════════════════════
  // 6. BOARD GENERATION — colourful rows, real cell numbering
  // ═══════════════════════════════════════════════════════════

  /** Cell number at grid row (0=top) and col (0=left). */
  function cellNumber(row, col) {
    const rfb = 9 - row; // row from bottom: 0 = bottom
    return rfb % 2 === 0
      ? rfb * 10 + col + 1          // left → right
      : rfb * 10 + (9 - col) + 1;   // right → left (zigzag)
  }

  function buildBoard() {
    gameBoard.innerHTML = '';
    boardSvg.querySelectorAll('.sl-line').forEach(el => el.remove());

    for (let row = 0; row < 10; row++) {
      for (let col = 0; col < 10; col++) {
        const num  = cellNumber(row, col);
        const rfb  = 9 - row; // 0 = row containing cells 1-10
        const cell = document.createElement('div');
        cell.className = 'cell';
        cell.id        = 'cell-' + num;

        // ── Row-based colour ──────────────────────────────────
        const colorPair = ROW_COLORS[rfb];
        cell.style.background = colorPair[col % 2];

        // ── Cell number label ─────────────────────────────────
        const numEl = document.createElement('span');
        numEl.className   = 'cell-num';
        numEl.textContent = num;
        cell.appendChild(numEl);

        // ── Special: START (1) & FINISH (100) ────────────────
        if (num === 1) {
          cell.classList.add('cell-start');
          cell.style.background = '#BBFFD4';
          const sp = document.createElement('span');
          sp.className   = 'cell-special';
          sp.textContent = '🏁 START';
          cell.appendChild(sp);
        }
        if (num === 100) {
          cell.classList.add('cell-finish');
          cell.style.background = '#FFE57F';
          const sp = document.createElement('span');
          sp.className   = 'cell-special';
          sp.textContent = '🏆 WIN';
          cell.appendChild(sp);
        }

        // ── Snake head marker ─────────────────────────────────
        if (SNAKES[num] !== undefined && num !== 1 && num !== 100) {
          const icon = document.createElement('span');
          icon.className   = 'cell-special';
          icon.textContent = '🐍';
          cell.appendChild(icon);
        }

        // ── Ladder bottom marker ──────────────────────────────
        if (LADDERS[num] !== undefined && num !== 1 && num !== 100) {
          const icon = document.createElement('span');
          icon.className   = 'cell-special';
          icon.textContent = '🪜';
          cell.appendChild(icon);
        }

        gameBoard.appendChild(cell);
      }
    }

    requestAnimationFrame(drawSVGLines);
  }

  // ═══════════════════════════════════════════════════════════
  // 7. SVG — Cell centre helper
  // ═══════════════════════════════════════════════════════════
  function cellCenter(num) {
    const cell      = document.getElementById('cell-' + num);
    if (!cell) return { x: 0, y: 0 };
    const boardRect = gameBoard.getBoundingClientRect();
    const cellRect  = cell.getBoundingClientRect();
    return {
      x: cellRect.left - boardRect.left + cellRect.width  / 2,
      y: cellRect.top  - boardRect.top  + cellRect.height / 2,
    };
  }

  // ═══════════════════════════════════════════════════════════
  // 8. DRAW A REAL SNAKE (thick S-curve + head + eyes + tongue)
  // ═══════════════════════════════════════════════════════════
  function drawSnake(headCell, tailCell, color) {
    const head = cellCenter(headCell);
    const tail = cellCenter(tailCell);

    const dx   = tail.x - head.x;
    const dy   = tail.y - head.y;
    const dist = Math.sqrt(dx * dx + dy * dy) || 1;

    // Unit vector head→tail and perpendicular
    const ux  = dx / dist;
    const uy  = dy / dist;
    const px  = -uy;
    const py  =  ux;

    // S-curve amplitude – scales with distance, capped
    const amp = Math.min(dist * 0.38, 68);

    // Cubic bezier control points (path goes head → tail)
    const cp1 = { x: head.x + ux * dist * 0.33 + px * amp,  y: head.y + uy * dist * 0.33 + py * amp  };
    const cp2 = { x: head.x + ux * dist * 0.67 - px * amp,  y: head.y + uy * dist * 0.67 - py * amp  };

    const pathD = `M ${head.x} ${head.y} C ${cp1.x} ${cp1.y} ${cp2.x} ${cp2.y} ${tail.x} ${tail.y}`;
    const dark  = darken(color, 0.6);
    const light = lighten(color, 1.5);

    const g = svgEl('g', {});
    g.classList.add('sl-line');

    // Drop shadow
    const shadow = makePath(pathD, 'rgba(0,0,0,0.35)', 15, 'none', { transform: 'translate(2,3)', 'stroke-linecap': 'round' });
    g.appendChild(shadow);

    // Body outline (darker border ring)
    g.appendChild(makePath(pathD, dark, 14, 'none'));

    // Body main colour
    g.appendChild(makePath(pathD, color, 11, 'none'));

    // Scale pattern — lighter dashed overlay
    const scales = makePath(pathD, light, 4, 'none');
    scales.setAttribute('stroke-dasharray', '4 10');
    g.appendChild(scales);

    // ── Tail tip ─────────────────────────────────────────────
    g.appendChild(makeCircle(tail.x, tail.y, 4, dark));
    g.appendChild(makeCircle(tail.x, tail.y, 2.5, color));

    // ── HEAD ─────────────────────────────────────────────────
    // Head shadow
    g.appendChild(makeCircle(head.x + 1.5, head.y + 2, 12, 'rgba(0,0,0,0.3)'));
    // Head border ring
    g.appendChild(makeCircle(head.x, head.y, 12, dark));
    // Head fill
    g.appendChild(makeCircle(head.x, head.y, 10, color));
    // Head highlight
    g.appendChild(makeCircle(head.x - 3, head.y - 3, 3.5, light, { opacity: '0.5' }));

    // ── Face direction (tangent at head: away from cp1) ──────
    const fdx   = head.x - cp1.x;
    const fdy   = head.y - cp1.y;
    const fdLen = Math.sqrt(fdx * fdx + fdy * fdy) || 1;
    const fnx   = fdx / fdLen;  // face forward x
    const fny   = fdy / fdLen;  // face forward y
    const frx   = -fny;         // face right x (perpendicular)
    const fry   =  fnx;         // face right y

    // ── Eyes ─────────────────────────────────────────────────
    const eOff = 3.8, eFwd = 3.5;
    [[frx, fry], [-frx, -fry]].forEach(([ex, ey]) => {
      const ex_ = head.x + ex * eOff + fnx * eFwd;
      const ey_ = head.y + ey * eOff + fny * eFwd;
      g.appendChild(makeCircle(ex_, ey_, 2.8, '#fff'));
      g.appendChild(makeCircle(ex_, ey_, 1.4, '#1a1a1a'));
      // Eye shine
      g.appendChild(makeCircle(ex_ + .6, ey_ - .6, .6, 'rgba(255,255,255,.8)'));
    });

    // ── Tongue (forked) ───────────────────────────────────────
    const tStart = { x: head.x + fnx * 11, y: head.y + fny * 11 };
    const tMid   = { x: head.x + fnx * 18, y: head.y + fny * 18 };
    const tFork1 = { x: tMid.x + frx * 5 + fnx * 4, y: tMid.y + fry * 5 + fny * 4 };
    const tFork2 = { x: tMid.x - frx * 5 + fnx * 4, y: tMid.y - fry * 5 + fny * 4 };

    const tongueD = `M ${tStart.x} ${tStart.y} L ${tMid.x} ${tMid.y} ` +
                    `M ${tMid.x} ${tMid.y} L ${tFork1.x} ${tFork1.y} ` +
                    `M ${tMid.x} ${tMid.y} L ${tFork2.x} ${tFork2.y}`;

    g.appendChild(makePath(tongueD, '#FF1744', 1.8, 'none', { 'stroke-linecap': 'round' }));

    boardSvg.appendChild(g);
  }

  // ═══════════════════════════════════════════════════════════
  // 9. DRAW A REAL LADDER (wooden rails + rungs)
  // ═══════════════════════════════════════════════════════════
  function drawLadder(bottomCell, topCell) {
    const bottom = cellCenter(bottomCell);
    const top    = cellCenter(topCell);

    const dx   = top.x - bottom.x;
    const dy   = top.y - bottom.y;
    const dist = Math.sqrt(dx * dx + dy * dy) || 1;

    // Unit and perpendicular vectors
    const ux = dx / dist;
    const uy = dy / dist;
    const px = -uy;
    const py =  ux;

    const halfGap  = 7;      // half-width between the two rails
    const railClr  = '#5D3A1A';
    const railHi   = '#A0522D';
    const rungClr  = '#8B6005';

    const g = svgEl('g', {});
    g.classList.add('sl-line');

    // ── Rail start / end points ───────────────────────────────
    const L = {              // left rail
      s: { x: bottom.x + px * halfGap, y: bottom.y + py * halfGap },
      e: { x: top.x    + px * halfGap, y: top.y    + py * halfGap },
    };
    const R = {              // right rail
      s: { x: bottom.x - px * halfGap, y: bottom.y - py * halfGap },
      e: { x: top.x    - px * halfGap, y: top.y    - py * halfGap },
    };

    // Drop shadows for rails
    [L, R].forEach(r => {
      g.appendChild(makeLine(r.s.x+2, r.s.y+3, r.e.x+2, r.e.y+3, 'rgba(0,0,0,0.3)', 6));
    });

    // Rails — dark outer edge
    [L, R].forEach(r => {
      g.appendChild(makeLine(r.s.x, r.s.y, r.e.x, r.e.y, railClr, 5));
    });

    // Rails — lighter highlight on top (3D wood effect)
    [L, R].forEach(r => {
      g.appendChild(makeLine(r.s.x, r.s.y, r.e.x, r.e.y, railHi, 2.5, { 'stroke-dasharray': 'none' }));
    });

    // ── Rungs ─────────────────────────────────────────────────
    const numRungs = Math.max(3, Math.round(dist / 24));
    for (let i = 1; i <= numRungs; i++) {
      const t  = i / (numRungs + 1);
      const lx = L.s.x + t * (L.e.x - L.s.x);
      const ly = L.s.y + t * (L.e.y - L.s.y);
      const rx = R.s.x + t * (R.e.x - R.s.x);
      const ry = R.s.y + t * (R.e.y - R.s.y);

      // Rung shadow
      g.appendChild(makeLine(lx+1, ly+2, rx+1, ry+2, 'rgba(0,0,0,0.25)', 4));
      // Rung fill
      g.appendChild(makeLine(lx, ly, rx, ry, rungClr, 3.5));
      // Rung highlight
      g.appendChild(makeLine(lx, ly, rx, ry, 'rgba(255,255,255,.25)', 1.2));
    }

    boardSvg.appendChild(g);
  }

  // ═══════════════════════════════════════════════════════════
  // 10. DRAW ALL SNAKES & LADDERS
  // ═══════════════════════════════════════════════════════════
  function drawSVGLines() {
    const W = gameBoard.offsetWidth  || 500;
    const H = gameBoard.offsetHeight || 500;
    boardSvg.setAttribute('viewBox', `0 0 ${W} ${H}`);

    boardSvg.querySelectorAll('.sl-line').forEach(el => el.remove());

    // Draw ladders first (they go behind snakes)
    Object.entries(LADDERS).forEach(([from, to]) => {
      drawLadder(+from, +to);
    });

    // Draw snakes on top
    Object.entries(SNAKES).forEach(([from, to], idx) => {
      drawSnake(+from, +to, SNAKE_COLORS[idx % SNAKE_COLORS.length]);
    });
  }

  // ═══════════════════════════════════════════════════════════
  // 11. LEGEND PANELS
  // ═══════════════════════════════════════════════════════════
  function buildLegend() {
    ladderList.innerHTML = '';
    Object.entries(LADDERS).forEach(([from, to]) => {
      const li = document.createElement('li');
      li.innerHTML = `<span class="pos-from-ladder">${from}</span>
                      <span class="pos-arrow">→</span>
                      <span class="pos-to">${to}</span>`;
      ladderList.appendChild(li);
    });

    snakeList.innerHTML = '';
    Object.entries(SNAKES).forEach(([from, to]) => {
      const li = document.createElement('li');
      li.innerHTML = `<span class="pos-from-snake">${from}</span>
                      <span class="pos-arrow">→</span>
                      <span class="pos-to">${to}</span>`;
      snakeList.appendChild(li);
    });
  }

  // ═══════════════════════════════════════════════════════════
  // 12. TOKEN RENDERING
  // ═══════════════════════════════════════════════════════════
  const TOKENS = ['🔴', '🔵'];

  function updateTokensOnBoard() {
    document.querySelectorAll('.on-board-token').forEach(el => el.remove());

    state.positions.forEach((pos, pi) => {
      if (pos === 0) return;
      const cell = document.getElementById('cell-' + pos);
      if (!cell) return;
      const existing = cell.querySelector('.on-board-token');
      if (existing) {
        existing.textContent += TOKENS[pi];
      } else {
        const tok = document.createElement('div');
        tok.className   = 'on-board-token';
        tok.textContent = TOKENS[pi];
        cell.appendChild(tok);
      }
    });

    document.querySelectorAll('.cell.highlighted').forEach(c => c.classList.remove('highlighted'));
    state.positions.forEach(pos => {
      if (pos > 0) {
        const cell = document.getElementById('cell-' + pos);
        if (cell) cell.classList.add('highlighted');
      }
    });
  }

  // ═══════════════════════════════════════════════════════════
  // 13. UI UPDATES
  // ═══════════════════════════════════════════════════════════
  function updatePlayerPanels() {
    p1PosEl.textContent  = state.positions[0];
    p2PosEl.textContent  = state.positions[1];
    p1FillEl.style.width = state.positions[0] + '%';
    p2FillEl.style.width = state.positions[1] + '%';

    if (state.current === 0) {
      p1Card.classList.add('active-player');
      p2Card.classList.remove('active-player');
      p1Badge.classList.remove('hidden');
      p2Badge.classList.add('hidden');
      statusPill.textContent = '🎲 Player 1\'s Turn';
    } else {
      p2Card.classList.add('active-player');
      p1Card.classList.remove('active-player');
      p2Badge.classList.remove('hidden');
      p1Badge.classList.add('hidden');
      statusPill.textContent = state.mode === 'pvc' ? '🤖 Computer\'s Turn' : '🎲 Player 2\'s Turn';
    }
  }

  function addLog(text, type = 'info') {
    const li = document.createElement('li');
    li.className   = `log-entry log-${type}`;
    li.textContent = text;
    activityLog.prepend(li);
    while (activityLog.children.length > 50) activityLog.removeChild(activityLog.lastChild);
  }

  // ═══════════════════════════════════════════════════════════
  // 14. DICE (FR-02)
  // ═══════════════════════════════════════════════════════════
  function rollDice() { return Math.floor(Math.random() * 6) + 1; }

  function animateDice(finalValue, callback) {
    state.rolling   = true;
    rollBtn.disabled = true;
    diceFace.classList.add('rolling');
    playDiceSound();

    let count = 0;
    const spins = 10;
    const timer = setInterval(() => {
      diceFace.textContent = DICE_EMOJI[rollDice()];
      if (++count >= spins) {
        clearInterval(timer);
        diceFace.classList.remove('rolling');
        diceFace.textContent  = DICE_EMOJI[finalValue];
        diceResult.textContent = finalValue;
        callback();
      }
    }, 60);
  }

  // ═══════════════════════════════════════════════════════════
  // 15. MOVE LOGIC (FR-03, FR-04, FR-05)
  // ═══════════════════════════════════════════════════════════
  function movePlayer(playerIndex, diceValue) {
    const names  = ['Player 1', state.mode === 'pvc' ? 'Computer' : 'Player 2'];
    const name   = names[playerIndex];
    let   pos    = state.positions[playerIndex];
    const newPos = pos + diceValue;

    if (newPos > 100) {
      addLog(`${name} rolled ${diceValue} but needs exactly ${100 - pos} to win. Stays at ${pos}.`, 'info');
      finishMove(playerIndex);
      return;
    }

    pos = newPos;
    addLog(`${name} rolled ${diceValue} → moved to ${pos}`, 'move');
    playMoveSound();

    // Snake?
    if (SNAKES[pos] !== undefined) {
      const tail = SNAKES[pos];
      state.positions[playerIndex] = pos;
      updateTokensOnBoard(); updatePlayerPanels();
      setTimeout(() => {
        addLog(`🐍 Oops! ${name} hit a snake at ${pos}! Slides down to ${tail}.`, 'snake');
        playSnakeSound();
        state.positions[playerIndex] = tail;
        updateTokensOnBoard(); updatePlayerPanels();
        finishMove(playerIndex);
      }, 400);
      return;
    }

    // Ladder?
    if (LADDERS[pos] !== undefined) {
      const top = LADDERS[pos];
      state.positions[playerIndex] = pos;
      updateTokensOnBoard(); updatePlayerPanels();
      setTimeout(() => {
        addLog(`🪜 Great! ${name} climbed a ladder at ${pos}! Jumps to ${top}.`, 'ladder');
        playLadderSound();
        state.positions[playerIndex] = top;
        updateTokensOnBoard(); updatePlayerPanels();
        if (top === 100) { setTimeout(() => triggerWin(playerIndex), 300); }
        else             { finishMove(playerIndex); }
      }, 400);
      return;
    }

    state.positions[playerIndex] = pos;
    updateTokensOnBoard(); updatePlayerPanels();

    if (pos === 100) { setTimeout(() => triggerWin(playerIndex), 300); return; }
    finishMove(playerIndex);
  }

  function finishMove(playerIndex) {
    setTimeout(() => {
      state.rolling = false;
      if (!state.gameOver) {
        state.current = state.current === 0 ? 1 : 0;
        updatePlayerPanels();
        rollBtn.disabled = false;
        if (state.mode === 'pvc' && state.current === 1) computerTurn();
      }
    }, 350);
  }

  // ═══════════════════════════════════════════════════════════
  // 16. COMPUTER (FR-12)
  // ═══════════════════════════════════════════════════════════
  function computerTurn() {
    if (state.gameOver) return;
    rollBtn.disabled = true;
    addLog('🤖 Computer is thinking…', 'info');
    setTimeout(() => {
      const dv = rollDice();
      animateDice(dv, () => setTimeout(() => movePlayer(1, dv), 350));
    }, 900);
  }

  // ═══════════════════════════════════════════════════════════
  // 17. WIN (FR-07)
  // ═══════════════════════════════════════════════════════════
  function triggerWin(playerIndex) {
    state.gameOver   = true;
    rollBtn.disabled = true;
    const names      = ['Player 1', state.mode === 'pvc' ? 'Computer' : 'Player 2'];
    const name       = names[playerIndex];

    addLog(`🏆 ${name} reached 100 and WON!`, 'win');
    playWinSound();

    winnerTitle.textContent = `${name} Wins! 🏆`;
    winnerSub.textContent   = 'Congratulations! You reached square 100!';
    spawnConfetti();
    winnerModal.classList.add('show');
  }

  function spawnConfetti() {
    confettiWrap.innerHTML = '';
    for (let i = 0; i < 65; i++) {
      const p = document.createElement('div');
      p.className = 'confetti-piece';
      Object.assign(p.style, {
        left: Math.random() * 100 + '%',
        top:  Math.random() * 10  + '%',
        background: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
        width:  (6 + Math.random() * 8) + 'px',
        height: (6 + Math.random() * 8) + 'px',
        borderRadius: Math.random() > .5 ? '50%' : '2px',
        animationDelay:    (Math.random() * .8)  + 's',
        animationDuration: (1.4 + Math.random() * 1.2) + 's',
      });
      confettiWrap.appendChild(p);
    }
  }

  // ═══════════════════════════════════════════════════════════
  // 18. RESET
  // ═══════════════════════════════════════════════════════════
  function resetGame() {
    state.positions   = [0, 0];
    state.current     = 0;
    state.rolling     = false;
    state.gameOver    = false;

    rollBtn.disabled          = false;
    diceFace.textContent      = '🎲';
    diceResult.textContent    = '–';
    activityLog.innerHTML     = '<li class="log-entry log-info">New game! Roll to begin.</li>';

    updateTokensOnBoard();
    updatePlayerPanels();
    winnerModal.classList.remove('show');
  }

  // ═══════════════════════════════════════════════════════════
  // 19. EVENT LISTENERS
  // ═══════════════════════════════════════════════════════════
  rollBtn.addEventListener('click', () => {
    if (state.rolling || state.gameOver) return;
    if (state.mode === 'pvc' && state.current === 1) return;
    const dv = rollDice();
    animateDice(dv, () => setTimeout(() => movePlayer(state.current, dv), 350));
  });

  newGameBtn.addEventListener('click',  resetGame);
  playAgainBtn.addEventListener('click', resetGame);

  soundBtn.addEventListener('click', () => {
    state.soundOn      = !state.soundOn;
    soundBtn.textContent = state.soundOn ? '🔊' : '🔇';
    addLog(`Sound ${state.soundOn ? 'enabled' : 'disabled'}.`, 'info');
  });

  themeBtn.addEventListener('click', () => {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', state.theme);
    themeBtn.textContent = state.theme === 'dark' ? '🌙' : '☀️';
    try { localStorage.setItem('sl_theme', state.theme); } catch (_) {}
    requestAnimationFrame(drawSVGLines);
  });

  howToBtn.addEventListener('click',    () => howToModal.classList.add('show'));
  closeHowTo.addEventListener('click',  () => howToModal.classList.remove('show'));
  howToModal.addEventListener('click',  e => { if (e.target === howToModal)  howToModal.classList.remove('show'); });
  winnerModal.addEventListener('click', e => { if (e.target === winnerModal) winnerModal.classList.remove('show'); });

  modePvP.addEventListener('click', () => {
    if (state.mode === 'pvp') return;
    state.mode = 'pvp';
    modePvP.classList.add('active'); modePvC.classList.remove('active');
    p2Token.textContent = '🔵'; p2Name.textContent = 'Player 2';
    addLog('Mode: Player vs Player.', 'info'); resetGame();
  });

  modePvC.addEventListener('click', () => {
    if (state.mode === 'pvc') return;
    state.mode = 'pvc';
    modePvC.classList.add('active'); modePvP.classList.remove('active');
    p2Token.textContent = '🤖'; p2Name.textContent = 'Computer';
    addLog('Mode: Player vs Computer.', 'info'); resetGame();
  });

  document.addEventListener('keydown', e => {
    if ((e.code === 'Space' || e.code === 'Enter') && !rollBtn.disabled && document.activeElement !== rollBtn) {
      e.preventDefault(); rollBtn.click();
    }
  });

  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(drawSVGLines, 150);
  });

  // ═══════════════════════════════════════════════════════════
  // 20. INIT
  // ═══════════════════════════════════════════════════════════
  function init() {
    try {
      const saved = localStorage.getItem('sl_theme');
      if (saved === 'light' || saved === 'dark') {
        state.theme = saved;
        document.documentElement.setAttribute('data-theme', state.theme);
        themeBtn.textContent = state.theme === 'dark' ? '🌙' : '☀️';
      }
    } catch (_) {}

    buildBoard();
    buildLegend();
    updatePlayerPanels();
    updateTokensOnBoard();
  }

  init();

})();
