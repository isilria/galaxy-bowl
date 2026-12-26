/* 저장 옮기기 — 아이폰은 사파리와 홈 화면 앱의 저장이 따로라서, 하던 게임을 글자 코드로 복사해 옮겨요
   코드 = "은하" + 1(압축) 또는 0(그대로) + "." + base64url( {s: 저장, w: 이번 주 첫날 저장} ) */
GB.carry = (function () {
  var WEEK = GB.config.weekKey, HEAD = "GB";
  function b64(u) { var s = ""; for (var i = 0; i < u.length; i += 4096) s += String.fromCharCode.apply(null, u.subarray(i, i + 4096)); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function un64(q) { var s = atob(q.replace(/-/g, "+").replace(/_/g, "/")), u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }
  function pipe(u, S) { return new Response(new Blob([u]).stream().pipeThrough(S)).arrayBuffer().then(function (b) { return new Uint8Array(b); }); }
  function pack() {
    var o = {}; o.s = JSON.parse(localStorage.getItem(GB.config.saveKey)); var w = localStorage.getItem(WEEK); if (w && !GB.config.tryDay) o.w = JSON.parse(w);
    var raw = new TextEncoder().encode(JSON.stringify(o)); if (!window.CompressionStream) return Promise.resolve(HEAD + "0." + b64(raw));
    return pipe(raw, new CompressionStream("deflate-raw")).then(function (u) { return HEAD + "1." + b64(u); }, function () { return HEAD + "0." + b64(raw); });
  }
  function unpack(code) {
    var m = /GB([01])\.([A-Za-z0-9_-]+)/.exec(String(code).replace(/\s+/g, "")); if (!m) return Promise.reject(new Error("모양이 달라요"));
    var u; try { u = un64(m[2]); } catch (e) { return Promise.reject(e); }
    return (m[1] === "1" ? pipe(u, new DecompressionStream("deflate-raw")) : Promise.resolve(u)).then(function (r) {
      var o = JSON.parse(new TextDecoder().decode(r)), ok = function (s) { return s && typeof s === "object" && s.day >= 1 && s.day < 10000 && isFinite(s.cash) && s.stock && typeof s.stock === "object"; };
      if (!ok(o.s)) throw new Error("저장이 아니에요"); if (o.w && !ok(o.w)) delete o.w; return o;
    });
  }
  function say(s) { return (s.ch === 2 ? "2장 " + (s.day - 28) : s.day) + "일차 · " + GB.ui.won(s.cash); }

  function give() {
    var ui = GB.ui; if (!GB.state.hasSave()) { ui.toast("아직 저장이 없어요"); return; }
    pack().then(function (code) {      // 코드를 먼저 만들어 둬야 누르는 순간 바로 복사돼요
      var box = ui.el("textarea", { class: "code-in", readonly: "", "aria-label": "저장 코드" }); box.value = code;
      var s = JSON.parse(localStorage.getItem(GB.config.saveKey));
      ui.balloon({ title: "저장 코드 (" + say(s) + ")", content: ui.el("div", { class: "b-scroll" }, [ui.el("div", { class: "place-text", text: "복사한 뒤, 옮길 곳에서 게임을 열고 '가져오기'에 붙여 넣으세요. 여기 저장도 그대로 남아 있어요." }), box]),
        buttons: [{ label: "닫기" }, { label: "코드 복사", cls: "primary", keepOpen: true, onClick: function (api) {
          var done = function () { ui.toast("저장 코드를 복사했어요", 1800); api.close(); }, old = function () { box.focus(); box.select(); box.setSelectionRange(0, code.length); try { if (document.execCommand("copy")) { done(); return; } } catch (e) {} ui.toast("코드를 길게 눌러 복사해 주세요", 2400); };
          if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code).then(done, old); else old();
        } }] });
    }, function () { ui.toast("저장 코드를 만들지 못했어요"); });
  }
  function take() {
    var ui = GB.ui, box = ui.el("textarea", { class: "code-in", placeholder: "여기에 저장 코드를 붙여 넣으세요", "aria-label": "저장 코드 붙여 넣기", autocapitalize: "off", autocomplete: "off", spellcheck: "false" });
    function use(api) {
      unpack(box.value).then(function (o) {
        api.close(); var put = function () {
          try { localStorage.setItem(GB.config.saveKey, JSON.stringify(o.s)); if (!GB.config.tryDay) { if (o.w) localStorage.setItem(WEEK, JSON.stringify(o.w)); else localStorage.removeItem(WEEK); } } catch (e) { ui.toast("저장할 자리가 없어요"); return; }
          GB.state.load(); GB.go("title"); setTimeout(function () { ui.toast("저장을 가져왔어요. " + say(o.s), 2400); }, 500);
        };
        if (GB.state.hasSave()) { var s = JSON.parse(localStorage.getItem(GB.config.saveKey)); setTimeout(function () { ui.confirm("이 저장으로 바꿀까요?", "지금 여기: " + say(s) + "\n가져올 것: " + say(o.s) + "\n바꾸면 지금 여기 저장은 사라져요.", "바꾸기", put); }, 280); } else put();
      }, function () { ui.toast("코드가 맞지 않아요. 처음부터 끝까지 복사했는지 봐 주세요", 2600); });
    }
    ui.balloon({ title: "저장 가져오기", content: ui.el("div", { class: "b-scroll" }, [ui.el("div", { class: "place-text", text: "하던 곳에서 설정 → '저장 코드 복사'를 누른 뒤 여기에 붙여 넣어요." }), box]),
      buttons: [navigator.clipboard && navigator.clipboard.readText ? { label: "붙여 넣기", keepOpen: true, onClick: function () { navigator.clipboard.readText().then(function (t) { box.value = t; }, function () { box.focus(); ui.toast("칸을 길게 눌러 붙여 넣어 주세요", 2200); }); } } : { label: "닫기" },
        { label: "가져오기", cls: "primary", keepOpen: true, onClick: use }] });
  }
  return { give: give, take: take, pack: pack, unpack: unpack };
})();
