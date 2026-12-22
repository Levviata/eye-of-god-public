// The layers of the picture shift with the mouse, as on the mod's title screen.
const layers = document.querySelectorAll('.scene [data-depth]');
if (matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) {
  document.querySelector('header').addEventListener('mousemove', e => {
    const x = e.clientX / innerWidth - 0.5;
    const y = e.clientY / innerHeight - 0.5;
    for (const layer of layers) {
      layer.style.transform = `translate(${-x * layer.dataset.depth}px, ${-y * layer.dataset.depth * 0.4}px)`;
    }
  });
}

// The wall: what is on screen runs, what is not rests.
const $ = q => document.querySelector(q);
const videos = [...document.querySelectorAll('.tile video')];
const seen = new Set();
let calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const watch = new IntersectionObserver(list => {
  for (const {target, isIntersecting} of list) {
    isIntersecting ? seen.add(target) : seen.delete(target);
    if (!isIntersecting && !target.muted) quiet(target);
    run(target);
  }
}, {rootMargin: '10% 0px'});
for (const v of videos) watch.observe(v);
function run(v) {
  // a video the visitor turned on goes on even when the rest stands still
  if (seen.has(v) && (!calm || !v.muted)) v.play().catch(() => {}); else v.pause();
}

// One video sounds at a time: at once, from its start. The temple's music fades out under it, and comes back when it is off.
const music = $('#temple');
const LOUD = 0.55;
let wanted = localStorage.getItem('music') !== 'off';
let woken = false;
let fading = 0;
const sounding = () => videos.some(v => !v.muted && !v.paused);
function fade() {
  clearInterval(fading);
  const goal = woken && wanted && !document.hidden && !sounding() ? LOUD : 0;
  if (goal && music.paused) { music.volume = 0; music.play().catch(() => {}); }
  fading = setInterval(() => {
    const step = LOUD / 30;
    music.volume = Math.max(0, Math.min(1, Math.abs(goal - music.volume) <= step ? goal : music.volume + Math.sign(goal - music.volume) * step));
    if (music.volume === goal) { clearInterval(fading); if (!goal) music.pause(); }
  }, 50);
}
function mark(v) {
  const tile = v.closest('.tile');
  tile.classList.toggle('loud', !v.muted);
  const b = tile.querySelector('.snd');
  if (b) { b.setAttribute('aria-pressed', !v.muted); b.textContent = v.muted ? 'Sound' : 'Sound on'; }
}
function quiet(v) { v.muted = true; mark(v); run(v); fade(); }
for (const v of videos) {
  const tile = v.closest('.tile');
  if (!tile.querySelector('.snd')) { tile.style.cursor = 'default'; continue; }
  tile.addEventListener('click', e => {
    if (e.target.closest('a')) return;
    if (!v.muted) return quiet(v);
    for (const o of videos) if (o !== v && !o.muted) quiet(o);
    v.muted = false;
    v.volume = 1;
    v.currentTime = 0;
    seen.add(v);
    mark(v);
    run(v);
    // (it may be running already)
    fade();
  });
  v.addEventListener('play', fade);
  v.addEventListener('pause', fade);
}
// browsers keep a page silent until it is touched
function wake() {
  if (woken) return;
  woken = true;
  fade();
}
for (const e of ['pointerup', 'keydown', 'touchend']) addEventListener(e, wake);
document.addEventListener('visibilitychange', fade);
const musicButton = $('#music');
function label() { musicButton.textContent = wanted ? 'Music on' : 'Music off'; musicButton.setAttribute('aria-pressed', wanted); }
musicButton.addEventListener('click', () => { wanted = !wanted; localStorage.setItem('music', wanted ? 'on' : 'off'); label(); fade(); });
label();
const stillButton = $('#still');
function still() {
  document.body.classList.toggle('calm', calm);
  stillButton.textContent = calm ? 'Move again' : 'Stop moving';
  stillButton.setAttribute('aria-pressed', calm);
  videos.forEach(run);
}
stillButton.addEventListener('click', () => { calm = !calm; still(); });
still();

// Embers rise over the wall: more when it is scrolled, and away from the mouse. The videos swell as they pass.
const canvas = $('#embers');
const pen = canvas.getContext('2d');
const wall = $('.wall');
const COLOURS = ['#ff2440', '#ff5a4a', '#a45cff', '#f4f6ff'];
const embers = [];
let last = scrollY;
let gust = 0;
let mouse = null;
addEventListener('mousemove', e => { mouse = [e.clientX, e.clientY]; });
let shown = false;
new IntersectionObserver(([e]) => { if (e.isIntersecting && !shown) { shown = true; requestAnimationFrame(frame); } else shown = e.isIntersecting; }).observe(wall);
function frame() {
  if (!shown) return;
  requestAnimationFrame(frame);
  const box = wall.getBoundingClientRect();
  // only as much of a canvas as the window shows
  canvas.style.transform = `translateY(${Math.max(0, -box.top)}px)`;
  canvas.style.height = innerHeight + 'px';
  if (canvas.width !== innerWidth || canvas.height !== innerHeight) { canvas.width = innerWidth; canvas.height = innerHeight; }
  pen.clearRect(0, 0, canvas.width, canvas.height);
  if (calm) { embers.length = 0; return; }
  gust = gust * 0.92 + Math.min(60, Math.abs(scrollY - last)) * 0.08;
  last = scrollY;
  for (let i = 0; i < 1 + gust * 0.7 && embers.length < 260; i++) {
    embers.push({x: Math.random() * innerWidth, y: innerHeight + 10, vx: (Math.random() - 0.5) * 1.2, vy: -1.5 - Math.random() * 4 - gust * 0.3, r: 1 + Math.random() * 2.6, life: 1, c: COLOURS[Math.random() * COLOURS.length | 0]});
  }
  pen.globalCompositeOperation = 'lighter';
  for (let i = embers.length - 1; i >= 0; i--) {
    const p = embers[i];
    if (mouse) {
      const dx = p.x - mouse[0], dy = p.y - mouse[1], d = dx * dx + dy * dy;
      if (d < 22000) { p.vx += dx / (d + 300) * 14; p.vy += dy / (d + 300) * 14; }
    }
    p.vx = p.vx * 0.97 + Math.sin(p.y * 0.02 + p.r * 9) * 0.09;
    p.x += p.vx;
    p.y += p.vy;
    p.life -= 0.0055;
    if (p.life <= 0 || p.y < -20) { embers.splice(i, 1); continue; }
    pen.globalAlpha = p.life;
    pen.strokeStyle = p.c;
    pen.lineWidth = p.r;
    pen.lineCap = 'round';
    pen.beginPath();
    pen.moveTo(p.x, p.y);
    pen.lineTo(p.x - p.vx * 3, p.y - p.vy * 3);
    pen.stroke();
  }
  pen.globalAlpha = 1;
  for (const v of seen) {
    const b = v.parentElement.getBoundingClientRect();
    v.style.setProperty('--s', Math.max(0, 1 - Math.abs(b.top + b.height / 2 - innerHeight / 2) / innerHeight).toFixed(3));
  }
}
