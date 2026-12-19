(function(){
var d = document.documentElement;
d.classList.add("wait");
function load(u){
return new Promise(function(done){
var i = new Image();
i.onload = function(){ (i.decode ? i.decode() : Promise.resolve()).then(done, done); };
i.onerror = done;
i.src = u;
});
}
var first = [
"https://lovelyy.app/static/img/letter/linen.webp?v=376b9c73",
"https://lovelyy.app/static/img/letterxmas/envelope.webp?v=18e00b07",
"https://lovelyy.app/static/img/letterxmas/seal.webp?v=b1fd70de"
].map(load);
if (document.fonts && document.fonts.load){
first.push(document.fonts.load('40px "Petit Formal Script"'), document.fonts.load('24px "Caveat"'),
document.fonts.load('40px "Great Vibes"'), document.fonts.load('500 40px "Cormorant Garamond"'));
}
var shown = false, shownDone;
window.letterShown = new Promise(function(r){ shownDone = r; });
function show(){ if (shown) return; shown = true; d.classList.remove("wait"); shownDone(); }
Promise.all(first).then(show, show);
setTimeout(show, 8000);
window.letterLace = window.letterShown.then(function(){ return Promise.all([
"https://lovelyy.app/static/img/letter/lace-full.webp?v=bd16b5be",
"https://lovelyy.app/static/img/letter/lace-top.webp?v=9437808a",
"https://lovelyy.app/static/img/letter/lace-tile.webp?v=a3cf08f7",
"https://lovelyy.app/static/img/letter/lace-bottom.webp?v=df22b6f1"
].map(load)); });
})();
