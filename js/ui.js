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

  // 오른쪽(가로) / 아래쪽(세로) 조작 판 내용 바꾸기
  function setPanel(nodes) {
    var p = document.getElementById("panel");
    p.innerHTML = "";
    nodes.forEach(function (n) { if (n) p.appendChild(n); });
    p.scrollTop = 0;
  }

  function title(t) { return el("div", { class: "panel-title", text: t }); }
  function text(t) { return el("div", { class: "panel-text", text: t }); }
  function row(children) { return el("div", { class: "panel-row" }, children); }
  function stack(children) { return el("div", { class: "panel-stack" }, children); }

  /* 풍선창: 프로그램 창 안에서만 스르륵 나타남
     opt = { title, text|html, buttons:[{label, cls, onClick}], dim:true, closable:true, onClose } */
  var open = [];
  function balloon(opt) {
    var layer = document.getElementById("balloon-layer");
    var dim = opt.dim === false ? null : el("div", { class: "balloon-dim" });
    var box = el("div", { class: "balloon", role: "dialog" });
    var api = { close: close };
    if (opt.title) box.appendChild(el("div", { class: "b-title", text: opt.title }));
    if (opt.html || opt.text) box.appendChild(el("div", { class: "b-text", html: opt.html || "", text: opt.html ? undefined : opt.text }));
    if (opt.content) box.appendChild(opt.content);
    var btns = opt.buttons || [{ label: "알겠어요", cls: "primary" }];
    if (!btns.length && opt.closable !== false) btns = [{ label: "닫기" }];      // 닫기는 엄지가 닿는 아래쪽에도
    if (btns.length) {
      var bar = el("div", { class: "b-buttons" });
      btns.forEach(function (b) {
        bar.appendChild(button(b.label, function () { if (b.keepOpen) { b.onClick && b.onClick(api); return; } close(); b.onClick && b.onClick(api); }, b.cls));
      });
      box.appendChild(bar);
    }
    if (opt.closable !== false) {
      box.appendChild(el("button", { class: "b-close", type: "button", "aria-label": "닫기", text: "✕", onclick: function () { close(); } }));
      if (dim) dim.addEventListener("click", function () { close(); });
    }
    if (dim) layer.appendChild(dim);
    layer.appendChild(box);
    requestAnimationFrame(function () { requestAnimationFrame(function () { box.classList.add("show"); dim && dim.classList.add("show"); }); });
    var closed = false;
    function close() {
      if (closed) return; closed = true;
      box.classList.remove("show"); box.classList.add("hide");
      if (dim) dim.classList.remove("show");
      setTimeout(function () { box.remove(); dim && dim.remove(); }, 260);
      open = open.filter(function (x) { return x !== api; });
      opt.onClose && opt.onClose();
    }
    open.push(api);
    return api;
  }

  function closeAll() { open.slice().forEach(function (b) { b.close(); }); }

  function confirm(titleText, msg, yesLabel, onYes, noLabel) {
    return balloon({ title: titleText, text: msg, buttons: [
      { label: noLabel || "아니요" },
      { label: yesLabel || "네", cls: "primary", onClick: onYes },
    ] });
  }

  var toastTimer = null, toastEl = null;
  function toast(msg, ms) {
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
    var p = pair.split("/"), c = String(word).charCodeAt(String(word).length - 1);
    var has = c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 > 0;
    return word + (has ? p[0] : p[1]);
  }

  return { el: el, button: button, choice: choice, setPanel: setPanel, title: title, text: text, row: row, stack: stack,
           balloon: balloon, confirm: confirm, toast: toast, closeAll: closeAll, segmented: segmented, won: won, josa: josa };
})();
