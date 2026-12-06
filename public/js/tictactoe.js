window.gameTicTacToe = {
  init() {
    const c = document.getElementById('gameCanvas');
    c.addEventListener('mousedown', onClick);
  },
  render(state) {
    drawBoard(state);
  }
};

function drawBoard(state) {
  const c = document.getElementById('gameCanvas');
  const ctx = c.getContext('2d');
  const W = c.width, H = c.height;
  const size = Math.min(W, H) * 0.85;
  const cell = size / 9;
  const ox = (W - size) / 2, oy = (H - size) / 2;

  // jen tmavé pozadí, žádné vyplněné buňky (nechceme vzhled šachovnice)
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, W, H);

  // mřížka 9×9 – jen obrysy
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 9; i++) {
    ctx.beginPath();
    ctx.moveTo(ox + i * cell, oy);
    ctx.lineTo(ox + i * cell, oy + size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(ox, oy + i * cell);
    ctx.lineTo(ox + size, oy + i * cell);
    ctx.stroke();
  }

  const glyph = { 0: '', 1: 'X', 2: 'O' };
  const col = { 1: '#4ade80', 2: '#f87171' };
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let r = 0; r < 9; r++) {
    for (let cc = 0; cc < 9; cc++) {
      const v = state.board[r][cc];
      if (v) {
        ctx.font = `bold ${cell * 0.55}px sans-serif`;
        ctx.fillStyle = col[v];
        ctx.fillText(glyph[v], ox + cc * cell + cell / 2, oy + r * cell + cell / 2);
      }
    }
  }
}

function onClick(e) {
  const c = document.getElementById('gameCanvas');
  const rect = c.getBoundingClientRect();
  const mx = e.clientX - rect.left;
  const my = e.clientY - rect.top;
  const size = Math.min(rect.width, rect.height) * 0.85;
  const cell = size / 9;
  const ox = (rect.width - size) / 2, oy = (rect.height - size) / 2;
  const col = Math.floor((mx - ox) / cell);
  const row = Math.floor((my - oy) / cell);
  if (row >= 0 && row < 9 && col >= 0 && col < 9) {
    window.gameAPI.emitAction({ game: 'tic-tac-toe', action: { row, col } });
  }
}
