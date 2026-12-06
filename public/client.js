const canvas = document.getElementById('castle');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const gamesEl = document.getElementById('games');

let W, H;
let particles = [];

const socket = io();

socket.on('connect', () => {
  statusEl.textContent = '🟢 Připojeno k hradu';
  statusEl.className = 'connected';
});

socket.on('disconnect', () => {
  statusEl.textContent = '🔴 Odpojeno od hradu';
  statusEl.className = 'disconnected';
});

function resize() {
  W = canvas.width = window.innerWidth;
  H = canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

const games = [
  { id: 'tic-tac-toe', name: 'Piškvorky 9×9', desc: 'Čtyři v řadě vyhrávají', x: 0.22 },
  { id: 'chess', name: 'Šachy', desc: 'Klasická partie pro dva', x: 0.50 },
  { id: 'pool', name: 'Kulečník', desc: 'Až pro 4 hráče', x: 0.78 }
];

const cardW = 220;
const cardH = 140;

function spawnTorchParticles(cx, cy, arr) {
  for (let i = 0; i < 12; i++) {
    arr.push({
      x: cx, y: cy,
      vx: (Math.random() - 0.5) * 0.8,
      vy: -Math.random() * 1.5 - 0.5,
      life: 1.0,
      size: Math.random() * 4 + 2,
      decay: Math.random() * 0.02 + 0.015
    });
  }
}

function updateTorches() {
  const leftX = W * 0.06;
  const rightX = W * 0.94;
  const torchY = H * 0.42;
  if (Math.random() < 0.3) spawnTorchParticles(leftX, torchY, particles);
  if (Math.random() < 0.3) spawnTorchParticles(rightX, torchY, particles);
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx; p.y += p.vy;
    p.life -= p.decay;
    p.size *= 0.96;
    if (p.life <= 0 || p.size < 0.5) particles.splice(i, 1);
  }
}

function drawTorches() {
  ctx.fillStyle = '#4a3a2a';
  [W * 0.06, W * 0.94].forEach((x) => {
    ctx.fillRect(x - 10, H * 0.42, 20, 60);
    ctx.fillRect(x - 6, H * 0.42 - 8, 12, 8);
  });
  [W * 0.06, W * 0.94].forEach((x) => {
    const gradient = ctx.createRadialGradient(x, H * 0.42, 0, x, H * 0.42, 35);
    gradient.addColorStop(0, 'rgba(255, 140, 30, 0.95)');
    gradient.addColorStop(0.5, 'rgba(255, 60, 0, 0.6)');
    gradient.addColorStop(1, 'rgba(255, 60, 0, 0)');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(x, H * 0.42, 28 + Math.sin(Date.now() / 120) * 4, 0, Math.PI * 2);
    ctx.fill();
  });
  particles.forEach((p) => {
    ctx.fillStyle = `rgba(255, 150, 40, ${p.life})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  });
}

function drawCastle() {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#0f172a');
  sky.addColorStop(0.5, '#1e293b');
  sky.addColorStop(1, '#334155');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = '#2d4a2d';
  ctx.fillRect(0, H * 0.75, W, H * 0.25);
  ctx.fillStyle = '#3d5a3d';
  ctx.fillRect(0, H * 0.75, W, H * 0.02);

  ctx.fillStyle = '#5a5a6a';
  ctx.fillRect(0, H * 0.55, W * 0.10, H * 0.20);
  ctx.fillRect(W * 0.90, H * 0.55, W * 0.10, H * 0.20);

  const towerW = W * 0.30;
  const towerX = (W - towerW) / 2;
  const towerY = H * 0.45;
  const towerH = H * 0.30;
  ctx.fillRect(towerX, towerY, towerW, towerH);

  ctx.fillStyle = '#4a4a5a';
  const crenW = towerW / 10;
  for (let i = 0; i <= 10; i++) {
    ctx.fillRect(towerX + i * crenW - crenW / 2, towerY - crenW, crenW, crenW);
  }

  ctx.fillRect(towerX - towerW * 0.25, towerY - H * 0.08, towerW * 0.25, towerH + H * 0.08);
  ctx.fillRect(towerX + towerW, towerY - H * 0.08, towerW * 0.25, towerH + H * 0.08);

  const gateW = towerW * 0.35;
  const gateH = towerH * 0.75;
  const gateX = towerX + (towerW - gateW) / 2;
  const gateY = towerY + towerH - gateH;
  ctx.fillStyle = '#5d4037';
  ctx.beginPath();
  ctx.moveTo(gateX, gateY + gateH / 2);
  ctx.arcTo(gateX, gateY, gateX + gateW / 2, gateY, gateW / 2);
  ctx.arcTo(gateX + gateW, gateY, gateX + gateW, gateY + gateH / 2, gateW / 2);
  ctx.lineTo(gateX + gateW, gateY + gateH);
  ctx.lineTo(gateX, gateY + gateH);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#3e2723';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.strokeStyle = '#8d6e63';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 4; i++) {
    const gy = gateY + (gateH / 4) * i;
    ctx.beginPath();
    ctx.moveTo(gateX + gateW * 0.15, gy);
    ctx.lineTo(gateX + gateW * 0.85, gy);
    ctx.stroke();
  }
}

function drawGameCards() {
  const cardY = H * 0.62;
  games.forEach((g) => {
    const x = W * g.x - cardW / 2;
    const y = cardY;
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(x + 8, y + 8, cardW, cardH);
    const gradient = ctx.createLinearGradient(x, y, x, y + cardH);
    gradient.addColorStop(0, '#7a6a5a');
    gradient.addColorStop(1, '#5a4a3a');
    ctx.fillStyle = gradient;
    ctx.fillRect(x, y, cardW, cardH);
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 5;
    ctx.strokeRect(x, y, cardW, cardH);
    ctx.fillStyle = '#f0e6d2';
    ctx.font = 'bold 26px serif';
    ctx.textAlign = 'center';
    ctx.fillText(g.name, x + cardW / 2, y + 52);
    ctx.font = '16px sans-serif';
    ctx.fillStyle = '#e0d6c2';
    ctx.fillText(g.desc, x + cardW / 2, y + 88);
  });
}

function draw() {
  ctx.clearRect(0, 0, W, H);
  drawCastle();
  drawTorches();
  updateTorches();
  drawGameCards();
  requestAnimationFrame(draw);
}
draw();

canvas.addEventListener('mousedown', (e) => {
  const rect = canvas.getBoundingClientRect();
  const mx = e.clientX - rect.left;
  const my = e.clientY - rect.top;
  const cardY = H * 0.62;
  games.forEach((g) => {
    const x = W * g.x - cardW / 2;
    if (mx >= x && mx <= x + cardW && my >= cardY && my <= cardY + cardH) {
      selectGame(g.id);
    }
  });
});

function selectGame(gameId) {
  let name = localStorage.getItem('castlePlayer');
  if (!name) {
    name = prompt('Zadej své jméno:', 'Hráč');
    if (!name) return;
    name = name.trim() || 'Hráč';
    localStorage.setItem('castlePlayer', name);
  }
  statusEl.textContent = `⚙️ vstupuji do hry ${gameId}…`;
  window.location.href = `/game?game=${encodeURIComponent(gameId)}&name=${encodeURIComponent(name)}`;
}
