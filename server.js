const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

app.use(express.static(path.join(__dirname, 'public')));
app.get('/', (_, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));
app.get('/game', (_, res) => res.sendFile(path.join(__dirname, 'public', 'game.html')));

const MAX_PLAYERS = { 'tic-tac-toe': 2, chess: 2, pool: 4 };

function newTicTacToe() {
  return {
    type: 'tic-tac-toe',
    board: Array.from({ length: 9 }, () => Array(9).fill(0)),
    turn: 1,
    players: [],
    winner: null
  };
}

function newChess() {
  const back = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];
  const board = Array.from({ length: 8 }, () => Array(8).fill(null));
  for (let c = 0; c < 8; c++) {
    board[0][c] = { type: back[c], color: 'b' };
    board[1][c] = { type: 'p', color: 'b' };
    board[6][c] = { type: 'p', color: 'w' };
    board[7][c] = { type: back[c], color: 'w' };
  }
  return { type: 'chess', board, turn: 'w', players: [], winner: null };
}

function newPool() {
  const balls = [];
  balls.push({ id: 0, x: 140, y: 300, vx: 0, vy: 0, r: 14, color: '#fff', number: 0, pocketed: false });
  let n = 1;
  for (let i = 0; i < 5; i++) {
    for (let j = 0; j <= i; j++) {
      balls.push({ id: n++, x: 520 + j * 30 - i * 15, y: 300 + i * 28, vx: 0, vy: 0, r: 14, color: `hsl(${n * 22}, 70%, 55%)`, number: n, pocketed: false });
    }
  }
  return { type: 'pool', balls, turn: 0, players: [], scores: {}, winner: null };
}

const games = new Map();

function createState(type) {
  if (type === 'tic-tac-toe') return newTicTacToe();
  if (type === 'chess') return newChess();
  if (type === 'pool') return newPool();
  return null;
}

function clone(state) {
  return JSON.parse(JSON.stringify(state));
}

io.on('connection', (socket) => {
  console.log('připojeno', socket.id);

  socket.on('joinGame', ({ game, name }) => {
    if (!MAX_PLAYERS[game]) return socket.emit('error', { msg: 'Neznámá hra' });
    let state = games.get(game);
    if (!state) { state = createState(game); games.set(game, state); }
    if (state.players.length >= MAX_PLAYERS[game]) return socket.emit('error', { msg: 'Hra je plná' });
    if (state.players.some(p => p.id === socket.id)) return;

    const index = state.players.length;
    state.players.push({ id: socket.id, name, index });
    socket.join(game);

    socket.emit('joined', { game, playerId: socket.id, playerIndex: index, state: clone(state) });
    socket.to(game).emit('playerJoined', { playerId: socket.id, name, index, state: clone(state) });
  });

  socket.on('gameAction', ({ game, action }) => {
    const state = games.get(game);
    if (!state) return;
    const player = state.players.find(p => p.id === socket.id);
    if (!player) return socket.emit('moveRejected', { reason: 'Nejsi ve hře' });

    let ok = false, reason = '';
    if (state.type === 'tic-tac-toe') {
      const { row, col } = action;
      if (state.winner) reason = 'Hra už skončila';
      else if (state.turn !== player.index + 1) reason = 'Není tvůj tah';
      else if (row < 0 || row > 8 || col < 0 || col > 8) reason = 'Mimo hrací plochu';
      else if (state.board[row][col] !== 0) reason = 'Políčko je obsazené';
      else {
        state.board[row][col] = player.index + 1;
        state.turn = 3 - state.turn;
        if (checkWin(state, row, col)) state.winner = player.index + 1;
        ok = true;
      }
    } else if (state.type === 'chess') {
      const res = moveChess(state, player, action);
      ok = res.ok; reason = res.reason;
      if (ok) state.turn = state.turn === 'w' ? 'b' : 'w';
    } else if (state.type === 'pool') {
      if (state.winner) reason = 'Hra skončila';
      else if (state.turn !== player.index) reason = 'Není tvůj tah';
      else {
        state.cueShot = { angle: action.angle, power: action.power, by: socket.id };
        ok = true;
      }
    }

    if (ok) {
      io.to(game).emit('stateUpdate', { state: clone(state), playerId: socket.id });
      if (state.winner) io.to(game).emit('gameOver', { winner: state.winner, game: state.type });
    } else {
      socket.emit('moveRejected', { reason });
    }
  });

  socket.on('poolTurnEnd', ({ game, balls }) => {
    const state = games.get(game);
    if (!state || state.type !== 'pool') return;
    const player = state.players.find(p => p.id === socket.id);
    if (!player || state.turn !== player.index) return;
    if (balls && Array.isArray(balls)) state.balls = balls;
    state.turn = (state.turn + 1) % state.players.length;
    delete state.cueShot;
    io.to(game).emit('stateUpdate', { state: clone(state), playerId: socket.id });
  });

  socket.on('disconnect', () => {
    for (const [game, state] of games) {
      const idx = state.players.findIndex(p => p.id === socket.id);
      if (idx !== -1) {
        const left = state.players.splice(idx, 1);
        socket.to(game).emit('playerLeft', { playerId: socket.id, name: left[0].name });
        if (state.players.length === 0) games.delete(game);
        break;
      }
    }
  });
});

function checkWin(state, r, c) {
  const symbol = state.board[r][c];
  const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
  for (const [dr, dc] of dirs) {
    let count = 1;
    for (let s = -1; s <= 1; s += 2) {
      let rr = r + dr * s, cc = c + dc * s;
      while (rr >= 0 && rr < 9 && cc >= 0 && cc < 9 && state.board[rr][cc] === symbol) {
        count++; rr += dr * s; cc += dc * s;
      }
    }
    if (count >= 4) return true;
  }
  return false;
}

function moveChess(state, player, action) {
  const { from, to } = action;
  const [fr, fc] = from; const [tr, tc] = to;
  const piece = state.board[fr][fc];
  if (!piece) return { ok: false, reason: 'Žádná figurka' };
  if (piece.color !== state.turn) return { ok: false, reason: 'Netahuješ barvou na řadě' };
  if (!validMove(state, piece, fr, fc, tr, tc)) return { ok: false, reason: 'Neplatný tah' };
  state.board[tr][tc] = { ...piece };
  state.board[fr][fc] = null;
  return { ok: true };
}

function validMove(state, p, fr, fc, tr, tc) {
  const dr = tr - fr, dc = tc - fc;
  const target = state.board[tr][tc];
  if (target && target.color === p.color) return false;
  const a = Math.abs;
  switch (p.type) {
    case 'p': {
      const dir = p.color === 'w' ? -1 : 1;
      const start = p.color === 'w' ? 6 : 1;
      if (dc === 0 && !target) {
        if (dr === dir) return true;
        if (fr === start && dr === 2 * dir && !state.board[fr + dir][fc]) return true;
      }
      if (a(dc) === 1 && dr === dir && target && target.color !== p.color) return true;
      return false;
    }
    case 'r': if (dr !== 0 && dc !== 0) return false; return clearPath(state, fr, fc, tr, tc);
    case 'b': if (a(dr) !== a(dc)) return false; return clearPath(state, fr, fc, tr, tc);
    case 'q': if (dr !== 0 && dc !== 0 && a(dr) !== a(dc)) return false; return clearPath(state, fr, fc, tr, tc);
    case 'n': return (a(dr) === 2 && a(dc) === 1) || (a(dr) === 1 && a(dc) === 2);
    case 'k': return a(dr) <= 1 && a(dc) <= 1;
  }
  return false;
}

function clearPath(state, fr, fc, tr, tc) {
  const dr = Math.sign(tr - fr), dc = Math.sign(tc - fc);
  let r = fr + dr, c = fc + dc;
  while (r !== tr || c !== tc) {
    if (state.board[r][c]) return false;
    r += dr; c += dc;
  }
  return true;
}

const PORT = process.env.PORT || 3000;
server.listen(PORT, '0.0.0.0', () => console.log(`Lobby + hry běží na portu ${PORT}`));
