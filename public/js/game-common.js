const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const titleEl = document.getElementById('gameTitle');
const turnEl = document.getElementById('turnInfo');
const playersEl = document.getElementById('players');
const messagesEl = document.getElementById('messages');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlayTitle');
const overlayText = document.getElementById('overlayText');
const overlayBtn = document.getElementById('overlayBtn');
const backBtn = document.getElementById('backBtn');

let W, H;
let state = null;
let myIndex = -1;
let myId = null;
let gameType = window.gameType;

function resize() {
  W = canvas.width = window.innerWidth;
  H = canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

backBtn.addEventListener('click', () => {
  window.location.href = '/';
});

const socket = io();
socket.on('connect', () => {
  socket.emit('joinGame', { game: gameType, name: window.playerName });
});

socket.on('joined', ({ game, playerId, playerIndex, state: s }) => {
  myId = playerId;
  myIndex = playerIndex;
  window.myPlayerIndex = playerIndex;
  titleEl.textContent = game === 'tic-tac-toe' ? 'Piškvorky 9×9 (4 v řadě)' : (game === 'chess' ? 'Šachy' : 'Kulečník');
  state = s;
  render();
  updatePlayers();
});

socket.on('stateUpdate', ({ state: s, playerId }) => {
  state = s;
  render();
  updatePlayers();
  if (playerId !== myId) messagesEl.textContent = 'Protihráč provedl tah.';
  else messagesEl.textContent = '';
});

socket.on('playerJoined', ({ name, index, state: s }) => {
  state = s;
  render();
  updatePlayers();
  messagesEl.textContent = `${name} se připojil/a.`;
});

socket.on('playerLeft', ({ name }) => {
  messagesEl.textContent = `${name} odešel/a.`;
});

socket.on('gameOver', ({ winner }) => {
  showOverlay('Konec hry', winner === 0 ? 'Remíza!' : `Vyhrál hráč číslo ${winner}!`);
});

socket.on('error', ({ msg }) => {
  showOverlay('Chyba', msg);
});

socket.on('moveRejected', ({ reason }) => {
  messagesEl.textContent = reason;
  messagesEl.style.color = '#f87171';
  setTimeout(() => { messagesEl.style.color = '#4ade80'; messagesEl.textContent = ''; }, 2000);
});

function showOverlay(title, text) {
  overlayTitle.textContent = title;
  overlayText.textContent = text;
  overlay.style.display = 'flex';
}
overlayBtn.addEventListener('click', () => { overlay.style.display = 'none'; });

function updatePlayers() {
  playersEl.innerHTML = '';
  if (!state) return;
  state.players.forEach((p, i) => {
    const div = document.createElement('div');
    div.className = 'player' + (i === myIndex ? ' me' : '');
    div.textContent = `${p.name}${i === myIndex ? ' (ty)' : ''}`;
    playersEl.appendChild(div);
  });
}

function render() {
  const runner = window.gameRunners && window.gameRunners[gameType];
  if (runner && runner.render) runner.render(state, myIndex);
}

function emitAction(action) {
  socket.emit('gameAction', { game: gameType, action });
}

// zpřístupnění pro jednotlivé hry
window.gameAPI = {
  get state() { return state; },
  get myIndex() { return myIndex; },
  get socket() { return socket; },
  emitAction(action) { emitAction(action); }
};
