// 게임을 노드 안에서 돌리는 틀: jsdom + 진짜 캔버스
const { JSDOM } = require("jsdom"), C = require("@napi-rs/canvas"), fs = require("fs"), path = require("path");
module.exports = async function (root, o) {
  o = o || {}; const W = o.w || 940, H = o.h || 430;
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const scripts = [...html.matchAll(/<script src="([^"?]+)/g)].map(m => m[1]);
  const dom = new JSDOM(html.replace(/<script[^>]*><\/script>/g, ""), { url: "https://x.test/" + (o.q || ""), runScripts: "outside-only", pretendToBeVisual: false });
  const w = dom.window, d = w.document; let now = 0, raf = [], timers = [], tid = 1;
  const errs = []; w.addEventListener("error", e => errs.push(e.error || e.message));
  w.setTimeout = (f, ms) => { timers.push({ id: tid, at: now + (ms || 0), f }); return tid++; }; w.clearTimeout = id => { timers = timers.filter(t => t.id !== id); };
  w.requestAnimationFrame = f => { raf.push(f); return 1; };
  w.eval('Date').now = () => now + 1e6;
  const CV = w.HTMLCanvasElement.prototype, real = new WeakMap();
  const rc = el => { let c = real.get(el); if (c && (c.width !== el.width || c.height !== el.height)) { c.width = el.width; c.height = el.height; } if (!c) { c = C.createCanvas(el.width || 1, el.height || 1); const g = c.getContext("2d"), di = g.drawImage.bind(g); g.drawImage = (im, ...a) => { im = im && im._img ? im._img : im instanceof w.HTMLCanvasElement ? rc(im) : im; return di(im, ...a); }; c._g = g; real.set(el, c); } return c; };
  CV.getContext = function () { return rc(this)._g; };

  // 진짜 브라우저처럼 까다로운 가짜 붓: 음수 반지름, 숫자 아닌 값, 빈 캔버스에 오류를 내요
  const chk=(n,a)=>{a.forEach((v,i)=>{if(typeof v!=="number"&&v!=null&&n!=="roundRect")throw new TypeError(n+" 인자 "+i+" "+v);});};
  const bad=(n,m)=>{const e=new Error(n+": "+m);e.name="IndexSizeError";throw e;};
  const grad=()=>({addColorStop(o,c){if(!(o>=0&&o<=1))bad("addColorStop",o);if(typeof c!=="string"||/NaN|undefined|null/.test(c)||/^$/.test(c))throw new SyntaxError("addColorStop 색 "+c);}});
  const mkctx=el=>{const st={canvas:el,globalAlpha:1,font:"10px x",lineWidth:1,_m:[1,0,0,1,0,0]},M={
    arc(x,y,r){if(r<0)bad("arc","반지름 "+r);},ellipse(x,y,a,b){if(a<0||b<0)bad("ellipse","반지름 "+a+","+b);},arcTo(a,b,c,d,r){if(r<0)bad("arcTo",r);},
    createRadialGradient(...a){a.forEach(v=>{if(!Number.isFinite(v))throw new TypeError("createRadialGradient "+a)});if(a[2]<0||a[5]<0)bad("createRadialGradient",a.join());return grad();},
    createLinearGradient(...a){a.forEach(v=>{if(!Number.isFinite(v))throw new TypeError("createLinearGradient "+a)});return grad();},createConicGradient(){return grad()},
    createPattern(im){if(!im)throw new TypeError("createPattern");return {setTransform(){}}},measureText(t){return {width:String(t).length*8,actualBoundingBoxAscent:8,actualBoundingBoxDescent:2,actualBoundingBoxLeft:0,actualBoundingBoxRight:8}},
    drawImage(im,...a){if(!im)throw new TypeError("drawImage 그림 없음");if(im instanceof w.HTMLCanvasElement&&(im.width===0||im.height===0)){const e=new Error("drawImage 빈 캔버스");e.name="InvalidStateError";throw e;}},
    getImageData(x,y,W,H){if(!W||!H)bad("getImageData","0");return {width:W,height:H,data:new Uint8ClampedArray(W*H*4)}},createImageData(W,H){return {width:W,height:H,data:new Uint8ClampedArray(W*H*4)}},
    roundRect(x,y,W,H,r){const l=Array.isArray(r)?r:[r==null?0:r];l.forEach(q=>{if(typeof q==="number"&&q<0)throw new RangeError("roundRect "+q)});},getLineDash(){return []},setLineDash(l){l.forEach(v=>{if(!(v>=0))0})},isPointInPath(){return false},getTransform(){return new C.DOMMatrix(st._m)},
    save(){stk.push([st._m,st.globalAlpha])},restore(){if(stk.length)[st._m,st.globalAlpha]=stk.pop()},translate(x,y){mul(1,0,0,1,x,y)},scale(x,y){mul(x,0,0,y,0,0)},rotate(a){mul(Math.cos(a),Math.sin(a),-Math.sin(a),Math.cos(a),0,0)},transform(...a){mul(...a)},setTransform(a,b,c,d,e,f){st._m=typeof a==="object"?[a.a,a.b,a.c,a.d,a.e,a.f]:a==null?[1,0,0,1,0,0]:[a,b,c,d,e,f]},resetTransform(){st._m=[1,0,0,1,0,0]}};
    const stk=[],mul=(a,b,c,d,e,f)=>{const m=st._m;st._m=[m[0]*a+m[2]*b,m[1]*a+m[3]*b,m[0]*c+m[2]*d,m[1]*c+m[3]*d,m[0]*e+m[2]*f+m[4],m[1]*e+m[3]*f+m[5]]};
    return new Proxy(st,{get(t,k){if(k in M)return M[k];if(k in t)return t[k];return t[k]=function(){}},set(t,k,v){t[k]=v;return true}});};
  if(o.fake)CV.getContext=function(){return this._cx||(this._cx=mkctx(this));};
  w.Image = class { set src(s) { this._s = s; const f = path.join(root, s.split("?")[0]); if (!fs.existsSync(f)) { w.setTimeout(() => this.onerror && this.onerror(), 1); return; } C.loadImage(f).then(i => { this._img = i; this.width = i.width; this.height = i.height; this.naturalWidth = i.width; this.complete = true; pend.push(() => this.onload && this.onload()); }); } get src() { return this._s; } };
  const pend = []; ["width","height"].forEach(k => { const D = Object.getOwnPropertyDescriptor(CV, k); Object.defineProperty(CV, k, { get: D.get, set(v) { D.set.call(this, v); if (real.has(this)) rc(this); } }); });
  w.DOMMatrix=C.DOMMatrix;w.DOMPoint=C.DOMPoint;w.matchMedia = q => ({ matches: /coarse/.test(q) ? o.touch !== false : false, addEventListener() {} });
  Object.defineProperty(w, "innerWidth", { value: W }); Object.defineProperty(w, "innerHeight", { value: H }); Object.defineProperty(w, "devicePixelRatio", { value: o.dpr || 1 });
  Object.defineProperty(w.HTMLElement.prototype, "clientWidth", { get() { return this.id === "viewport" ? W : 100; } }); Object.defineProperty(w.HTMLElement.prototype, "clientHeight", { get() { return this.id === "viewport" ? H : 40; } });
  Object.defineProperty(w.HTMLElement.prototype, "offsetWidth", { get() { return this.id === "panel" ? (w.GB.layout.safe().pw || 340) : 120; } }); Object.defineProperty(w.HTMLElement.prototype, "offsetHeight", { get() { return 44; } });
  Object.defineProperty(w, "screen", { value: { width: W, height: H } });
  w.Element.prototype.setPointerCapture = () => {}; if (!w.fetch) w.fetch = () => new Promise(() => {}); if (!w.URL.createObjectURL) w.URL.createObjectURL = () => "";
  if (o.save) w.localStorage.setItem("galaxyBowl.save.v0", JSON.stringify(o.save));
  scripts.forEach(s => { try { w.eval(fs.readFileSync(path.join(root, s), "utf8") + "\n//# sourceURL=" + s); } catch (e) { errs.push(s + ": " + e.stack); } });

  const T = {
    w, d, GB: w.GB, errs, get now() { return now; },
    step(ms) { const end = now + ms; while (now < end) { now += (o.ms || 1000 / 60); const due = timers.filter(t => t.at <= now); timers = timers.filter(t => t.at > now); due.forEach(t => { try { t.f(); } catch (e) { errs.push(e.stack); } }); while (pend.length) pend.shift()(); const r = raf; raf = []; r.forEach(f => { try { f(now); } catch (e) { errs.push(e.stack); } }); } },
    async load(ms) { for (let i = 0; i < 12; i++) { await new Promise(r => setTimeout(r, ms || 40)); T.step(50); } },
    shot(f) { const c = real.get(d.getElementById("stage")); fs.writeFileSync(f, c.toBuffer("image/png")); },
    // 무대 위 손가락. x, y는 게임 화면 좌표(장면 영역 기준)
    ptr(ty, x, y, id) { const r = w.GB.stage.region(), S = w.GB.layout.safe(); let ax = x + r.x, ay = y + r.y, cx, cy; if (S.rot) { cx = (S.vw + S.H) / 2 - ay; cy = ax + (S.vh - S.W) / 2; } else { cx = ax + S.x; cy = ay + S.y; }
      const e = new w.MouseEvent("pointer" + ty, { clientX: cx, clientY: cy, bubbles: true, cancelable: true, buttons: ty === "up" ? 0 : 1 }); Object.defineProperty(e, "pointerId", { value: id || 1 }); Object.defineProperty(e, "pointerType", { value: "touch" }); Object.defineProperty(e, "isPrimary", { value: (id || 1) === 1 }); d.getElementById("stage").dispatchEvent(e); },
    // iOS처럼 단추 누르기: 누를 때와 뗄 때 같은 단추가 살아 있어야 click
    tap(el, ms) { const mk = t => { const e = new w.MouseEvent(t, { bubbles: true, cancelable: true }); Object.defineProperty(e, "pointerId", { value: 1 }); Object.defineProperty(e, "pointerType", { value: "touch" }); return e; }; if (el.hasAttribute("disabled")) return "disabled"; el.dispatchEvent(mk("pointerdown")); T.step(ms || 110); if (!d.contains(el)) { d.body.dispatchEvent(mk("pointerup")); return "lost"; } el.dispatchEvent(mk("pointerup")); el.click(); return "ok"; },
  };
  w.dispatchEvent(new w.Event("DOMContentLoaded")); { const stop = e => e.stopImmediatePropagation(); w.addEventListener("DOMContentLoaded", stop, true); d.addEventListener("DOMContentLoaded", stop, true); } T.step(300); return T;
};
