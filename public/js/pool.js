window.gamePool = {
  init() {
    const c = document.getElementById('gameCanvas');
    c.addEventListener('mousedown', onDown);
    c.addEventListener('mousemove', onMove);
    c.addEventListener('mouseup', onUp);
    resize();
    loop();
  },
  render(state) {
    syncState(state);
    drawTable();
  }
};

let balls = [];
let cue = null;
let aim = 0;
let power = 0;
let dragging = false;
let moving = false;
let stateTurn = 0;
let W, H;

function resize() {
  const c = document.getElementById('gameCanvas');
  W = c.width = window.innerWidth;
  H = c.height = window.innerHeight;
}

function syncState(state) {
  balls = state.balls.map(b => ({ ...b }));
  cue = balls.find(b => b.number === 0);
  stateTurn = state.turn;
}

function ballsMoving() {
  return balls.some(b => Math.abs(b.vx) > 0.15 || Math.abs(b.vy) > 0.15);
}

function stepPhysics() {
  const left = W * 0.10, right = W * 0.90, top = H * 0.15, bottom = H * 0.85;
  const pockets = [
    { x: left, y: top }, { x: W * 0.5, y: top }, { x: right, y: top },
    { x: left, y: bottom }, { x: W * 0.5, y: bottom }, { x: right, y: bottom }
  ];

  for (const b of balls) {
    b.x += b.vx;
    b.y += b.vy;
    b.vx *= 0.986;
    b.vy *= 0.986;

    if (b.x - b.r < left) { b.x = left + b.r; b.vx *= -0.9; }
    if (b.x + b.r > right) { b.x = right - b.r; b.vx *= -0.9; }
    if (b.y - b.r < top) { b.y = top + b.r; b.vy *= -0.9; }
    if (b.y + b.r > bottom) { b.y = bottom - b.r; b.vy *= -0.9; }

    for (const p of pockets) {
      const dx = b.x - p.x, dy = b.y - p.y;
      if (dx * dx + dy * dy < 38 * 38) {
        b.pocketed = true;
        b.vx = 0; b.vy = 0;
        b.x = -1000; b.y = -1000;
      }
    }
  }

  for (let i = 0; i < balls.length; i++) {
    for (let j = i + 1; j < balls.length; j++) {
      collide(balls[i], balls[j]);
    }
  }
}

function collide(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const dist = Math.hypot(dx, dy);
  const min = a.r + b.r;
  if (dist < min && dist > 0) {
    const nx = dx / dist, ny = dy / dist;
    const overlap = min - dist;
    a.x -= nx * overlap / 2; a.y -= ny * overlap / 2;
    b.x += nx * overlap / 2; b.y += ny * overlap / 2;
    const rvx = b.vx - a.vx, rvy = b.vy - a.vy;
    const vel = rvx * nx + rvy * ny;
    if (vel > 0) return;
    const j = -(1 + 0.5) * vel / 2;
    b.vx += j * nx; b.vy += j * ny;
    a.vx -= j * nx; a.vy -= j * ny;
  }
}

function drawTable() {
  const c = document.getElementById('gameCanvas');
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1b5e20';
  ctx.fillRect(0, 0, W, H);

  const left = W * 0.10, right = W * 0.90, top = H * 0.15, bottom = H * 0.85;
  ctx.strokeStyle = '#4a3a2a';
  ctx.lineWidth = 14;
  ctx.strokeRect(left, top, right - left, bottom - top);

  ctx.fillStyle = '#0b0b0b';
  const pockets = [
    { x: left, y: top }, { x: W * 0.5, y: top }, { x: right, y: top },
    { x: left, y: bottom }, { x: W * 0.5, y: bottom }, { x: right, y: bottom }
  ];
  pockets.forEach(p => {
    ctx.beginPath();
    ctx.arc(p.x, p.y, 24, 0, Math.PI * 2);
    ctx.fill();
  });

  for (const b of balls) {
    if (b.pocketed) continue;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fillStyle = b.color;
    ctx.fill();
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 1;
    ctx.stroke();
    if (b.number > 0) {
      ctx.fillStyle = '#000';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'bold 13px sans-serif';
      ctx.fillText(b.number, b.x, b.y);
    }
  }

  if (!moving && cue && stateTurn === window.gameAPI.myIndex && !dragging) {
    const len = 110;
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cue.x, cue.y);
    ctx.lineTo(cue.x - Math.cos(aim) * len, cue.y - Math.sin(aim) * len);
    ctx.stroke();
  }

  if (dragging && cue) {
    ctx.fillStyle = '#fff';
    ctx.fillRect(W * 0.05, H * 0.92, Math.min(power, 1) * W * 0.35, 14);
  }
}

function loop() {
  if (moving) {
    stepPhysics();
    if (!ballsMoving()) {
      moving = false;
      const payload = balls.map(b => ({ ...b }));
      window.gameAPI.socket.emit('poolTurnEnd', { game: 'pool', balls: payload });
    }
  }
  drawTable();
  requestAnimationFrame(loop);
}

function onDown(e) {
  if (moving || !cue || stateTurn !== window.gameAPI.myIndex) return;
  const mx = e.clientX, my = e.clientY;
  const dx = mx - cue.x, dy = my - cue.y;
  if (dx * dx + dy * dy < 70 * 70) dragging = true;
}

function onMove(e) {
  if (!dragging || !cue) return;
  aim = Math.atan2(cue.y - e.clientY, cue.x - e.clientX);
  power = Math.min(1, Math.hypot(cue.x - e.clientX, cue.y - e.clientY) / 150);
}

function onUp(e) {
  if (!dragging) return;
  dragging = false;
  if (power > 0.1 && cue && stateTurn === window.gameAPI.myIndex) {
    moving = true;
    cue.vx = Math.cos(aim) * power * 14;
    cue.vy = Math.sin(aim) * power * 14;
    window.gameAPI.emitAction({ game: 'pool', action: { angle: aim, power } });
  }
}
