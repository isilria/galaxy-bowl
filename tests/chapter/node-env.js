// 브라우저 없이 노드에서 진짜 게임 규칙만 돌리는 틀 (화면은 가짜). 따로 설치할 것 없음
//   const GB = require("./node-env")(뿌리 폴더)
const fs = require("fs"), path = require("path"), vm = require("vm");
module.exports = function (root, seed) {
  const nop = function () {}, store = {};
  const any = () => new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : k === "length" ? 0 : k === "width" ? 10 : any1, set: () => true, apply: () => any1, construct: () => any1 }); const any1 = any();
  const el = () => { const n = { style: {}, dataset: {}, childNodes: [], children: [], classList: { add: nop, remove: nop, toggle: nop, contains: () => false }, appendChild(c) { this.childNodes.push(c); return c; }, setAttribute: nop, getAttribute: () => null, removeAttribute: nop, addEventListener: nop, removeEventListener: nop, remove: nop, querySelector: () => null, querySelectorAll: () => [], getContext: () => any1, getBoundingClientRect: () => ({ left: 0, top: 0, width: 844, height: 390 }), contains: () => false, clientWidth: 844, clientHeight: 390, offsetWidth: 100, offsetHeight: 40, innerHTML: "", textContent: "" }; return n; };
  let box = null; const ids = {};
  const document = { getElementById: i => ids[i] = ids[i] || el(), createElement: el, createTextNode: t => ({ text: t }), querySelector: () => null, querySelectorAll: q => /balloon/.test(q) && box ? box : [], addEventListener: nop, body: el(), documentElement: el(), head: el(), fonts: { load: () => Promise.resolve(), ready: Promise.resolve() } };
  const localStorage = { getItem: k => k in store ? store[k] : null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
  const M = Object.create(Math, Object.getOwnPropertyDescriptors(Math)); if (seed) { let a = seed >>> 0; M.random = () => { a = a + 0x6D2B79F5 | 0; let t = M.imul(a ^ a >>> 15, 1 | a); t = t + M.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const w = { history: { state: null, pushState: nop, replaceState: nop, back: nop }, document, localStorage, console, Math: M, navigator: { userAgent: "", vibrate: nop }, location: { search: "", href: "https://x.test/", hash: "" }, addEventListener: nop, removeEventListener: nop, matchMedia: () => ({ matches: false, addEventListener: nop, addListener: nop }), requestAnimationFrame: () => 0, setTimeout: () => 0, clearTimeout: nop, setInterval: () => 0, clearInterval: nop, innerWidth: 844, innerHeight: 390, devicePixelRatio: 1, screen: { width: 844, height: 390 }, performance: { now: () => 0 }, Image: function () {}, Audio: function () { return any1; }, URLSearchParams, getComputedStyle: () => ({ getPropertyValue: () => "0" }), fetch: () => new Promise(nop), Path2D: function () { return any1; } };
  w.window = w; w.self = w; vm.createContext(w);
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  for (const m of html.matchAll(/<script src="([^"?]+)/g)) if (!/main\.js$/.test(m[1])) vm.runInContext(fs.readFileSync(path.join(root, m[1]), "utf8"), w, { filename: m[1] });
  const GB = w.GB; GB.sfx.play = GB.sfx.hum = nop; GB.ui.toast = nop; GB.go = nop; GB.layout.refreshHud = nop; GB.stage.requestDraw = GB.stage.refit = nop; GB.ui.setPanel = GB.ui.setOverlay = nop; GB.scenes.shop.panel = GB.scenes.settle.panel = nop;
  GB.layout.safe = () => ({ l: 0, r: 0, t: 0, b: 0, u: 1, W: 844, H: 390, tlx: 0 });
  GB.ui.balloon = o => { const L = o.buttons || []; box = L.map(b => ({ textContent: b.label, click() { box = null; b.onClick && b.onClick({ close: nop }); } })); return { close: nop }; }; GB.ui.closeAll = () => { box = null; };
  w.run = src => vm.runInContext(src, w); return w;
};
