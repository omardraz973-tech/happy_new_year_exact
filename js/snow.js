// Snow and final layout initialization.
(() => {
const pr = document.querySelector(".print");
const fit = () => {
if (!pr) return;
let f = 1; pr.style.setProperty("--fit", f);
while (pr.scrollHeight > pr.clientHeight + 1 && f > .55) { f -= .05; pr.style.setProperty("--fit", f.toFixed(2)); }
};
fit();
if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
window.addEventListener("resize", fit);
if (!window.XM) return;
XM.snow(document.getElementById("snowl"), { zIndex: 1 });
let seed = 41;
const cap = el => { if (el) XM.snowCap(el, seed += 7).className = "xcap"; };
cap(document.getElementById("env"));
document.querySelectorAll(".m-card").forEach(cap);
})();
