/**
 * ChessCraft — Dynamic JavaScript Chessboard UI
 * Version 1.0
 * 
 * Complies with the ChessCraft PRD:
 * - 100% of UI elements created dynamically using JavaScript DOM API (document.createElement)
 * - 100% of styling applied via JavaScript (element.style)
 * - Interactive piece selection, movement, move history, board flip, undo, sound & themes
 */

(function () {
  'use strict';

  // ── 1. Color Palettes & Themes ──────────────────────────────
  const THEMES = {
    classic: {
      name: 'Classic Green',
      light: '#EEEED2',
      dark: '#769656',
      highlight: '#F6F669',
      moveDot: 'rgba(20, 85, 30, 0.35)',
      captureRing: 'rgba(244, 63, 94, 0.45)'
    },
    wood: {
      name: 'Walnut Wood',
      light: '#F0D9B5',
      dark: '#B58863',
      highlight: '#E8D166',
      moveDot: 'rgba(110, 70, 30, 0.35)',
      captureRing: 'rgba(239, 68, 68, 0.45)'
    },
    ocean: {
      name: 'Midnight Ocean',
      light: '#CFE2F3',
      dark: '#4A7599',
      highlight: '#67E8F9',
      moveDot: 'rgba(20, 60, 110, 0.35)',
      captureRing: 'rgba(244, 63, 94, 0.45)'
    },
    charcoal: {
      name: 'Charcoal Minimal',
      light: '#E2E8F0',
      dark: '#4A5568',
      highlight: '#FEF08A',
      moveDot: 'rgba(30, 41, 59, 0.35)',
      captureRing: 'rgba(244, 63, 94, 0.45)'
    }
  };

  let currentThemeKey = 'classic';
  let soundEnabled = true;
  let isFlipped = false; // false: White at bottom, true: Black at bottom

  // ── 2. Chess Pieces Definition & Unicode Glyphs ─────────────
  // Unicode symbols: White (♔♕♖♗♘♙), Black (♚♛♜♝♞♟)
  const PIECE_SYMBOLS = {
    w: { k: '♔', q: '♕', r: '♖', b: '♗', n: '♘', p: '♙' },
    b: { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' }
  };

  const PIECE_NAMES = {
    k: 'King', q: 'Queen', r: 'Rook', b: 'Bishop', n: 'Knight', p: 'Pawn'
  };

  // ── 3. Game State ───────────────────────────────────────────
  let boardState = {}; // key: "row,col" -> { color: 'w'|'b', type: 'p'|'r'|'n'|'b'|'q'|'k' }
  let selectedSquare = null; // { row, col }
  let activeTurn = 'w'; // 'w' = White, 'b' = Black
  let moveHistory = []; // Array of { from, to, piece, captured, notation, turnNumber }
  let capturedPieces = { w: [], b: [] }; // captured by Black (w), captured by White (b)

  // ── 4. Web Audio API Synthesizer (Realistic Move Sounds) ────
  let audioCtx = null;
  function playChessSound(isCapture = false) {
    if (!soundEnabled) return;
    try {
      if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      }
      if (audioCtx.state === 'suspended') {
        audioCtx.resume();
      }

      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);

      const now = audioCtx.currentTime;
      if (isCapture) {
        // Crisp capture snap
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(320, now);
        osc.frequency.exponentialRampToValueAtTime(120, now + 0.12);
        gain.gain.setValueAtTime(0.35, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        osc.start(now);
        osc.stop(now + 0.12);
      } else {
        // Wood piece knock
        osc.type = 'sine';
        osc.frequency.setValueAtTime(240, now);
        osc.frequency.exponentialRampToValueAtTime(80, now + 0.09);
        gain.gain.setValueAtTime(0.28, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
        osc.start(now);
        osc.stop(now + 0.09);
      }
    } catch (_) {
      // Audio not supported or blocked by autoplay policy
    }
  }

  // ── 5. Starting Position Setup ──────────────────────────────
  function initBoardState() {
    boardState = {};
    selectedSquare = null;
    activeTurn = 'w';
    moveHistory = [];
    capturedPieces = { w: [], b: [] };

    // Standard chess back rank setup
    const backRank = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];

    // Row 0 = Rank 8 (Black back rank)
    for (let c = 0; c < 8; c++) {
      boardState[`0,${c}`] = { color: 'b', type: backRank[c] };
      boardState[`1,${c}`] = { color: 'b', type: 'p' }; // Black pawns
    }

    // Row 7 = Rank 1 (White back rank)
    for (let c = 0; c < 8; c++) {
      boardState[`7,${c}`] = { color: 'w', type: backRank[c] };
      boardState[`6,${c}`] = { color: 'w', type: 'p' }; // White pawns
    }
  }

  // Helper: Convert row, col to algebraic square notation (e.g., 7,4 -> 'e1')
  function coordsToAlgebraic(row, col) {
    const file = String.fromCharCode(97 + col); // a-h
    const rank = 8 - row; // 1-8
    return `${file}${rank}`;
  }

  // ── 6. Dynamic DOM Construction ─────────────────────────────
  const app = document.getElementById('app');
  if (!app) return;

  // Clear mount point
  app.innerHTML = '';

  // Apply root app styling
  Object.assign(app.style, {
    minHeight: '100vh',
    display: 'flex',
    flexDirection: 'column',
    backgroundColor: '#121820',
    color: '#FFFFFF',
    fontFamily: "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif"
  });

  // ── SECTION A: Navigation Bar ───────────────────────────────
  const navbar = document.createElement('header');
  Object.assign(navbar.style, {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '14px 28px',
    backgroundColor: '#1C2633',
    borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
    boxShadow: '0 4px 16px rgba(0, 0, 0, 0.25)',
    zIndex: '50'
  });

  // Nav Left: Brand
  const navLeft = document.createElement('div');
  Object.assign(navLeft.style, {
    display: 'flex',
    alignItems: 'center',
    gap: '12px'
  });

  const logoIcon = document.createElement('span');
  logoIcon.textContent = '♟';
  Object.assign(logoIcon.style, {
    fontSize: '28px',
    color: '#10B981',
    lineHeight: '1'
  });

  const logoText = document.createElement('span');
  logoText.textContent = 'ChessCraft';
  Object.assign(logoText.style, {
    fontSize: '20px',
    fontWeight: '800',
    letterSpacing: '-0.02em',
    background: 'linear-gradient(135deg, #FFFFFF 0%, #AAB4C3 100%)',
    webkitBackgroundClip: 'text',
    webkitTextFillColor: 'transparent'
  });

  const logoBadge = document.createElement('span');
  logoBadge.textContent = 'v1.0';
  Object.assign(logoBadge.style, {
    fontSize: '11px',
    fontWeight: '700',
    padding: '2px 8px',
    borderRadius: '6px',
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    color: '#10B981',
    border: '1px solid rgba(16, 185, 129, 0.3)'
  });

  navLeft.appendChild(logoIcon);
  navLeft.appendChild(logoText);
  navLeft.appendChild(logoBadge);

  // Nav Right: Quick Action Controls
  const navRight = document.createElement('div');
  Object.assign(navRight.style, {
    display: 'flex',
    alignItems: 'center',
    gap: '10px'
  });

  // Theme dropdown selector
  const themeSelect = document.createElement('select');
  Object.assign(themeSelect.style, {
    padding: '8px 12px',
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    color: '#FFFFFF',
    border: '1px solid rgba(255, 255, 255, 0.12)',
    borderRadius: '8px',
    fontSize: '13px',
    fontWeight: '600',
    cursor: 'pointer',
    outline: 'none',
    fontFamily: 'inherit'
  });

  Object.keys(THEMES).forEach(k => {
    const opt = document.createElement('option');
    opt.value = k;
    opt.textContent = THEMES[k].name;
    opt.style.backgroundColor = '#1C2633';
    themeSelect.appendChild(opt);
  });

  themeSelect.addEventListener('change', (e) => {
    currentThemeKey = e.target.value;
    renderBoard();
  });

  // Sound toggle button
  const soundBtn = document.createElement('button');
  soundBtn.innerHTML = '🔊 Sound: ON';
  soundBtn.title = 'Toggle Move Sounds';
  Object.assign(soundBtn.style, {
    padding: '8px 14px',
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    color: '#FFFFFF',
    border: '1px solid rgba(255, 255, 255, 0.12)',
    borderRadius: '8px',
    fontSize: '13px',
    fontWeight: '600',
    cursor: 'pointer',
    fontFamily: 'inherit',
    transition: 'all 0.2s'
  });

  soundBtn.addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    soundBtn.innerHTML = soundEnabled ? '🔊 Sound: ON' : '🔇 Sound: OFF';
    soundBtn.style.color = soundEnabled ? '#FFFFFF' : '#94A3B8';
  });

  // New Game Nav Button
  const newGameNavBtn = document.createElement('button');
  newGameNavBtn.textContent = '+ New Game';
  Object.assign(newGameNavBtn.style, {
    padding: '8px 16px',
    background: 'linear-gradient(135deg, #10B981 0%, #059669 100%)',
    color: '#FFFFFF',
    border: 'none',
    borderRadius: '8px',
    fontSize: '13px',
    fontWeight: '700',
    cursor: 'pointer',
    boxShadow: '0 4px 12px rgba(16, 185, 129, 0.3)',
    fontFamily: 'inherit',
    transition: 'all 0.2s'
  });

  newGameNavBtn.addEventListener('click', () => {
    resetGame();
  });

  navRight.appendChild(themeSelect);
  navRight.appendChild(soundBtn);
  navRight.appendChild(newGameNavBtn);

  navbar.appendChild(navLeft);
  navbar.appendChild(navRight);
  app.appendChild(navbar);

  // ── MAIN CONTENT LAYOUT ─────────────────────────────────────
  const mainWrapper = document.createElement('main');
  Object.assign(mainWrapper.style, {
    flex: '1',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'flex-start',
    padding: '30px 20px',
    gap: '32px',
    maxWidth: '1280px',
    margin: '0 auto',
    width: '100%',
    flexWrap: 'wrap'
  });

  // ── LEFT COLUMN: Chessboard Section ─────────────────────────
  const boardSection = document.createElement('section');
  Object.assign(boardSection.style, {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '12px'
  });

  // Black Player Card (Top)
  const blackPlayerCard = createPlayerCard('b', 'Player Black', '♚');
  boardSection.appendChild(blackPlayerCard);

  // Chessboard Frame Container (Outer shadow + wooden / border bezel)
  const boardFrame = document.createElement('div');
  Object.assign(boardFrame.style, {
    position: 'relative',
    padding: '8px',
    backgroundColor: '#1E293B',
    borderRadius: '12px',
    boxShadow: '0 25px 60px -15px rgba(0, 0, 0, 0.6), 0 0 0 1px rgba(255, 255, 255, 0.1)'
  });

  // Board Grid Container (8x8)
  const chessboard = document.createElement('div');
  chessboard.id = 'chessboard-grid';
  Object.assign(chessboard.style, {
    display: 'grid',
    gridTemplateColumns: 'repeat(8, 64px)',
    gridTemplateRows: 'repeat(8, 64px)',
    borderRadius: '6px',
    overflow: 'hidden',
    position: 'relative',
    userSelect: 'none',
    webkitUserSelect: 'none'
  });

  boardFrame.appendChild(chessboard);
  boardSection.appendChild(boardFrame);

  // White Player Card (Bottom)
  const whitePlayerCard = createPlayerCard('w', 'Player White', '♔');
  boardSection.appendChild(whitePlayerCard);

  mainWrapper.appendChild(boardSection);

  // ── RIGHT COLUMN: Information & Control Panel ───────────────
  const sidePanel = document.createElement('aside');
  Object.assign(sidePanel.style, {
    display: 'flex',
    flexDirection: 'column',
    gap: '18px',
    width: '360px',
    maxWidth: '100%'
  });

  // Turn & Game Status Banner
  const statusCard = document.createElement('div');
  Object.assign(statusCard.style, {
    backgroundColor: '#1C2633',
    border: '1px solid rgba(255, 255, 255, 0.08)',
    borderRadius: '14px',
    padding: '18px 20px',
    boxShadow: '0 8px 24px rgba(0, 0, 0, 0.2)',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center'
  });

  const turnInfo = document.createElement('div');
  const turnBadge = document.createElement('div');
  turnBadge.id = 'turn-badge';
  Object.assign(turnBadge.style, {
    fontSize: '12px',
    fontWeight: '700',
    color: '#AAB4C3',
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
    marginBottom: '4px'
  });

  const turnText = document.createElement('div');
  turnText.id = 'turn-text';
  Object.assign(turnText.style, {
    fontSize: '18px',
    fontWeight: '800',
    color: '#FFFFFF',
    display: 'flex',
    alignItems: 'center',
    gap: '8px'
  });

  turnInfo.appendChild(turnBadge);
  turnInfo.appendChild(turnText);

  const statusIndicator = document.createElement('div');
  statusIndicator.id = 'status-indicator';
  Object.assign(statusIndicator.style, {
    padding: '6px 12px',
    borderRadius: '20px',
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    color: '#10B981',
    fontSize: '12px',
    fontWeight: '700',
    border: '1px solid rgba(16, 185, 129, 0.3)'
  });
  statusIndicator.textContent = 'Active Game';

  statusCard.appendChild(turnInfo);
  statusCard.appendChild(statusIndicator);
  sidePanel.appendChild(statusCard);

  // Move History Panel
  const historyCard = document.createElement('div');
  Object.assign(historyCard.style, {
    backgroundColor: '#1C2633',
    border: '1px solid rgba(255, 255, 255, 0.08)',
    borderRadius: '14px',
    padding: '18px 20px',
    boxShadow: '0 8px 24px rgba(0, 0, 0, 0.2)',
    display: 'flex',
    flexDirection: 'column',
    gap: '12px'
  });

  const historyHeader = document.createElement('div');
  Object.assign(historyHeader.style, {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
    paddingBottom: '10px'
  });

  const historyTitle = document.createElement('span');
  historyTitle.textContent = '📜 Move History';
  Object.assign(historyTitle.style, {
    fontSize: '14px',
    fontWeight: '700',
    color: '#FFFFFF'
  });

  const moveCounter = document.createElement('span');
  moveCounter.id = 'move-counter';
  moveCounter.textContent = '0 moves';
  Object.assign(moveCounter.style, {
    fontSize: '12px',
    color: '#AAB4C3'
  });

  historyHeader.appendChild(historyTitle);
  historyHeader.appendChild(moveCounter);
  historyCard.appendChild(historyHeader);

  // Scrollable move list container
  const historyList = document.createElement('div');
  historyList.id = 'move-history-list';
  Object.assign(historyList.style, {
    height: '180px',
    overflowY: 'auto',
    paddingRight: '6px',
    display: 'flex',
    flexDirection: 'column',
    gap: '6px'
  });

  historyCard.appendChild(historyList);
  sidePanel.appendChild(historyCard);

  // Control Panel (Buttons)
  const controlCard = document.createElement('div');
  Object.assign(controlCard.style, {
    backgroundColor: '#1C2633',
    border: '1px solid rgba(255, 255, 255, 0.08)',
    borderRadius: '14px',
    padding: '18px',
    boxShadow: '0 8px 24px rgba(0, 0, 0, 0.2)',
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: '10px'
  });

  const btnUndo = createActionButton('↩ Undo Move', '#3B82F6', () => undoLastMove());
  const btnFlip = createActionButton('🔄 Flip Board', '#8B5CF6', () => flipBoard());
  const btnReset = createActionButton('⏱ Reset Board', '#EAB308', () => resetGame());
  const btnNewGame = createActionButton('✨ New Game', '#10B981', () => resetGame());

  controlCard.appendChild(btnUndo);
  controlCard.appendChild(btnFlip);
  controlCard.appendChild(btnReset);
  controlCard.appendChild(btnNewGame);
  sidePanel.appendChild(controlCard);

  mainWrapper.appendChild(sidePanel);
  app.appendChild(mainWrapper);

  // ── HELPER: Create Player Card ──────────────────────────────
  function createPlayerCard(color, name, icon) {
    const card = document.createElement('div');
    card.id = `player-card-${color}`;
    Object.assign(card.style, {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      width: '100%',
      padding: '10px 16px',
      backgroundColor: '#1C2633',
      borderRadius: '10px',
      border: '1px solid rgba(255, 255, 255, 0.08)',
      transition: 'border-color 0.25s'
    });

    const info = document.createElement('div');
    Object.assign(info.style, { display: 'flex', alignItems: 'center', gap: '10px' });

    const avatar = document.createElement('div');
    avatar.textContent = icon;
    Object.assign(avatar.style, {
      fontSize: '22px',
      width: '36px',
      height: '36px',
      borderRadius: '8px',
      backgroundColor: color === 'w' ? '#FFFFFF' : '#0B0F17',
      color: color === 'w' ? '#000000' : '#FFFFFF',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      boxShadow: '0 2px 6px rgba(0,0,0,0.3)'
    });

    const nameSpan = document.createElement('span');
    nameSpan.textContent = name;
    Object.assign(nameSpan.style, {
      fontSize: '14px',
      fontWeight: '700',
      color: '#FFFFFF'
    });

    info.appendChild(avatar);
    info.appendChild(nameSpan);

    // Captured pieces tray
    const capturedTray = document.createElement('div');
    capturedTray.id = `captured-${color}`;
    Object.assign(capturedTray.style, {
      display: 'flex',
      alignItems: 'center',
      gap: '2px',
      fontSize: '18px',
      color: color === 'w' ? '#CBD5E1' : '#FFFFFF',
      minHeight: '24px'
    });

    card.appendChild(info);
    card.appendChild(capturedTray);
    return card;
  }

  // ── HELPER: Create Action Button ────────────────────────────
  function createActionButton(label, accentColor, onClick) {
    const btn = document.createElement('button');
    btn.textContent = label;
    Object.assign(btn.style, {
      padding: '12px 14px',
      backgroundColor: 'rgba(255, 255, 255, 0.05)',
      color: '#FFFFFF',
      border: '1px solid rgba(255, 255, 255, 0.1)',
      borderRadius: '10px',
      fontSize: '13px',
      fontWeight: '700',
      cursor: 'pointer',
      fontFamily: 'inherit',
      transition: 'all 0.2s ease',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '6px'
    });

    btn.addEventListener('mouseenter', () => {
      btn.style.backgroundColor = accentColor;
      btn.style.borderColor = accentColor;
      btn.style.transform = 'translateY(-2px)';
      btn.style.boxShadow = `0 6px 16px ${accentColor}40`;
    });

    btn.addEventListener('mouseleave', () => {
      btn.style.backgroundColor = 'rgba(255, 255, 255, 0.05)';
      btn.style.borderColor = 'rgba(255, 255, 255, 0.1)';
      btn.style.transform = 'translateY(0)';
      btn.style.boxShadow = 'none';
    });

    btn.addEventListener('click', onClick);
    return btn;
  }

  // ── 7. Chessboard Rendering Engine ──────────────────────────
  function getSquareSize() {
    // Dynamically calculate square size based on screen viewport
    const maxWidth = Math.min(window.innerWidth - 60, 520);
    const size = Math.floor(maxWidth / 8);
    return Math.max(38, Math.min(68, size));
  }

  function renderBoard() {
    chessboard.innerHTML = '';
    const sqSize = getSquareSize();
    const theme = THEMES[currentThemeKey];

    chessboard.style.gridTemplateColumns = `repeat(8, ${sqSize}px)`;
    chessboard.style.gridTemplateRows = `repeat(8, ${sqSize}px)`;

    // Rows and Columns iteration based on perspective (Flip)
    const rowIndices = isFlipped ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];
    const colIndices = isFlipped ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];

    rowIndices.forEach((row, visualRow) => {
      colIndices.forEach((col, visualCol) => {
        const square = document.createElement('div');
        const key = `${row},${col}`;
        const isLight = (row + col) % 2 === 0;

        square.id = `sq-${row}-${col}`;
        square.dataset.row = row;
        square.dataset.col = col;

        // Base square styling
        Object.assign(square.style, {
          width: `${sqSize}px`,
          height: `${sqSize}px`,
          backgroundColor: isLight ? theme.light : theme.dark,
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          position: 'relative',
          cursor: 'pointer',
          transition: 'background-color 0.15s ease'
        });

        // Highlight selected square
        if (selectedSquare && selectedSquare.row === row && selectedSquare.col === col) {
          square.style.backgroundColor = theme.highlight;
        }

        // Highlight destination hint dot if a piece is selected
        if (selectedSquare && !(selectedSquare.row === row && selectedSquare.col === col)) {
          const selectedPiece = boardState[`${selectedSquare.row},${selectedSquare.col}`];
          const targetPiece = boardState[key];

          // Target square cannot have own piece
          if (!targetPiece || targetPiece.color !== selectedPiece.color) {
            const hint = document.createElement('div');
            if (targetPiece) {
              // Capture indicator ring
              Object.assign(hint.style, {
                position: 'absolute',
                width: `${sqSize - 8}px`,
                height: `${sqSize - 8}px`,
                borderRadius: '50%',
                border: `4px solid ${theme.captureRing}`,
                pointerEvents: 'none'
              });
            } else {
              // Move indicator dot
              Object.assign(hint.style, {
                position: 'absolute',
                width: `${Math.round(sqSize * 0.28)}px`,
                height: `${Math.round(sqSize * 0.28)}px`,
                borderRadius: '50%',
                backgroundColor: theme.moveDot,
                pointerEvents: 'none'
              });
            }
            square.appendChild(hint);
          }
        }

        // Render Chess Piece
        const piece = boardState[key];
        if (piece) {
          const pieceEl = document.createElement('span');
          pieceEl.textContent = PIECE_SYMBOLS[piece.color][piece.type];
          Object.assign(pieceEl.style, {
            fontSize: `${Math.round(sqSize * 0.72)}px`,
            lineHeight: '1',
            pointerEvents: 'none',
            userSelect: 'none',
            transition: 'transform 0.15s ease'
          });

          if (piece.color === 'w') {
            pieceEl.style.color = '#FFFFFF';
            pieceEl.style.textShadow = '0 2px 4px rgba(0,0,0,0.6), 0 0 2px rgba(0,0,0,0.8)';
          } else {
            pieceEl.style.color = '#121820';
            pieceEl.style.textShadow = '0 1px 2px rgba(255,255,255,0.4)';
          }

          square.appendChild(pieceEl);
        }

        // File and Rank coordinate annotations on border squares
        // Rank label (1-8) on the first column of the view
        if (visualCol === 0) {
          const rankLabel = document.createElement('span');
          rankLabel.textContent = 8 - row;
          Object.assign(rankLabel.style, {
            position: 'absolute',
            top: '3px',
            left: '4px',
            fontSize: `${Math.max(9, Math.round(sqSize * 0.16))}px`,
            fontWeight: '700',
            color: isLight ? theme.dark : theme.light,
            pointerEvents: 'none'
          });
          square.appendChild(rankLabel);
        }

        // File label (a-h) on the bottom row of the view
        if (visualRow === 7) {
          const fileLabel = document.createElement('span');
          fileLabel.textContent = String.fromCharCode(97 + col);
          Object.assign(fileLabel.style, {
            position: 'absolute',
            bottom: '2px',
            right: '4px',
            fontSize: `${Math.max(9, Math.round(sqSize * 0.16))}px`,
            fontWeight: '700',
            color: isLight ? theme.dark : theme.light,
            pointerEvents: 'none'
          });
          square.appendChild(fileLabel);
        }

        // Square Click Handler
        square.addEventListener('click', () => handleSquareClick(row, col));

        chessboard.appendChild(square);
      });
    });

    updateStatusUI();
  }

  // ── 8. Interaction Logic: Selection & Movement ───────────────
  function handleSquareClick(row, col) {
    const clickedKey = `${row},${col}`;
    const clickedPiece = boardState[clickedKey];

    // Case 1: No piece selected yet
    if (!selectedSquare) {
      if (clickedPiece && clickedPiece.color === activeTurn) {
        selectedSquare = { row, col };
        renderBoard();
      }
      return;
    }

    // Case 2: Clicked on the already selected square -> Deselect
    if (selectedSquare.row === row && selectedSquare.col === col) {
      selectedSquare = null;
      renderBoard();
      return;
    }

    const sourceKey = `${selectedSquare.row},${selectedSquare.col}`;
    const sourcePiece = boardState[sourceKey];

    // Case 3: Clicked another piece of the same color -> Switch selection
    if (clickedPiece && clickedPiece.color === sourcePiece.color) {
      selectedSquare = { row, col };
      renderBoard();
      return;
    }

    // Case 4: Destination chosen -> Execute move!
    executeMove(selectedSquare, { row, col });
  }

  function executeMove(from, to) {
    const fromKey = `${from.row},${from.col}`;
    const toKey = `${to.row},${to.col}`;
    const piece = boardState[fromKey];
    const captured = boardState[toKey];

    // Build standard chess notation representation
    const piecePrefix = piece.type === 'p' ? '' : piece.type.toUpperCase();
    const captureMark = captured ? 'x' : '';
    const fromAlg = coordsToAlgebraic(from.row, from.col);
    const toAlg = coordsToAlgebraic(to.row, to.col);
    const notation = `${piecePrefix}${captureMark}${toAlg} (${fromAlg})`;

    // Track move in history
    moveHistory.push({
      from: { ...from },
      to: { ...to },
      piece: { ...piece },
      captured: captured ? { ...captured } : null,
      notation
    });

    // Update captured pieces tray
    if (captured) {
      capturedPieces[activeTurn].push(captured);
      renderCapturedTray();
      playChessSound(true);
    } else {
      playChessSound(false);
    }

    // Update board state
    delete boardState[fromKey];
    boardState[toKey] = piece;

    // Switch turn
    activeTurn = activeTurn === 'w' ? 'b' : 'w';
    selectedSquare = null;

    // Refresh UI
    renderBoard();
    updateMoveHistoryUI();
  }

  // ── 9. Undo Move ────────────────────────────────────────────
  function undoLastMove() {
    if (moveHistory.length === 0) return;

    const last = moveHistory.pop();
    const fromKey = `${last.from.row},${last.from.col}`;
    const toKey = `${last.to.row},${last.to.col}`;

    // Restore moved piece
    boardState[fromKey] = last.piece;

    // Restore captured piece if any
    if (last.captured) {
      boardState[toKey] = last.captured;
      // Remove from captured list
      const capturingColor = last.piece.color;
      capturedPieces[capturingColor].pop();
      renderCapturedTray();
    } else {
      delete boardState[toKey];
    }

    // Revert turn
    activeTurn = last.piece.color;
    selectedSquare = null;

    playChessSound(false);
    renderBoard();
    updateMoveHistoryUI();
  }

  // ── 10. Flip Board ──────────────────────────────────────────
  function flipBoard() {
    isFlipped = !isFlipped;
    renderBoard();
  }

  // ── 11. Reset Game ──────────────────────────────────────────
  function resetGame() {
    initBoardState();
    renderCapturedTray();
    updateMoveHistoryUI();
    renderBoard();
  }

  // ── 12. UI Updates: Status & History ────────────────────────
  function updateStatusUI() {
    const turnName = activeTurn === 'w' ? 'White' : 'Black';
    const turnGlyph = activeTurn === 'w' ? '♔' : '♚';

    document.getElementById('turn-badge').textContent = `${turnName}'s Move`;
    document.getElementById('turn-text').innerHTML = `${turnGlyph} ${turnName} to Play`;

    // Highlight active player card border
    const whiteCard = document.getElementById('player-card-w');
    const blackCard = document.getElementById('player-card-b');
    if (whiteCard && blackCard) {
      whiteCard.style.borderColor = activeTurn === 'w' ? '#10B981' : 'rgba(255, 255, 255, 0.08)';
      blackCard.style.borderColor = activeTurn === 'b' ? '#10B981' : 'rgba(255, 255, 255, 0.08)';
    }
  }

  function renderCapturedTray() {
    // Render captured pieces tray for White & Black
    const trayW = document.getElementById('captured-w');
    const trayB = document.getElementById('captured-b');

    if (trayW) {
      trayW.innerHTML = capturedPieces.w.map(p => PIECE_SYMBOLS[p.color][p.type]).join(' ');
    }
    if (trayB) {
      trayB.innerHTML = capturedPieces.b.map(p => PIECE_SYMBOLS[p.color][p.type]).join(' ');
    }
  }

  function updateMoveHistoryUI() {
    const list = document.getElementById('move-history-list');
    const counter = document.getElementById('move-counter');
    if (!list) return;

    list.innerHTML = '';
    counter.textContent = `${moveHistory.length} move${moveHistory.length !== 1 ? 's' : ''}`;

    if (moveHistory.length === 0) {
      const emptyNote = document.createElement('div');
      emptyNote.textContent = 'No moves yet. Click a piece to begin!';
      Object.assign(emptyNote.style, {
        color: '#64748B',
        fontSize: '13px',
        fontStyle: 'italic',
        padding: '12px 4px'
      });
      list.appendChild(emptyNote);
      return;
    }

    // Pair moves: 1. WhiteMove  BlackMove
    for (let i = 0; i < moveHistory.length; i += 2) {
      const moveRow = document.createElement('div');
      Object.assign(moveRow.style, {
        display: 'flex',
        alignItems: 'center',
        padding: '6px 10px',
        borderRadius: '6px',
        backgroundColor: (Math.floor(i / 2) % 2 === 0) ? 'rgba(255, 255, 255, 0.03)' : 'transparent',
        fontSize: '13px'
      });

      const moveNum = document.createElement('span');
      moveNum.textContent = `${Math.floor(i / 2) + 1}.`;
      Object.assign(moveNum.style, {
        width: '32px',
        color: '#64748B',
        fontWeight: '700'
      });

      const whiteMove = document.createElement('span');
      whiteMove.textContent = moveHistory[i].notation;
      Object.assign(whiteMove.style, {
        flex: '1',
        fontWeight: '600',
        color: '#FFFFFF'
      });

      const blackMove = document.createElement('span');
      blackMove.textContent = moveHistory[i + 1] ? moveHistory[i + 1].notation : '';
      Object.assign(blackMove.style, {
        flex: '1',
        fontWeight: '600',
        color: '#AAB4C3'
      });

      moveRow.appendChild(moveNum);
      moveRow.appendChild(whiteMove);
      moveRow.appendChild(blackMove);
      list.appendChild(moveRow);
    }

    // Auto-scroll to bottom of moves
    list.scrollTop = list.scrollHeight;
  }

  // ── 13. Responsive Window Resize Listener ───────────────────
  window.addEventListener('resize', () => {
    renderBoard();
  });

  // ── 14. Boot Application ────────────────────────────────────
  initBoardState();
  renderBoard();
  updateMoveHistoryUI();
  renderCapturedTray();

})();
