const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const startScreen = document.getElementById("start-screen");
const startButton = document.getElementById("start-button");
const shardText = document.getElementById("shards");
const timeText = document.getElementById("time");

const W = 960;
const H = 540;
const keys = {};
let running = false;
let startTime = 0;
let elapsed = 0;
let gameWon = false;

const player = { x: 64, y: 380, w: 30, h: 42, vx: 0, vy: 0, onGround: false, coyote: 0, jumpBuffer: 0 };

const platforms = [
  { x: 0, y: 470, w: 220, h: 70 },
  { x: 270, y: 430, w: 180, h: 110 },
  { x: 510, y: 375, w: 150, h: 165 },
  { x: 710, y: 430, w: 250, h: 110 },
  { x: 170, y: 330, w: 120, h: 20 },
  { x: 390, y: 280, w: 125, h: 20 },
  { x: 620, y: 250, w: 130, h: 20 },
  { x: 790, y: 210, w: 100, h: 20 }
];

const spikes = [
  { x: 470, y: 454, w: 40, h: 16 },
  { x: 665, y: 454, w: 45, h: 16 }
];

const shards = [
  { x: 215, y: 292, taken: false },
  { x: 430, y: 242, taken: false },
  { x: 675, y: 212, taken: false },
  { x: 835, y: 172, taken: false },
  { x: 565, y: 337, taken: false }
];

const beacon = { x: 872, y: 378, w: 38, h: 52 };
let particles = [];

function reset() {
  player.x = 64;
  player.y = 380;
  player.vx = 0;
  player.vy = 0;
  player.onGround = false;
  player.coyote = 0;
  player.jumpBuffer = 0;
  shards.forEach(s => s.taken = false);
  particles = [];
  elapsed = 0;
  gameWon = false;
  startTime = performance.now();
  shardText.textContent = "0 / 5";
}

function startGame() {
  reset();
  running = true;
  startScreen.classList.add("hidden");
}

startButton.addEventListener("click", startGame);

window.addEventListener("keydown", e => {
  if (["ArrowLeft", "ArrowRight", "ArrowUp", "Space", "KeyA", "KeyD", "KeyW"].includes(e.code)) e.preventDefault();
  keys[e.code] = true;
  if ((e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") && running) player.jumpBuffer = 8;
  if (!running && (e.code === "Enter" || e.code === "Space")) startGame();
});
window.addEventListener("keyup", e => keys[e.code] = false);

function bindHold(id, code) {
  const button = document.getElementById(id);
  const down = e => { e.preventDefault(); keys[code] = true; };
  const up = e => { e.preventDefault(); keys[code] = false; };
  button.addEventListener("pointerdown", down);
  button.addEventListener("pointerup", up);
  button.addEventListener("pointercancel", up);
  button.addEventListener("pointerleave", up);
}
bindHold("left-button", "ArrowLeft");
bindHold("right-button", "ArrowRight");
bindHold("jump-button", "ArrowUp");

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function respawn() {
  player.x = 64;
  player.y = 380;
  player.vx = 0;
  player.vy = 0;
  startTime = performance.now() - elapsed;
}

function burst(x, y, color, count = 12) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 1 + Math.random() * 3;
    particles.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: 35 + Math.random() * 20, color });
  }
}

function update() {
  if (!running) return;

  const left = keys.ArrowLeft || keys.KeyA;
  const right = keys.ArrowRight || keys.KeyD;
  const jump = keys.ArrowUp || keys.KeyW || keys.Space;

  if (left) player.vx -= 0.72;
  if (right) player.vx += 0.72;
  if (!left && !right) player.vx *= 0.78;
  player.vx = Math.max(-5.2, Math.min(5.2, player.vx));

  if (player.onGround) player.coyote = 8;
  else player.coyote = Math.max(0, player.coyote - 1);
  if (player.jumpBuffer > 0) player.jumpBuffer--;
  if (player.jumpBuffer > 0 && player.coyote > 0) {
    player.vy = -11.2;
    player.onGround = false;
    player.coyote = 0;
    player.jumpBuffer = 0;
  }
  if (!jump && player.vy < -4) player.vy *= 0.62;

  player.vy += 0.58;
  player.vy = Math.min(player.vy, 14);
  player.onGround = false;

  player.x += player.vx;
  for (const p of platforms) {
    if (rectsOverlap(player, p)) {
      if (player.vx > 0) player.x = p.x - player.w;
      else if (player.vx < 0) player.x = p.x + p.w;
      player.vx = 0;
    }
  }

  player.y += player.vy;
  for (const p of platforms) {
    if (rectsOverlap(player, p)) {
      if (player.vy > 0) {
        player.y = p.y - player.h;
        player.vy = 0;
        player.onGround = true;
      } else if (player.vy < 0) {
        player.y = p.y + p.h;
        player.vy = 0;
      }
    }
  }

  player.x = Math.max(0, Math.min(W - player.w, player.x));
  if (player.y > H + 80) respawn();

  for (const s of spikes) {
    if (rectsOverlap(player, s)) respawn();
  }

  for (const s of shards) {
    if (!s.taken && Math.hypot(player.x + player.w / 2 - s.x, player.y + player.h / 2 - s.y) < 34) {
      s.taken = true;
      burst(s.x, s.y, "#b9dcff", 18);
    }
  }
  const count = shards.filter(s => s.taken).length;
  shardText.textContent = `${count} / 5`;

  if (rectsOverlap(player, beacon) && count === shards.length && !gameWon) {
    gameWon = true;
    burst(beacon.x + beacon.w / 2, beacon.y, "#fff4ad", 35);
  }

  particles.forEach(p => {
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.04;
    p.life--;
  });
  particles = particles.filter(p => p.life > 0);

  elapsed = performance.now() - startTime;
}

function drawBackground(time) {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, "#171e42");
  sky.addColorStop(0.62, "#293259");
  sky.addColorStop(1, "#7b849c");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = "rgba(224, 238, 255, .95)";
  ctx.beginPath();
  ctx.arc(790, 96, 38, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#171e42";
  ctx.beginPath();
  ctx.arc(774, 82, 38, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 0; i < 38; i++) {
    const x = (i * 97 + 31) % W;
    const y = (i * 53 + 19) % 260;
    const twinkle = 0.35 + Math.sin(time * 0.002 + i) * 0.22;
    ctx.fillStyle = `rgba(220, 232, 255, ${twinkle})`;
    ctx.fillRect(x, y, i % 7 === 0 ? 2 : 1, i % 7 === 0 ? 2 : 1);
  }

  ctx.fillStyle = "#252b4a";
  ctx.beginPath();
  ctx.moveTo(0, 420);
  ctx.lineTo(110, 330); ctx.lineTo(190, 405); ctx.lineTo(310, 300);
  ctx.lineTo(430, 420); ctx.lineTo(575, 310); ctx.lineTo(700, 410);
  ctx.lineTo(830, 285); ctx.lineTo(960, 390); ctx.lineTo(960, 540); ctx.lineTo(0, 540);
  ctx.fill();
  ctx.fillStyle = "#1b2038";
  ctx.beginPath();
  ctx.moveTo(0, 450);
  ctx.lineTo(150, 370); ctx.lineTo(250, 450); ctx.lineTo(380, 350);
  ctx.lineTo(520, 450); ctx.lineTo(660, 365); ctx.lineTo(810, 450);
  ctx.lineTo(960, 350); ctx.lineTo(960, 540); ctx.lineTo(0, 540);
  ctx.fill();
}

function drawPlatforms() {
  for (const p of platforms) {
    ctx.fillStyle = "#4e5570";
    ctx.fillRect(p.x, p.y, p.w, p.h);
    ctx.fillStyle = "#818ba6";
    ctx.fillRect(p.x, p.y, p.w, 5);
    ctx.fillStyle = "rgba(20, 24, 44, .22)";
    for (let x = p.x + 12; x < p.x + p.w; x += 24) ctx.fillRect(x, p.y + 16, 2, 14);
  }
  for (const s of spikes) {
    ctx.fillStyle = "#9ca5bc";
    const count = Math.max(2, Math.floor(s.w / 12));
    for (let i = 0; i < count; i++) {
      ctx.beginPath();
      ctx.moveTo(s.x + i * s.w / count, s.y + s.h);
      ctx.lineTo(s.x + (i + .5) * s.w / count, s.y);
      ctx.lineTo(s.x + (i + 1) * s.w / count, s.y + s.h);
      ctx.fill();
    }
  }
}

function drawShards(time) {
  for (const s of shards) {
    if (s.taken) continue;
    const bob = Math.sin(time * 0.004 + s.x) * 4;
    ctx.save();
    ctx.translate(s.x, s.y + bob);
    ctx.rotate(Math.PI / 4);
    ctx.shadowColor = "#b8dcff";
    ctx.shadowBlur = 18;
    ctx.fillStyle = "#d7e9ff";
    ctx.fillRect(-8, -8, 16, 16);
    ctx.restore();
  }
}

function drawBeacon(time) {
  ctx.save();
  ctx.translate(beacon.x + beacon.w / 2, beacon.y);
  ctx.fillStyle = "#252d4b";
  ctx.fillRect(-18, 18, 36, beacon.h - 18);
  ctx.fillStyle = "#dce9ff";
  ctx.beginPath();
  ctx.moveTo(0, -28);
  ctx.lineTo(12, 0);
  ctx.lineTo(0, 15);
  ctx.lineTo(-12, 0);
  ctx.closePath();
  ctx.shadowColor = "#b7d8ff";
  ctx.shadowBlur = 18 + Math.sin(time * 0.005) * 5;
  ctx.fill();
  ctx.restore();
}

function drawPlayer() {
  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.fillStyle = "#dcecff";
  ctx.fillRect(4, 10, 22, 32);
  ctx.fillStyle = "#f4f7ff";
  ctx.fillRect(7, 0, 16, 16);
  ctx.fillStyle = "#171c35";
  ctx.fillRect(18, 6, 3, 3);
  ctx.fillStyle = "#6f7d9e";
  ctx.fillRect(2, 38, 9, 4);
  ctx.fillRect(19, 38, 9, 4);
  ctx.restore();
}

function drawParticles() {
  for (const p of particles) {
    ctx.globalAlpha = Math.min(1, p.life / 20);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x, p.y, 3, 3);
  }
  ctx.globalAlpha = 1;
}

function drawWin() {
  if (!gameWon) return;
  ctx.fillStyle = "rgba(7, 10, 25, .72)";
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = "center";
  ctx.fillStyle = "#eef6ff";
  ctx.font = "800 52px Inter, sans-serif";
  ctx.fillText("BEACON LIT", W / 2, H / 2 - 28);
  ctx.fillStyle = "#aab8d4";
  ctx.font = "16px Inter, sans-serif";
  ctx.fillText(`The mountain remembers in ${formatTime(elapsed)}`, W / 2, H / 2 + 12);
  ctx.fillStyle = "#dceaff";
  ctx.font = "800 14px Inter, sans-serif";
  ctx.fillText("PRESS ENTER TO RUN AGAIN", W / 2, H / 2 + 58);
}

function formatTime(ms) {
  const seconds = Math.floor(ms / 1000);
  const mins = String(Math.floor(seconds / 60)).padStart(2, "0");
  const secs = String(seconds % 60).padStart(2, "0");
  return `${mins}:${secs}`;
}

function loop(time) {
  update();
  drawBackground(time);
  drawPlatforms();
  drawBeacon(time);
  drawShards(time);
  drawParticles();
  drawPlayer();
  drawWin();

  if (running && !gameWon) timeText.textContent = formatTime(elapsed);
  if (gameWon && (keys.Enter || keys.Space)) {
    reset();
    gameWon = false;
  }
  requestAnimationFrame(loop);
}

window.addEventListener("keydown", e => {
  if (e.code === "Enter" && gameWon) reset();
});

requestAnimationFrame(loop);
