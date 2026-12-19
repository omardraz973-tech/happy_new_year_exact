// Main interactions: envelope, letter, photo stack, timer, timeline and replay.
(() => {
const $ = id => document.getElementById(id);
document.querySelectorAll('[dir="auto"]').forEach(el => {
const first = el.textContent.match(/[A-Za-z\u0600-\u06FF]/);
if (first && /[\u0600-\u06FF]/.test(first[0])) el.classList.add("rtl");
});
const wait = ms => new Promise(r => setTimeout(r, ms));
const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const isoDate = s => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ""); return m ? new Date(+m[1], m[2] - 1, +m[3]) : null; };
const pretty = d => `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;

// Secret word gate. This is a client-side page gate, not server-side security.
const passwordScreen = $("passwordScreen");
const passwordForm = $("passwordForm");
const secretWord = $("secretWord");
const passwordError = $("passwordError");
if (passwordForm) {
  passwordForm.addEventListener("submit", event => {
    event.preventDefault();
    if ((secretWord.value || "").trim().toLowerCase() === "love you basbosaa") {
      passwordScreen.classList.add("unlocking");
      passwordError.textContent = "";
      setTimeout(() => { passwordScreen.hidden = true; }, 450);
    } else {
      passwordError.textContent = "الكلمة مش صحيحة، جرب تاني ❤️";
      secretWord.value = "";
      secretWord.focus();
      passwordForm.classList.remove("wrong");
      void passwordForm.offsetWidth;
      passwordForm.classList.add("wrong");
    }
  });
}

window.letterBusyUntil = 0;
const busy = ms => { window.letterBusyUntil = Math.max(window.letterBusyUntil, performance.now() + ms); };
function show(n){
document.querySelectorAll(".scene").forEach(s => s.classList.toggle("on", s.id === "s" + n));
window.scrollTo(0, 0);
}

const music = (() => {
const none = {start(){}, playing: () => true};
let data;
try { data = JSON.parse($("songData").textContent); } catch (e) { return none; }
const SONGS = (data.urls || []).map((src, i) => ({src, name: (data.names || [])[i] || `Song ${i + 1}`}));
const a = $("song"), pl = $("player"), tog = $("plToggle");
if (!SONGS.length || !a) return none;
let i = 0, fade = 0, idle = 0;
a.loop = SONGS.length === 1;
if (SONGS.length < 2){ $("plPrev").hidden = $("plNext").hidden = true; }
function load(k){
i = (k + SONGS.length) % SONGS.length;
a.src = SONGS[i].src;
$("plName").textContent = SONGS[i].name;
$("plIdx").textContent = `${i + 1} / ${SONGS.length}`;
}
load(0);
let started = false;
(window.letterShown || Promise.resolve()).then(() => { if (!started){ a.preload = "auto"; a.load(); } });
const ui = () => pl.classList.toggle("playing", !a.paused);
a.addEventListener("play", ui); a.addEventListener("pause", ui);
a.addEventListener("ended", () => { if (SONGS.length > 1){ load(i + 1); a.play().catch(() => {}); } });
let broken = 0, dead = false;
a.addEventListener("error", () => {
if (!a.getAttribute("src")) return;
if (++broken >= SONGS.length){ dead = true; pl.hidden = true; return; }
load(i + 1);
if (started) a.play().catch(() => {});
});
a.addEventListener("playing", () => { broken = 0; });
function rampTo(target, ms){
cancelAnimationFrame(fade);
const from = a.volume, t0 = performance.now();
const step = now => {
const k = Math.min(1, Math.max(0, (now - t0) / ms));
a.volume = from + (target - from) * k;
if (k < 1) fade = requestAnimationFrame(step);
};
fade = requestAnimationFrame(step);
}
const open = () => { pl.classList.add("open"); tog.setAttribute("aria-expanded", "true"); };
const close = () => { pl.classList.remove("open"); tog.setAttribute("aria-expanded", "false"); };
const closeLater = ms => { clearTimeout(idle); idle = setTimeout(close, ms); };
function start(){
if (dead) return;
started = true;
a.volume = 0;
a.play().catch(() => {});
rampTo(.85, 3000);
pl.hidden = false;
setTimeout(() => { pl.classList.add("shown"); open(); closeLater(3500); }, 1200);
}
tog.addEventListener("click", () => {
if (pl.classList.contains("open")){ close(); return; }
open(); closeLater(6000);
});
$("plPlay").addEventListener("click", () => {
if (a.paused){ a.play().catch(() => {}); rampTo(.85, 500); } else a.pause();
closeLater(5000);
});
const skip = d => { load(i + d); a.volume = .85; a.play().catch(() => {}); closeLater(5000); };
$("plPrev").addEventListener("click", () => skip(-1));
$("plNext").addEventListener("click", () => skip(1));
document.addEventListener("pointerdown", e => { if (!pl.contains(e.target)) close(); });
return {start, playing: () => !a.paused};
})();

const env = $("env"), seal = $("seal");
let opening = false;
seal.addEventListener("click", () => {
if (opening) return;
if (!music.playing()) music.start();
openEnvelope();
});
async function openEnvelope(){
if (opening) return; opening = true;
busy(4500);
$("hint").hidden = true;
seal.classList.add("pressed");
await Promise.all([wait(160), window.letterLace ? Promise.race([window.letterLace, wait(3000)]) : null]);
seal.classList.remove("pressed");
env.classList.add("open");
await wait(450); env.classList.add("flap-behind");
await wait(500);
await $("envLetter").animate(
[{transform:"translateY(0)"},{transform:"translateY(-62%)"}],
{duration:1100, easing:"cubic-bezier(.3,.1,.25,1)", fill:"forwards"}).finished;
await wait(150);
toLetterScene();
}
async function toLetterScene(){
const from = $("envLetter").getBoundingClientRect();
document.querySelectorAll(".kicker,.sub").forEach(e => e.style.opacity = 0);
$("envWrap").style.transform = "translateY(60vh)";
$("envWrap").style.opacity = 0;
if (!$("letterText").children.length){ toMemories(); return; }
if (window.letterLace) await Promise.race([window.letterLace, wait(3000)]);
show(2);
if (fittedAt !== $("paper").getBoundingClientRect().width) fitLetter();
const paper = $("paper"), to = paper.getBoundingClientRect();
const s = from.width / to.width;
const dx = (from.left + from.width / 2) - (to.left + to.width / 2);
const dy = from.top - to.top;
await paper.animate([
{transform:`translate(${dx}px,${dy}px) scale(${s})`, transformOrigin:"50% 0"},
{transform:"none", transformOrigin:"50% 0"}
], {duration:900, easing:"cubic-bezier(.22,1,.36,1)"}).finished;
paper.classList.add("inked");
}

const IMG_W = 700, TILE_H = 223, TOP_INSET = 175, BOTTOM_INSET = 180, MIN_FS = 20;
let fittedAt = 0;
function fitLetter(){
const paper = $("paper"), box = $("letterText"), mid = $("pcMid");
const W = paper.getBoundingClientRect().width, k = W / IMG_W;
fittedAt = W;
box.style.top = (TOP_INSET * k) + "px";
box.style.bottom = (BOTTOM_INSET * k) + "px";
const fits = () => box.scrollHeight <= box.clientHeight + 1;
const maxFs = Math.max(MIN_FS, Math.min(34, W / 11.5));
mid.style.height = "0px";
const long = box.textContent.length > 1400;
box.style.fontSize = maxFs + "px";
if (!long && fits()) return;
box.style.fontSize = MIN_FS + "px";
if (fits()){
let lo = MIN_FS, hi = maxFs;
while (hi - lo > .5){
const midFs = (lo + hi) / 2;
box.style.fontSize = midFs + "px";
if (fits()) lo = midFs; else hi = midFs;
}
box.style.fontSize = lo + "px";
return;
}
const row = TILE_H * k;
let tiles = Math.ceil((box.scrollHeight - box.clientHeight) / row);
mid.style.height = (tiles * row) + "px";
while (!fits() && tiles < 120){ tiles++; mid.style.height = (tiles * row) + "px"; }
}
let refit = 0;
window.addEventListener("resize", () => {
clearTimeout(refit);
refit = setTimeout(() => {
if ($("s2").classList.contains("on") && fittedAt !== $("paper").getBoundingClientRect().width) fitLetter();
}, 150);
});
function prefit(){
if (!opening && $("letterText").children.length) fitLetter();
}
(window.letterShown || Promise.resolve())
.then(() => document.fonts ? document.fonts.ready : null)
.then(() => (window.requestIdleCallback || setTimeout)(prefit, {timeout:1500}));
function toMemories(){ show(3); revealMoments(); if (window.letterTick) window.letterTick(); }
$("toMemories").addEventListener("click", toMemories);

const stack = $("stack");
if (stack){
let cards = [...stack.querySelectorAll(".photo")];
let total = cards.length;
let order = 0, flips = 0;
const FRAME = 340 / 430;
const DPR = Math.min(2, window.devicePixelRatio || 1);
const coverRect = (sw, sh, W, H) => { const k = Math.max(W / sw, H / sh); return [(W - sw * k) / 2, (H - sh * k) / 2, sw * k, sh * k]; };
function paint(el, bm, W, H){
const sw = bm.width, sh = bm.height, r = sw / sh, wide = r > FRAME * 1.3 || r < FRAME * .6;
const c = document.createElement("canvas");
c.width = W; c.height = H; c.className = "main"; c.setAttribute("role", "img");
const g = c.getContext("2d");
if (!g) return false;
g.imageSmoothingQuality = "high";
if (wide){
const t = document.createElement("canvas"); t.width = 32; t.height = Math.round(32 / FRAME);
t.getContext("2d").drawImage(bm, ...coverRect(sw, sh, t.width, t.height));
g.drawImage(t, -W * .04, -H * .04, W * 1.08, H * 1.08);
g.fillStyle = "rgba(0,0,0,.45)"; g.fillRect(0, 0, W, H);
const k = Math.min(W / sw, H / sh), dw = sw * k, dh = sh * k, x = (W - dw) / 2, y = (H - dh) / 2;
for (let i = 4; i >= 1; i--){
const p = i * 3 * DPR;
g.fillStyle = `rgba(0,0,0,${.09 + (4 - i) * .03})`;
g.fillRect(x - p * .6, y + p * .4, dw + p * 1.2, dh + p);
}
g.drawImage(bm, x, y, dw, dh);
} else {
g.drawImage(bm, ...coverRect(sw, sh, W, H));
}
el.insertBefore(c, el.querySelector("img"));
return true;
}
const quiet = async () => { while (performance.now() < window.letterBusyUntil) await new Promise(r => setTimeout(r, 200)); };
let decoder = null, decodeSeq = 0;
const decoding = new Map();
const dropDecoder = () => { decoder = false; decoding.forEach(d => d.reject(new Error("worker"))); decoding.clear(); };
function workerDecode(blob, width){
return new Promise((resolve, reject) => {
try {
if (decoder === null){
decoder = new Worker(stack.dataset.worker);
decoder.onmessage = e => {
const d = decoding.get(e.data.id);
if (!d) return;
decoding.delete(e.data.id);
if (e.data.bm) d.resolve(e.data.bm); else d.reject(new Error("decode"));
};
decoder.onerror = dropDecoder;
}
if (!decoder) throw new Error("no worker");
const id = ++decodeSeq;
decoding.set(id, {resolve, reject});
decoder.postMessage({id, blob, width});
} catch (e) { dropDecoder(); reject(e); }
});
}
const decode = (blob, width) => workerDecode(blob, width).catch(async () => {
await quiet();
const bm = await createImageBitmap(blob, {resizeWidth: width, resizeQuality: "high"});
await quiet();
return bm;
});
async function loadPhoto(el){
const img = el.querySelector("img"), url = img.dataset.src;
img.removeAttribute("data-src");
const box = stack.getBoundingClientRect();
const W = Math.round((box.width || 300) * DPR), H = Math.round((box.height || 380) * DPR);
try {
const res = await fetch(url, {mode: "cors", credentials: "omit"});
if (!res.ok) throw new Error(res.status);
const blob = await res.blob();
const bm = await decode(blob, Math.ceil(W * 1.31));
const ok = el.isConnected && paint(el, bm, W, H);
bm.close();
if (ok){ img.remove(); return; }
} catch (e) {   }
if (!el.isConnected) return;
img.addEventListener("load", () => {
const r = img.naturalWidth / img.naturalHeight;
el.classList.toggle("fit", r > FRAME * 1.3 || r < FRAME * .6);
}, {once: true});
img.src = url;
}
const loadQueue = []; let loading = 0, firstIn = false;
function pumpLoad(){
while (loading < (firstIn ? 3 : 1) && loadQueue.length){
loading++;
loadPhoto(loadQueue.shift()).catch(() => {}).finally(() => { loading--; firstIn = true; pumpLoad(); });
}
}
const want = el => { if (el._asked) return; el._asked = true; loadQueue.push(el); pumpLoad(); };
function wireCard(el, i){
el._rot = (i % 2 ? 1 : -1) * (2 + (i * 7 % 5));
const img = el.querySelector("img");
img.addEventListener("error", () => {
const k = cards.indexOf(el);
if (k < 0) return;
cards.splice(k, 1); el.remove(); total = cards.length;
if (!total){
  stack.innerHTML = '<p class="empty-gallery">ضيف صوركم داخل فولدر images بالأسماء من photo-01.jpeg إلى photo16.jpeg ❤️</p>';
  const cnt = $("count"); if (cnt) cnt.hidden = true;
  const tip = stack.parentNode.querySelector(".tip"); if (tip) tip.hidden = true;
  return;
}
if (order >= total) order = 0;
if (total < 2){ const cnt = $("count"); if (cnt) cnt.hidden = true; const tip = stack.parentNode.querySelector(".tip"); if (tip) tip.hidden = true; }
layout();
});
}
cards.forEach(wireCard);
let photosOn = false;
const restTransform = (el, depth) => {
if (depth === 0) return `translate(0px,0px) rotate(${el._rot * .35}deg) scale(1)`;
const d = Math.min(depth, 3);
return `translate(${d * (el._rot > 0 ? 5 : -5)}px,${d * 7}px) rotate(${el._rot}deg) scale(${1 - d * .03})`;
};
const SEEN = 4;
const AHEAD = 7;
const place = (el, depth, skip) => {
if (el === skip) return;
el.classList.toggle("deep", depth >= SEEN);
if (depth >= SEEN) return;
el.style.setProperty("--shade", depth * .09);
el.style.zIndex = 10 - depth;
el.style.transform = restTransform(el, depth);
};
const layout = (skip, all) => {
const n = all ? total : Math.min(total, SEEN + 1);
for (let depth = 0; depth < n; depth++) place(cards[depth], depth, skip);
if (photosOn) for (let depth = 0; depth < Math.min(total, AHEAD); depth++) want(cards[depth]);
if ($("count")) $("count").textContent = total ? `${order + 1} / ${total}` : "0 / 0";
};

// Let the visitor choose local photos. The selected photos replace the sample gallery.
const photoPicker = $("photoPicker");
let localPhotoUrls = [];
if (photoPicker){
photoPicker.addEventListener("change", () => {
const files = [...(photoPicker.files || [])].filter(file => file.type.startsWith("image/"));
if (!files.length) return;
// Release URLs from a previous selection to avoid keeping large images in memory.
localPhotoUrls.forEach(url => URL.revokeObjectURL(url));
localPhotoUrls = files.map(file => URL.createObjectURL(file));
const localUrls = localPhotoUrls;
stack.replaceChildren();
cards = files.map((file, i) => {
const card = document.createElement("div");
card.className = "photo";
const img = document.createElement("img");
img.alt = file.name;
img.decoding = "async";
img.draggable = false;
img.dataset.src = localUrls[i];
card.appendChild(img);
stack.appendChild(card);
return card;
});
total = cards.length;
order = 0;
flips = 0;
cards.forEach(wireCard);
const memories = stack.closest(".memories");
if (memories) memories.hidden = false;
const count = $("count"), tip = stack.parentNode.querySelector(".tip");
if (count) count.hidden = total < 2;
if (tip) tip.hidden = total < 2;
photosOn = true;
layout(null, true);
for (let i = 0; i < Math.min(total, AHEAD); i++) want(cards[i]);
});
}
const sendToBack = (dir, fromTransform) => {
busy(700);
const el = cards.shift(); cards.push(el);
order = (order + 1) % total;
const end = restTransform(el, total - 1);
const start = fromTransform || el.style.transform;
const out = `translate(${dir * 72}%,-5%) rotate(${dir * 13}deg) scale(1)`;
el.getAnimations().forEach(a => a.cancel());
el.classList.remove("dragging");
el.style.transition = "none";
el.style.transform = end; el.style.zIndex = 20;
layout(el);
const DUR = 520;
clearTimeout(el._swap);
el._swap = setTimeout(() => { el.style.zIndex = 0; }, DUR * .4);
el.animate([
{transform:start, easing:"cubic-bezier(.2,.7,.3,1)"},
{transform:out,   offset:.4, easing:"cubic-bezier(.4,0,.2,1)"},
{transform:end}
], {duration:DUR}).finished.then(() => {
clearTimeout(el._swap); el.style.zIndex = 0;
el.style.transition = "";
if (cards.indexOf(el) >= SEEN) el.classList.add("deep");
}).catch(() => {});
};
layout(null, true);
(window.letterLace || window.letterShown || Promise.resolve()).then(() => { photosOn = true; layout(); });
stack.addEventListener("touchend", e => { if (e.cancelable) e.preventDefault(); }, {passive: false});
stack.addEventListener("gesturestart", e => e.preventDefault());
stack.addEventListener("dblclick", e => e.preventDefault());
if (total > 1){
let drag = null;
stack.addEventListener("pointerdown", e => {
const el = cards[0];
el.getAnimations().forEach(a => a.cancel());
drag = {x:e.clientX, y:e.clientY, t:performance.now(), el, moved:false, dx:0, dy:0};
el.classList.add("dragging");
stack.setPointerCapture(e.pointerId);
});
let moveFrame = 0;
stack.addEventListener("pointermove", e => {
if (!drag) return;
const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
if (Math.abs(dx) + Math.abs(dy) > 6) drag.moved = true;
drag.dx = dx; drag.dy = dy;
if (moveFrame) return;
moveFrame = requestAnimationFrame(() => {
moveFrame = 0;
if (drag) drag.el.style.transform = `translate(${drag.dx}px,${drag.dy * .3}px) rotate(${drag.dx / 16}deg) scale(1)`;
});
});
const end = () => {
if (!drag) return;
cancelAnimationFrame(moveFrame); moveFrame = 0;
const {el, dx, dy, moved, t} = drag; drag = null;
if (moved) el.style.transform = `translate(${dx}px,${dy * .3}px) rotate(${dx / 16}deg) scale(1)`;
const fast = Math.abs(dx) / Math.max(1, performance.now() - t) > .5;
if (!moved) sendToBack(flips++ % 2 ? -1 : 1);
else if (Math.abs(dx) > 60 || (fast && Math.abs(dx) > 20)) sendToBack(Math.sign(dx), el.style.transform);
else { el.classList.remove("dragging"); layout(); }
};
stack.addEventListener("pointerup", end);
stack.addEventListener("pointercancel", end);
}
}

const since = $("together") && isoDate($("together").dataset.start);
if (since){
$("since").textContent = `since ${pretty(since)}`;
const setNum = (id, v) => {
if (!$("s3").classList.contains("on")) return;
const el = $(id), txt = String(v);
if (el.textContent === txt) return;
el.textContent = txt;
el.animate([{opacity:.25, transform:"translateY(-6px)"}, {opacity:1, transform:"none"}],
{duration:450, easing:"cubic-bezier(.22,1,.36,1)"});
};
const tick = () => {
const diff = Math.max(0, Date.now() - since.getTime());
setNum("cDays", Math.floor(diff / 864e5));
setNum("cHours", Math.floor(diff / 36e5) % 24);
setNum("cMins", Math.floor(diff / 6e4) % 60);
setNum("cSecs", Math.floor(diff / 1e3) % 60);
};
window.letterTick = tick;
setInterval(tick, 1000);
} else if ($("together")) $("together").hidden = true;

const notes = [...document.querySelectorAll(".m")];
notes.forEach((li, i) => {
li.querySelector(".m-card").style.setProperty("--tilt", (i % 2 ? .7 : -.6) + "deg");
const d = li.querySelector(".m-date");
if (d){ const parsed = isoDate(d.dataset.date); if (parsed) d.textContent = pretty(parsed); }
});
function splitWords(li){
const textEl = li.querySelector(".m-text"), words = textEl.textContent.trim().split(/\s+/);
textEl.textContent = "";
words.forEach((w, j) => {
const sp = document.createElement("span");
sp.className = "w"; sp.textContent = w; sp.style.transitionDelay = (.25 + j * .06) + "s";
textEl.append(sp, j < words.length - 1 ? " " : "");
});
const d = li.querySelector(".m-date");
if (d) d.style.transitionDelay = (.35 + words.length * .06) + "s";
}
let io = null;
function revealMoments(){
if (io || !notes.length) return;
if (!("IntersectionObserver" in window)){ notes.forEach(li => li.classList.add("in")); return; }
io = new IntersectionObserver(es => es.forEach(e => {
if (!e.isIntersecting) return;
const li = e.target;
io.unobserve(li);
splitWords(li);
requestAnimationFrame(() => requestAnimationFrame(() => li.classList.add("in")));
}), {threshold:.35});
notes.forEach(li => io.observe(li));
}

$("replay").addEventListener("click", async () => {
busy(3500);
window.scrollTo({top:0, behavior:"smooth"});
await wait(450);
show(1);
opening = true;
$("hint").hidden = true;
$("paper").classList.remove("inked");
env.className = "env open flap-behind";
const wrap = $("envWrap");
wrap.style.transition = "none"; wrap.style.transform = "translateY(40px)"; wrap.style.opacity = 0;
void wrap.offsetWidth;
wrap.style.transition = ""; wrap.style.transform = ""; wrap.style.opacity = "";
document.querySelectorAll(".kicker,.sub").forEach(e => e.style.opacity = "");
const letter = $("envLetter");
letter.getAnimations().forEach(x => x.cancel());
await wait(500);
await letter.animate([{transform:"translateY(-62%)"},{transform:"translateY(0)"}],
{duration:1000, easing:"cubic-bezier(.45,0,.25,1)", fill:"forwards"}).finished;
env.classList.remove("open");
await wait(450); env.classList.remove("flap-behind");
await wait(500);
letter.getAnimations().forEach(x => x.cancel());
$("hint").hidden = false;
opening = false;
});
})();
