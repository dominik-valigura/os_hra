window.gameChess = {
  init() {
    const c = document.getElementById('gameCanvas');
    c.addEventListener('mousedown', onClick);
  },
  render(state) {
    drawBoard(state);
  }
};

let selected = null;
const UNI = {
  w: { k: '♔', q: '♕', r: '♖', b: '♗', n: '♘', p: '♙' },
  b: { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' }
};

function drawBoard(state) {
  const c = document.getElementById('gameCanvas');
  const ctx = c.getContext('2d');
  const W = c.width, H = c.height;
  const sq = Math.min(W, H) * 0.80 / 8;
  const ox = (W - sq * 8) / 2, oy = (H - sq * 8) / 2;

  ctx.fillStyle = '#141420';
  ctx.fillRect(0, 0, W, H);

  for (let r = 0; r < 8; r++) {
    for (let cc = 0; cc < 8; cc++) {
      ctx.fillStyle = ((r + cc) & 1) ? '#d2b48c' : '#8b6a50';
      ctx.fillRect(ox + cc * sq, oy + r * sq, sq, sq);

      if (selected && selected.r === r && selected.c === cc) {
        ctx.fillStyle = 'rgba(46, 204, 113, 0.35)';
        ctx.fillRect(ox + cc * sq, oy + r * sq, sq, sq);
      }

      const p = state.board[r][cc];
      if (p) {
        ctx.fillStyle = p.color === 'w' ? '#f0e6d2' : '#2b2b3a';
        ctx.font = `${sq * 0.62}px serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(UNI[p.color][p.type], ox + cc * sq + sq / 2, oy + r * sq + sq / 2);
      }
    }
  }
}

function onClick(e) {
  const state = window.gameAPI.state;
  if (!state) return;

  const c = document.getElementById('gameCanvas');
  const rect = c.getBoundingClientRect();
  const mx = e.clientX - rect.left;
  const my = e.clientY - rect.top;
  const sq = Math.min(rect.width, rect.height) * 0.80 / 8;
  const ox = (rect.width - sq * 8) / 2, oy = (rect.height - sq * 8) / 2;
  const col = Math.floor((mx - ox) / sq);
  const row = Math.floor((my - oy) / sq);
  if (row < 0 || row > 7 || col < 0 || col > 7) {
    selected = null;
    drawBoard(state);
    return;
  }

  if (!selected) {
    const p = state.board[row][col];
    if (p && p.color === state.turn) {
      selected = { r: row, c: col };
    }
  } else {
    window.gameAPI.emitAction({
      game: 'chess',
      action: { from: [selected.r, selected.c], to: [row, col] }
    });
    selected = null;
  }
  drawBoard(state);
}
