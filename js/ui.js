/* 화면 조각: 버튼, 풍선창, 짧은 알림 */
GB.ui = (function () {
  function el(tag, attrs, children) {
    var n = document.createElement(tag);
    attrs = attrs || {};
    for (var k in attrs) {
      if (k === "class") n.className = attrs[k];
      else if (k === "html") n.innerHTML = attrs[k];
      else if (k === "text") n.textContent = attrs[k];
      else if (k.indexOf("on") === 0) n.addEventListener(k.slice(2), attrs[k]);
      else n.setAttribute(k, attrs[k]);
    }
    (children || []).forEach(function (c) { if (c != null) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return n;
  }

  function button(label, onClick, cls, sub) {
    var b = el("button", { class: "btn " + (cls || ""), type: "button" }, [label]);
    if (sub) b.appendChild(el("span", { class: "sub", text: sub }));
    b.addEventListener("click", function (e) { e.stopPropagation(); onClick && onClick(e); });
    return b;
  }

  function choice(icon, title, desc, onClick) {
    return el("button", { class: "choice", type: "button", onclick: onClick }, [
      el("span", { class: "ico", text: icon }),
      el("span", {}, [el("div", { class: "t", text: title }), el("div", { class: "d", text: desc })]),
    ]);
  }

  // 오른쪽 조작 판 내용 바꾸기 (빈 목록이면 판이 사라져요)
  function setPanel(nodes) {
    var p = document.getElementById("panel");
    p.innerHTML = "";
    nodes.forEach(function (n) { if (n) p.appendChild(n); });
    p.scrollTop = 0;
    document.getElementById("app").classList.toggle("no-panel", !p.childNodes.length);
    if (GB.stage) GB.stage.refit();
  }
  // 화면 위에 떠 있는 단추들 (영업·전투·낮). 옆 판과 같이 쓰지 않아요
  function setOverlay(nodes) {
    var o = document.getElementById("ui"); o.innerHTML = "";
    (nodes || []).forEach(function (n) { if (n) o.appendChild(n); });
  }
  // 동그란 단추: rb("ship", "원정 나가기", fn, "big or")
  function rb(icon, label, fn, cls, iconSize) {
    var b = el("button", { type: "button", class: "rb " + (cls || "") }, [icon ? (typeof icon === "string" ? GB.icon(icon, iconSize || (/big/.test(cls) ? 44 : 28)) : icon) : null, label ? el("span", { text: label }) : null]);
    b.addEventListener("click", function (e) { e.stopPropagation(); fn && fn(e); });
    return b;
  }
  // 오른쪽 위 설정·지점장 단추 (떠 있는 화면용)
  function utils(guide, more) {
    return el("div", { class: "util" }, [rb("gear", "", function () { GB.layout.openSettings(); }, "sq", 27), guide ? GB.guide.button() : null, more || null]);
  }

  function title(t) { return el("div", { class: "panel-title", text: t }); }
  function text(t) { return el("div", { class: "panel-text", text: t }); }
  function row(children) { return el("div", { class: "panel-row" }, children); }
  function stack(children) { return el("div", { class: "panel-stack" }, children); }

  /* 풍선창: 프로그램 창 안에서만 스르륵 나타남
     opt = { title, text|html, buttons:[{label, cls, onClick}], noBar: 아래에 자기 단추가 있어서 '닫기'를 안 붙임, dim:true, closable:true, onClose,
             cls: 모양 이름, spot: {x,y,w,h} 이 자리만 밝게 두고 풍선 꼬리를 붙임 (앱 화면 기준 px) } */
  var open = [];
  function balloon(opt) {
    var layer = document.getElementById("balloon-layer");
    var dim = opt.dim === false ? null : el("div", { class: "balloon-dim" });
    var box = el("div", { class: "balloon" + (opt.cls ? " " + opt.cls : ""), role: "dialog" });
    if (dim && opt.spot) { dim.classList.add("spot"); dim.appendChild(el("i", { style: "left:" + opt.spot.x + "px;top:" + opt.spot.y + "px;width:" + opt.spot.w + "px;height:" + opt.spot.h + "px" })); }
    var api = { close: close };
    if (opt.title) box.appendChild(el("div", { class: "b-title", text: opt.title }));
    if (opt.html || opt.text) box.appendChild(el("div", { class: "b-text", html: opt.html || "", text: opt.html ? undefined : opt.text }));
    if (opt.content) box.appendChild(opt.content);
    var closed = false;      // 닫히는 0.26초 동안 또 눌려도 두 번 하지 않게 (급전이 두 번 들어오던 것)
    var btns = opt.buttons || [{ label: "알겠어요", cls: "primary" }];
    if (!btns.length && opt.closable !== false && !opt.noBar) btns = [{ label: "닫기" }];      // 닫기는 엄지가 닿는 아래쪽에도
    if (btns.length) {
      var bar = el("div", { class: "b-buttons" });
      btns.forEach(function (b) {
        bar.appendChild(button(b.label, function () { if (closed) return; if (b.keepOpen) { b.onClick && b.onClick(api); return; } close(); b.onClick && b.onClick(api); }, b.cls));
      });
      box.appendChild(bar);
    }
    if (opt.closable !== false) {
      box.appendChild(el("button", { class: "b-close", type: "button", "aria-label": "닫기", text: "✕", onclick: function () { close(); } }));
      var born = Date.now(); if (dim) dim.addEventListener("click", function () { if (Date.now() - born > (opt.hold || 0)) close(); });      // hold: 꾹 눌러 연 창은 손을 떼는 것에 닫히지 않게
    }
    if (dim) layer.appendChild(dim);
    layer.appendChild(box); if (GB.sfx) GB.sfx.soft("open", 3);
    if (opt.spot) placeBy(layer, box, opt.spot);
    requestAnimationFrame(function () { requestAnimationFrame(function () { box.classList.add("show"); dim && dim.classList.add("show"); }); });
    function close() {
      if (closed) return; closed = true; if (GB.sfx) GB.sfx.soft("close", 2);
      box.classList.remove("show"); box.classList.add("hide");
      if (dim) dim.classList.remove("show");
      setTimeout(function () { box.remove(); dim && dim.remove(); }, 260);
      open = open.filter(function (x) { return x !== api; });
      opt.onClose && opt.onClose();
    }
    open.push(api);
    return api;
  }

  // 밝힌 자리 옆에 풍선을 두고 꼬리를 그 자리로. 안전한 자리 밖으로는 안 나가요
  function placeBy(layer, box, r) {
    box.classList.add("by");      // 너비가 바뀌니 크기를 재기 전에
    var f = GB.layout.safe(), W = f.W - f.r, H = f.H - f.b, w = box.offsetWidth, h = box.offsetHeight, m = 0, x, y, side;
    if (r.x - w - 30 >= f.l) { side = "r"; x = r.x - w - 26; } else if (r.x + r.w + w + 30 <= W - m) { side = "l"; x = r.x + r.w + 26; } else { side = "t"; x = r.x + r.w / 2 - w / 2; }
    x = Math.max(f.l, Math.min(W - w - m, x));
    y = side === "t" ? Math.min(H - h - m, r.y + r.h + 26) : Math.max(f.t, Math.min(H - h - m, r.y + r.h / 2 - h / 2));
    box.style.left = x + "px"; box.style.top = y + "px";
    var tail = el("i", { class: "tail " + side });
    if (side === "t") { if (y < r.y + r.h - 8) return; tail.style.left = Math.max(30, Math.min(w - 30, r.x + r.w / 2 - x)) + "px"; } else tail.style.top = Math.max(30, Math.min(h - 30, r.y + r.h / 2 - y)) + "px";
    box.appendChild(tail);
  }

  // 지금 단추를 누르고 있나. 누르는 사이에 단추를 새로 만들면 폰에서는 눌린 게 사라져서, 저절로 바뀌는 목록은 이걸 보고 기다려요
  var press = 0;
  document.addEventListener("pointerdown", function (e) { if (e.target && e.target.id !== "stage") press = Date.now() + 1500; }, true);
  ["pointerup", "pointercancel"].forEach(function (k) { document.addEventListener(k, function () { if (press) press = Date.now() + 300; }, true); });
  function pressing() { return Date.now() < press; }

  // 목록 줄 꾹 누르기: 0.42초 동안 안 밀고 누르고 있으면 fn(줄). 줄 안의 단추를 누를 때와 목록을 밀 때는 안 열려요
  function hold(row, fn) {
    var t = 0, x = 0, y = 0; row.classList.add("holdable");
    function off() { clearTimeout(t); t = 0; row.classList.remove("holding"); }
    row.addEventListener("pointerdown", function (e) { off(); if (e.button > 0 || e.isPrimary === false || e.target.closest("button")) return; x = e.clientX; y = e.clientY; row.classList.add("holding"); t = setTimeout(function () { off(); fn(row); }, GB.HOLD); });
    row.addEventListener("pointermove", function (e) { if (t && Math.hypot(e.clientX - x, e.clientY - y) > 9) off(); });
    ["pointerup", "pointercancel", "pointerleave"].forEach(function (k) { row.addEventListener(k, off); });
    row.addEventListener("contextmenu", function (e) { e.preventDefault(); });
    return row;
  }
  // 화면에 있는 것의 자리를 게임 화면 좌표로 (눕혀 그릴 때도 맞게). 풍선창 spot 에 써요
  function rect(node) { var r = node.getBoundingClientRect(), a = GB.layout.toApp(r.left, r.top), b = GB.layout.toApp(r.right, r.bottom); return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x), h: Math.abs(a.y - b.y) }; }

  function closeAll() { open.slice().forEach(function (b) { b.close(); }); }

  function confirm(titleText, msg, yesLabel, onYes, noLabel) {
    return balloon({ title: titleText, text: msg, buttons: [
      { label: noLabel || "아니요" },
      { label: yesLabel || "네", cls: "primary", onClick: onYes },
    ] });
  }

  var toastTimer = null, toastEl = null;
  function toast(msg, ms) {
    if (GB.sndAuto) GB.sndAuto.toast(msg);
    var layer = document.getElementById("balloon-layer");
    if (toastEl) toastEl.remove();
    toastEl = el("div", { class: "toast", text: msg });
    layer.appendChild(toastEl);
    var t = toastEl;
    requestAnimationFrame(function () { requestAnimationFrame(function () { t.classList.add("show"); }); });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove("show"); setTimeout(function () { t.remove(); }, 300); }, ms || 1800);
  }

  // 직접 그린 고르기 단추
  function segmented(options, value, onChange) {
    var wrap = el("div", { class: "seg" });
    options.forEach(function (o) {
      var b = el("button", { type: "button", class: o.value === value ? "on" : "", text: o.label });
      b.addEventListener("click", function () {
        Array.prototype.forEach.call(wrap.children, function (c) { c.classList.remove("on"); });
        b.classList.add("on");
        onChange(o.value);
      });
      wrap.appendChild(b);
    });
    return wrap;
  }

  function won(n) { return "₵" + Math.round(n).toLocaleString("ko-KR"); }
  // 받침에 맞는 조사: josa("만두", "이/가") → "만두가"
  function josa(word, pair) {
    var w = word == null ? "" : String(word), p = String(pair || "").split("/");
    if (p.length < 2) return w + p[0];                                              // "에게"처럼 하나뿐인 조사는 그대로 붙임
    var t = w.replace(/[\s)\]}"'”’.,!?~…·♪]+$/, ""), c = t.charCodeAt(t.length - 1), jong = -1;
    if (c >= 0xAC00 && c <= 0xD7A3) jong = (c - 0xAC00) % 28;
    else if (c >= 48 && c <= 57) jong = [21, 8, 0, 16, 0, 0, 1, 8, 8, 0][c - 48];       // 숫자는 읽는 소리로(영·일·이·삼…)
    else if (/[★☆]/.test(t.charAt(t.length - 1))) jong = 8;                          // 별
    else if (/[a-zA-Z]/.test(t.charAt(t.length - 1))) jong = /[lrLR]$/.test(t) ? 8 : /[mnMN]$/.test(t) ? 4 : 0;
    var has = jong > 0 && !(p[0] === "으로" && jong === 8);                          // ㄹ 받침은 '칼로'
    return w + (has ? p[0] : p[1]);
  }

  return { el: el, button: button, choice: choice, setPanel: setPanel, setOverlay: setOverlay, rb: rb, utils: utils, title: title, text: text, row: row, stack: stack,
           balloon: balloon, confirm: confirm, toast: toast, closeAll: closeAll, segmented: segmented, won: won, josa: josa, pressing: pressing, hold: hold, rect: rect };
})();
