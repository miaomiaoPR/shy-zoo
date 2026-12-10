'use strict';
{
const $ = s => document.querySelector(s);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rand = (a, b) => a + Math.random() * (b - a);
const DEMO = document.documentElement.dataset.demo === '1'; // 試玩版：用滑桿代替麥克風
let simLevel = 20, simHold = false;

/* ---------------- 資料 ---------------- */
// [id, 表情符號, 名字, 稀有度(1 常見/2 少見/3 稀有), 's'=只在海底沙地, 相對大小(大象、鯨魚大；小雞、螃蟹小)]
const SCENES = {
  savanna: {
    name: '草原', icon: 'giraffe', swim: false,
    slots: [[22,66,.72],[50,65,.7],[78,67,.72],[34,73,.86],[66,73,.86],[18,81,1],[50,81,1],[82,82,1],[30,89,1.15],[68,89,1.15]],
    animals: [
      ['giraffe','長頸鹿',1,'',1.7],['buffalo','水牛',1,'',1.2],['flamingo','紅鶴',1,'',.85],['monkey','猴子',1,'',.7],
      ['hippo','河馬',2,'',1.3],['rhino','犀牛',2,'',1.35],['crocodile','鱷魚',2,'',1.0],['eagle','老鷹',2,'',.65],
      ['elephant','大象',3,'',1.75],['leopard','花豹',3,'',1.0],['gorilla','大猩猩',3,'',1.1]
    ]
  },
  ocean: {
    name: '海底', icon: 'tropical', swim: true,
    slots: [[28,34,.8],[72,32,.8],[50,44,.9],[20,54,.9],[80,55,.9],[38,66,1],[66,70,1],[22,90,.95,'s'],[52,91,1,'s'],[80,90,.95,'s']],
    animals: [
      ['tropical','熱帶魚',1,'',.62],['fish','小魚',1,'',.62],['puffer','河豚',1,'',.62],['crab','螃蟹',1,'s',.6],
      ['jellyfish','水母',2,'',.7],['octopus','章魚',2,'',.8],['squid','魷魚',2,'',.75],['lobster','龍蝦',2,'s',.66],['turtle','海龜',2,'',.95],
      ['dolphin','海豚',3,'',1.3],['shark','鯊魚',3,'',1.5],['whale','鯨魚',3,'',1.9]
    ]
  },
  forest: {
    name: '森林', icon: 'deer', swim: false,
    slots: [[22,67,.72],[54,66,.7],[80,68,.72],[38,74,.86],[70,74,.86],[18,82,1],[50,81,1],[82,83,1],[30,89,1.15],[68,89,1.15]],
    animals: [
      ['rabbit','兔子',1,'',.62],['squirrel','松鼠',1,'',.6],['hedgehog','刺蝟',1,'',.6],['snail','蝸牛',1,'',.5],['duck','野鴨',1,'',.7],
      ['owl','貓頭鷹',2,'',.65],['badger','獾',2,'',.75],['skunk','臭鼬',2,'',.68],
      ['deer','鹿',3,'',1.3],['beaver','河狸',3,'',.75],['otter','水獺',3,'',.75]
    ]
  }
};
// [id, 名字, 稀有度(1 常見/2 少見/3 稀有), 's'=只在海底沙地, 相對大小]
// 圖案：Noto Emoji（Google，Apache 2.0 授權）轉成的圖片，只選有完整身體的動物
const DIM = {"elephant":[122,111],"giraffe":[91,121],"rhino":[120,93],"hippo":[121,84],"buffalo":[120,99],"leopard":[126,97],"flamingo":[83,119],"monkey":[119,120],"crocodile":[104,120],"eagle":[115,122],"gorilla":[108,121],"tropical":[119,102],"fish":[119,81],"puffer":[121,105],"crab":[128,91],"jellyfish":[106,122],"octopus":[119,108],"squid":[119,118],"lobster":[89,120],"turtle":[120,95],"dolphin":[111,119],"shark":[119,118],"whale":[118,105],"rabbit":[98,121],"squirrel":[120,102],"hedgehog":[120,88],"snail":[121,115],"duck":[109,122],"owl":[86,118],"badger":[128,65],"skunk":[109,120],"deer":[76,120],"beaver":[123,122],"otter":[121,91]}; // 每張圖的寬高（以 136 為一個字的大小）
const IMG = window.SHYZOO_IMG || {};
const imgSrc = id => IMG[id] || `img/${id}.webp`;
function animalImg(id, cls) {
  const im = document.createElement('img');
  im.src = imgSrc(id); im.alt = ''; im.draggable = false; if (cls) im.className = cls;
  const [w, h] = DIM[id] || [120, 120];
  im.style.width = (w / 136).toFixed(3) + 'em';
  im.style.height = (h / 136).toFixed(3) + 'em';
  return im;
}
const WEIGHT = {1: 6, 2: 3, 3: 1};
const PACE = {relaxed: 60, normal: 30, lively: 15};
const STARS = {1: '★', 2: '★★', 3: '★★★'};
const RLABEL = {1: '常見', 2: '少見', 3: '稀有'};

const BG = {
savanna: `<svg viewBox="0 0 400 800" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
<defs><linearGradient id="gs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe1a3"/><stop offset=".5" stop-color="#ffb66e"/><stop offset=".62" stop-color="#f39654"/></linearGradient>
<linearGradient id="gg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e7bd6a"/><stop offset="1" stop-color="#c99446"/></linearGradient></defs>
<rect width="400" height="800" fill="url(#gs)"/>
<circle cx="300" cy="300" r="78" fill="#fff3cf" opacity=".85"/>
<path d="M0 455 Q90 405 190 440 T400 425 V800 H0Z" fill="#cf9a5b" opacity=".7"/>
<path d="M0 480 Q130 450 250 478 T400 470 V800 H0Z" fill="url(#gg)"/>
<path d="M286 478 q4 -60 -8 -88 M282 420 q20 -16 40 -14 M276 410 q-18 -12 -36 -8" stroke="#5b3d23" stroke-width="7" fill="none" stroke-linecap="round"/>
<ellipse cx="282" cy="388" rx="72" ry="16" fill="#5f6d2f"/><ellipse cx="300" cy="378" rx="46" ry="12" fill="#6f7f37"/>
<g fill="#a87a37" opacity=".55"><path d="M30 600 l6 -22 l5 22 l6 -16 l4 16z"/><path d="M330 560 l6 -20 l5 20 l6 -14 l4 14z"/><path d="M160 700 l6 -24 l5 24 l6 -18 l4 18z"/><path d="M360 740 l6 -22 l5 22 l6 -16 l4 16z"/></g>
<ellipse cx="60" cy="520" rx="44" ry="18" fill="#8c8a3e"/><ellipse cx="370" cy="530" rx="38" ry="15" fill="#8c8a3e"/>
</svg>`,
ocean: `<svg viewBox="0 0 400 800" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
<defs><linearGradient id="go" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fd6e8"/><stop offset=".45" stop-color="#2a86b8"/><stop offset="1" stop-color="#0f4a7a"/></linearGradient></defs>
<rect width="400" height="800" fill="url(#go)"/>
<g fill="#fff" opacity=".08"><path d="M60 0 L120 0 L40 700 L0 700Z"/><path d="M200 0 L240 0 L210 650 L150 650Z"/><path d="M320 0 L370 0 L400 500 L340 600Z"/></g>
<path d="M0 700 Q100 670 200 690 T400 680 V800 H0Z" fill="#e8cf91"/>
<path d="M0 730 Q120 710 240 728 T400 722 V800 H0Z" fill="#d9ba74"/>
<ellipse cx="70" cy="700" rx="46" ry="26" fill="#5a6f86"/><ellipse cx="340" cy="694" rx="36" ry="22" fill="#4d6178"/>
<g fill="none" stroke-linecap="round" stroke-width="9"><path d="M120 712 q-18 -40 0 -80 q18 -40 0 -90" stroke="#2f8f5b"/><path d="M140 714 q16 -36 0 -70 q-14 -30 4 -60" stroke="#3aa36a"/><path d="M300 700 q-16 -50 4 -100 q16 -40 -4 -80" stroke="#2f8f5b"/><path d="M372 712 q14 -30 -2 -60" stroke="#3aa36a"/></g>
<g fill="#f07c6b"><circle cx="230" cy="705" r="9"/><circle cx="244" cy="698" r="7"/><circle cx="252" cy="710" r="8"/></g>
</svg>`,
forest: `<svg viewBox="0 0 400 800" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
<defs><linearGradient id="gf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e4f5d8"/><stop offset=".6" stop-color="#b6e0a8"/></linearGradient>
<linearGradient id="gfg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#86c467"/><stop offset="1" stop-color="#5b9a45"/></linearGradient></defs>
<rect width="400" height="800" fill="url(#gf)"/>
<g fill="#8fc49a"><path d="M10 480 L50 330 L90 480Z"/><path d="M110 470 L160 300 L210 470Z"/><path d="M230 480 L270 340 L310 480Z"/><path d="M320 470 L370 310 L420 470Z"/></g>
<path d="M0 490 Q120 460 220 485 T400 478 V800 H0Z" fill="url(#gfg)"/>
<rect x="-4" y="360" width="22" height="150" fill="#6b4a2f"/><path d="M-50 420 L8 200 L66 420Z" fill="#2f6b46"/><path d="M-40 340 L8 150 L56 340Z" fill="#3a7d52"/>
<rect x="374" y="370" width="22" height="140" fill="#6b4a2f"/><path d="M330 430 L385 210 L440 430Z" fill="#2f6b46"/><path d="M340 350 L385 160 L430 350Z" fill="#3a7d52"/>
<g fill="#4f8f3c"><circle cx="110" cy="530" r="26"/><circle cx="138" cy="522" r="30"/><circle cx="166" cy="532" r="22"/><circle cx="272" cy="540" r="24"/><circle cx="298" cy="532" r="28"/></g>
<g><rect x="196" y="742" width="8" height="14" fill="#f3e6cc"/><ellipse cx="200" cy="742" rx="14" ry="9" fill="#d9483b"/><circle cx="196" cy="740" r="2" fill="#fff"/><circle cx="204" cy="738" r="1.6" fill="#fff"/></g>
<g><rect x="356" y="640" width="6" height="11" fill="#f3e6cc"/><ellipse cx="359" cy="640" rx="11" ry="7" fill="#d9483b"/></g>
</svg>`
};

/* ---------------- 儲存（只存在這支手機的瀏覽器） ---------------- */
const store = {
  get(k, d) { try { const v = localStorage.getItem('shyzoo_' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('shyzoo_' + k, JSON.stringify(v)); } catch (e) {} }
};
const DEF = {goal: 45, pace: 'normal', mode: 'run', scene: 'savanna', wake: true};
const S = Object.assign({}, DEF, store.get('settings', {}));
if (!SCENES[S.scene]) S.scene = 'savanna';
if (!PACE[S.pace]) S.pace = 'normal';
if (S.mode !== 'run' && S.mode !== 'pause') S.mode = 'run';
S.goal = clamp(Number(S.goal) || 45, 5, 95);
const saveS = () => store.set('settings', S);
let coll = store.get('coll', {});
if (typeof coll !== 'object' || !coll) coll = {};
const saveColl = () => store.set('coll', coll);
const seenCount = id => SCENES[id].animals.filter(x => (coll[id] || {})[x[0]]).length;

/* ---------------- 畫面切換 ---------------- */
function show(id) {
  for (const s of document.querySelectorAll('.screen')) s.classList.toggle('show', s.id === id);
}

/* ---------------- 首頁 ---------------- */
function renderHome() {
  const box = $('#scenePick');
  box.textContent = '';
  for (const [id, sc] of Object.entries(SCENES)) {
    const b = document.createElement('button');
    b.className = 'scene-card';
    b.setAttribute('aria-pressed', String(S.scene === id));
    const e = document.createElement('span'); e.className = 'e'; e.append(animalImg(sc.icon));
    const n = document.createElement('b'); n.textContent = sc.name;
    const c = document.createElement('small'); c.textContent = `${seenCount(id)} / ${sc.animals.length}`;
    b.append(e, n, c);
    b.onclick = () => { S.scene = id; saveS(); renderHome(); };
    box.append(b);
  }
}

/* ---------------- 麥克風 ---------------- */
let ctx = null, an = null, buf = null, stream = null;
async function startMic() {
  if (!window.isSecureContext || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    const e = new Error('insecure'); e.name = 'Insecure'; throw e;
  }
  stream = await navigator.mediaDevices.getUserMedia({audio: {echoCancellation: false, noiseSuppression: false, autoGainControl: false}});
  const AC = window.AudioContext || window.webkitAudioContext;
  ctx = new AC();
  if (ctx.state === 'suspended') await ctx.resume();
  const src = ctx.createMediaStreamSource(stream);
  an = ctx.createAnalyser();
  an.fftSize = 1024;
  src.connect(an);
  buf = new Uint8Array(an.fftSize);
}
function stopMic() {
  if (stream) for (const t of stream.getTracks()) t.stop();
  if (ctx) ctx.close().catch(() => {});
  stream = ctx = an = buf = null;
}
// 0–100 的音量分數（約 -75 dBFS 到 -10 dBFS）
function readLevel() {
  if (DEMO) return clamp((simHold ? 88 : simLevel) + rand(-3, 3), 0, 100);
  if (!an) return 0;
  an.getByteTimeDomainData(buf);
  let sum = 0;
  for (let i = 0; i < buf.length; i++) { const v = (buf[i] - 128) / 128; sum += v * v; }
  const db = 20 * Math.log10(Math.sqrt(sum / buf.length) + 1e-6);
  return clamp((db + 75) / 65 * 100, 0, 100);
}

/* ---------------- 螢幕常亮 ---------------- */
let wakeLock = null;
async function lockScreen() {
  if (!S.wake || !('wakeLock' in navigator) || wakeLock) return;
  try { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => { wakeLock = null; }); } catch (e) {}
}
function unlockScreen() { if (wakeLock) wakeLock.release().catch(() => {}); wakeLock = null; }

/* ---------------- 讓動物和背景用同一套座標 ---------------- */
// 背景圖是 400×800（1:2），像「填滿」一樣貼齊畫面底部；動物放在同樣大小的 world 裡，就不會飄到地平線上面
function fitWorld() {
  const W = window.innerWidth, H = window.innerHeight;
  const w = Math.max(W, H / 2), world = $('#world');
  world.style.width = w + 'px';
  world.style.height = (w * 2) + 'px';
  world.style.setProperty('--u', (w / 100) + 'px');
  edge = (w - W) / 2 / w * 100; // 左右被畫面裁掉的部分（％）
}
let edge = 0;
window.addEventListener('resize', fitWorld);

/* ---------------- 遊戲狀態 ---------------- */
let running = false, timer = 0, last = 0;
let level = 0, loudScore = 0, isLoud = false;
let calm = 0, nextIn = 10, fleeT = 0, today = 0;
let onStage = []; // {el, dir, body, slot, id, x, y, busy}
let wanderT = 0;
let calibrating = null;

function nextInterval() { return PACE[S.pace] * rand(.7, 1.3); }

async function startGame() {
  try {
    if (!DEMO) await startMic();
  } catch (e) {
    stopMic();
    micError(e);
    return;
  }
  const sc = SCENES[S.scene];
  $('#bg').innerHTML = BG[S.scene]; // 固定的內建圖，不含外部資料
  const bub = $('#bubbles'); bub.textContent = '';
  if (sc.swim) for (let i = 0; i < 9; i++) {
    const s = document.createElement('span');
    s.style.left = rand(3, 95) + '%';
    s.style.animationDuration = rand(7, 14) + 's';
    s.style.animationDelay = (-rand(0, 14)) + 's';
    const z = rand(6, 16); s.style.width = s.style.height = z + 'px';
    bub.append(s);
  }
  fitWorld();
  $('#animals').textContent = '';
  onStage = []; wanderT = 0; today = 0; $('#todayN').textContent = '0';
  level = 0; loudScore = 0; calm = 0; fleeT = 0; nextIn = rand(8, 14);
  setLoud(false);
  $('#stage').classList.remove('nervous');
  $('#stage').classList.toggle('pause', S.mode === 'pause');
  updateGoalLines();
  show('game');
  running = true;
  last = performance.now();
  clearInterval(timer);
  timer = setInterval(tick, 100);
  lockScreen();
}

function endGame() {
  running = false;
  clearInterval(timer);
  stopMic();
  unlockScreen();
  closeParent();
  renderHome();
  show('home');
}

function tick() {
  const now = performance.now();
  const dt = Math.min(.5, (now - last) / 1000);
  last = now;
  const L = readLevel();
  level += (L - level) * (L > level ? .6 : .2);
  drawMeters();

  if (calibrating) { calibrating.samples.push(L); return; }
  if (!$('#parent').hidden) return; // 家長在調設定時先暫停

  const over = level - S.goal;
  if (over > 15) loudScore += dt;            // 很大聲：約 1 秒就算
  else if (over > 0) loudScore += dt / 4;    // 稍微超過：要持續約 4 秒
  else loudScore -= dt / 2.5;                // 安靜下來：約 2～3 秒恢復
  loudScore = clamp(loudScore, 0, 1.3);      // 短暫的敲碰聲不會累積到 1

  $('#stage').classList.toggle('nervous', !isLoud && loudScore > .35 && onStage.length > 0);
  if (!isLoud && loudScore >= 1) setLoud(true);
  else if (isLoud && loudScore <= .2) setLoud(false);

  if (!isLoud) {
    calm += dt;
    if (calm >= nextIn) { calm = 0; nextIn = nextInterval(); spawn(); }
    wanderT -= dt;
    if (wanderT <= 0 && loudScore < .35) { wanderT = rand(1.2, 3); wander(); }
  } else if (S.mode === 'run') {
    fleeT += dt;
    if (fleeT >= 3) { fleeT = 0; fleeOne(); }
  }
  $('#nextFill').style.width = (clamp(calm / nextIn, 0, 1) * 100).toFixed(1) + '%';
}

function setLoud(v) {
  isLoud = v;
  $('#stage').classList.toggle('loud', v);
  if (v) { fleeT = 2; $('#stage').classList.remove('nervous'); }
}

function drawMeters() {
  const pct = level.toFixed(1) + '%';
  const col = level > S.goal ? 'var(--bad)' : level > S.goal - 8 ? 'var(--warn)' : 'var(--ok)';
  for (const id of ['#fill', '#pFill']) { const f = $(id); f.style.width = pct; f.style.backgroundColor = col; }
  $('#face').textContent = isLoud ? '🙉' : level > S.goal - 8 ? '😮' : '😊';
}
function updateGoalLines() {
  $('#goalLine').style.left = S.goal + '%';
  $('#pGoal').style.left = S.goal + '%';
}

/* ---------------- 動物 ---------------- */
const isSand = a => a[3] === 's';
function pickAnimal(sc) {
  const here = new Set(onStage.map(a => a.id));
  let pool = sc.animals.filter(a => !here.has(a[0]));
  if (!pool.length) pool = sc.animals;
  const total = pool.reduce((t, a) => t + WEIGHT[a[2]], 0);
  let r = Math.random() * total;
  for (const a of pool) { r -= WEIGHT[a[2]]; if (r <= 0) return a; }
  return pool[pool.length - 1];
}

// 動物的「方向」：表情符號的動物大多臉朝左，往右走時就把牠翻過來
function face(a, right) { a.dir.style.transform = right ? 'scaleX(-1)' : ''; a.right = right; }
function place(a, x, y, secs) {
  a.el.style.transition = secs ? `left ${secs}s linear, top ${secs}s ease-in-out` : 'none';
  a.el.style.left = x + '%';
  a.el.style.top = y + '%';
  a.el.style.zIndex = String(Math.round(y * 10));
  a.x = x; a.y = y;
}
function minDist(x, y, skip) {
  let d = 999;
  for (const o of onStage) if (o !== skip) d = Math.min(d, Math.hypot(o.x - x, (o.y - y) * 1.6));
  return d;
}

function spawn() {
  const sc = SCENES[S.scene];
  const a = pickAnimal(sc);
  const sand = sc.swim && isSand(a);
  const ok = s => !sc.swim || (s[3] === 's') === sand;
  let cand = sc.slots.map((s, i) => i).filter(i => ok(sc.slots[i]) && !onStage.some(o => o.slot === i));
  if (!cand.length) { // 滿了：同一區最早來的那隻開心地離開，讓位給新朋友
    const old = onStage.find(o => ok(sc.slots[o.slot]));
    if (!old) return;
    onStage.splice(onStage.indexOf(old), 1);
    old.el.classList.add('leave');
    setTimeout(() => old.el.remove(), 1300);
    cand = [old.slot];
  }
  // 選離其他動物最遠的位置，避免疊在一起
  cand.sort((i, j) => minDist(sc.slots[j][0], sc.slots[j][1]) - minDist(sc.slots[i][0], sc.slots[i][1]));
  const slot = cand[Math.random() < .7 ? 0 : Math.floor(Math.random() * cand.length)];
  const [sx, y, slotSz] = sc.slots[slot];
  const sz = slotSz * a[4];                 // 遠近 × 動物本身的大小
  const half = sz * 8.5;                    // 動物寬度的一半（％）
  const x = clamp(sx, edge + 4 + half, 96 - edge - half); // 大動物不要被畫面邊緣切掉

  const el = document.createElement('div');
  el.className = 'animal' + (sc.swim && !sand ? ' swim' : '');
  el.style.fontSize = `calc(var(--u) * ${(sz * 19).toFixed(1)})`;
  const dir = document.createElement('div'); dir.className = 'dir';
  const body = document.createElement('span'); body.className = 'body'; body.append(animalImg(a[0]));
  body.style.animationDelay = `0s, ${(.9 + Math.random()).toFixed(2)}s`;
  dir.append(body);
  const tag = document.createElement('span'); tag.className = 'tag'; tag.textContent = a[1];
  el.append(dir, tag);
  const rec = {el, dir, body, slot, id: a[0], x, y, sz, half, sand, swim: sc.swim && !sand, busy: false, right: false};
  place(rec, x, y, 0);
  face(rec, Math.random() < .4);
  $('#animals').append(el);
  setTimeout(() => tag.remove(), 3500);
  onStage.push(rec);

  today++; $('#todayN').textContent = String(today);
  const book = coll[S.scene] || (coll[S.scene] = {});
  const isNew = !book[a[0]];
  book[a[0]] = (book[a[0]] || 0) + 1;
  saveColl();
  if (isNew) toast(`新朋友！${a[1]} ${a[2] === 3 ? '（稀有！）' : ''}`);
  else if (a[2] === 3) toast(`哇，是稀有的${a[1]}！`);
}

// 隨機挑一隻動物：走幾步、游一段，或只是轉頭看看
function wander() {
  const idle = onStage.filter(o => !o.busy);
  if (!idle.length) return;
  const a = idle[Math.floor(Math.random() * idle.length)];
  if (Math.random() < .25) { face(a, !a.right); return; } // 轉頭看看
  let tx = 0, ty = a.y, tries = 0;
  do {
    const step = rand(6, 16) * (Math.random() < .5 ? -1 : 1);
    tx = clamp(a.x + step, edge + 4 + a.half, 96 - edge - a.half);
    if (a.swim) ty = clamp(a.y + rand(-7, 7), 32, 76);
    tries++;
  } while (minDist(tx, ty, a) < 7 + a.half && tries < 6);
  if (minDist(tx, ty, a) < 7 + a.half || Math.abs(tx - a.x) < 3) return;
  const secs = Math.abs(tx - a.x) / (a.swim ? 4 : 5) / Math.max(.7, a.sz);
  face(a, tx > a.x);
  a.busy = true;
  a.el.classList.add(a.swim ? 'gliding' : 'walking');
  place(a, tx, ty, secs);
  setTimeout(() => {
    a.busy = false;
    a.el.classList.remove('walking', 'gliding');
  }, secs * 1000);
}

function fleeOne() {
  if (!onStage.length) return;
  const i = Math.floor(Math.random() * onStage.length);
  const [a] = onStage.splice(i, 1);
  const right = a.x > 50; // 往比較近的那一邊逃跑
  face(a, right);
  a.el.classList.remove('walking', 'gliding');
  place(a, a.x, a.y, 0);
  a.el.classList.add('flee');
  setTimeout(() => a.el.remove(), 1150);
}

let toastT = 0;
function toast(t) {
  const el = $('#toast');
  el.textContent = t;
  el.classList.add('show');
  clearTimeout(toastT);
  toastT = setTimeout(() => el.classList.remove('show'), 2600);
}

/* ---------------- 家長設定（長按齒輪） ---------------- */
let holdT = 0;
const gear = $('#gear');
const holdStart = e => { e.preventDefault(); gear.classList.add('hold'); holdT = setTimeout(() => { gear.classList.remove('hold'); openParent(); }, 1200); };
const holdEnd = () => { clearTimeout(holdT); gear.classList.remove('hold'); };
gear.addEventListener('pointerdown', holdStart);
gear.addEventListener('pointerup', holdEnd);
gear.addEventListener('pointerleave', holdEnd);
gear.addEventListener('pointercancel', holdEnd);
gear.addEventListener('contextmenu', e => e.preventDefault());
gear.addEventListener('click', e => {
  if (!$('#parent').hidden) return;
  if (e.detail === 0) openParent(); else toast('請爸爸媽媽長按 ⚙︎');
});

function segInit(sel, key, after) {
  const box = $(sel);
  const paint = () => { for (const b of box.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.v === S[key])); };
  box.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    S[key] = b.dataset.v; saveS(); paint(); if (after) after();
  });
  paint();
}
segInit('#paceSeg', 'pace', () => { nextIn = Math.min(nextIn, nextInterval()); });
segInit('#modeSeg', 'mode', () => $('#stage').classList.toggle('pause', S.mode === 'pause'));

const goal = $('#goal');
goal.value = S.goal;
goal.addEventListener('input', () => { S.goal = Number(goal.value); saveS(); updateGoalLines(); });
const wake = $('#wake');
wake.checked = !!S.wake;
wake.addEventListener('change', () => { S.wake = wake.checked; saveS(); if (S.wake && running) lockScreen(); else unlockScreen(); });

function openParent() { goal.value = S.goal; updateGoalLines(); $('#parent').hidden = false; }
function closeParent() { $('#parent').hidden = true; resetArm = false; $('#resetBook').textContent = '清除圖鑑紀錄'; last = performance.now(); }
$('#parentClose').onclick = closeParent;
$('#toHome').onclick = endGame;
$('#toBook').onclick = () => { endGame(); openBook(); };

let resetArm = false;
$('#resetBook').onclick = () => {
  if (!resetArm) { resetArm = true; $('#resetBook').textContent = '確定要清除嗎？再按一次'; return; }
  coll = {}; saveColl(); resetArm = false; $('#resetBook').textContent = '已清除'; renderHome();
};

$('#calBtn').onclick = () => {
  if (!running || calibrating) return;
  calibrating = {samples: []};
  let n = 5;
  msg('🤫', '請保持平常的樣子', `${n}`, null);
  const iv = setInterval(() => {
    n--;
    if (n > 0) { $('#msgText').textContent = String(n); return; }
    clearInterval(iv);
    const s = calibrating.samples.slice().sort((a, b) => a - b);
    calibrating = null;
    if (!s.length) { closeMsg(); return; }
    const p90 = s[Math.floor(s.length * .9)];
    S.goal = Math.round(clamp(p90 + 14, 15, 92)); saveS();
    goal.value = S.goal; updateGoalLines();
    msg('👍', '校正好了', '界線已經設在比現在的環境聲再大一點的位置。\n覺得太嚴格或太寬鬆，可以再拉動滑桿微調。', '好');
  }, 1000);
};

/* ---------------- 訊息框 ---------------- */
function msg(icon, title, text, btn) {
  $('#msgIcon').textContent = icon;
  $('#msgTitle').textContent = title;
  $('#msgText').textContent = text;
  const b = $('#msgBtn'); b.hidden = !btn; b.textContent = btn || '';
  $('#msg').hidden = false;
}
function closeMsg() { $('#msg').hidden = true; }
$('#msgBtn').onclick = closeMsg;

function micError(e) {
  if (e && e.name === 'Insecure') {
    msg('🔒', '需要用 https 網址打開', '麥克風只能在安全連線（https）的網頁上使用。\n請用架好的網址開啟，或從主畫面上的圖示打開。', '知道了');
  } else if (e && (e.name === 'NotAllowedError' || e.name === 'SecurityError')) {
    msg('🎤', '需要麥克風權限', 'iPhone：設定 → App →Safari → 麥克風 → 改成「詢問」或「允許」，再回來按開始。\n\nAndroid（Chrome）：點網址列左邊的圖示 → 權限 → 麥克風 → 允許。\n\n遊戲只用來量音量大小，不會錄音。', '知道了');
  } else if (e && e.name === 'NotFoundError') {
    msg('🎤', '找不到麥克風', '這台裝置好像沒有可用的麥克風。', '知道了');
  } else {
    msg('😵', '麥克風打不開', '可能有別的 App 正在用麥克風（例如通話中）。關掉後再試一次。', '知道了');
  }
}

/* ---------------- 圖鑑 ---------------- */
let bookScene = S.scene;
function openBook() { bookScene = S.scene; renderBook(); show('book'); }
function renderBook() {
  const tabs = $('#bookTabs'); tabs.textContent = '';
  for (const [id, sc] of Object.entries(SCENES)) {
    const b = document.createElement('button');
    b.textContent = sc.name;
    b.setAttribute('aria-pressed', String(id === bookScene));
    b.onclick = () => { bookScene = id; renderBook(); };
    tabs.append(b);
  }
  const sc = SCENES[bookScene], book = coll[bookScene] || {};
  $('#bookSum').textContent = `找到 ${seenCount(bookScene)} / ${sc.animals.length} 種。★ 越多越難遇到。`;
  const g = $('#bookGrid'); g.textContent = '';
  for (const [id, name, r] of sc.animals) {
    const seen = !!book[id];
    const c = document.createElement('div'); c.className = 'cell' + (seen ? '' : ' unseen');
    const ee = document.createElement('div'); ee.className = 'e'; ee.append(animalImg(id));
    const nb = document.createElement('b'); nb.textContent = seen ? name : '？？？';
    const st = document.createElement('div'); st.className = 'stars'; st.textContent = STARS[r]; st.title = RLABEL[r];
    const sm = document.createElement('small'); sm.textContent = seen ? `見過 ${book[id]} 次` : '還沒遇到';
    c.append(ee, nb, st, sm);
    g.append(c);
  }
}
$('#bookBtn').onclick = openBook;
$('#bookClose').onclick = () => { renderHome(); show('home'); };

/* ---------------- 其他 ---------------- */
$('#startBtn').onclick = startGame;
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && running) {
    if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {});
    last = performance.now();
    lockScreen();
  }
});

if (DEMO) {
  const r = $('#simRange'), h = $('#simHold');
  r.addEventListener('input', () => { simLevel = Number(r.value); });
  const on = e => { e.preventDefault(); simHold = true; h.classList.add('on'); };
  const off = () => { simHold = false; h.classList.remove('on'); };
  h.addEventListener('pointerdown', on);
  for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) h.addEventListener(ev, off);
  h.addEventListener('contextmenu', e => e.preventDefault());
}
renderHome();
if (!DEMO && 'serviceWorker' in navigator && window.isSecureContext) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
}
