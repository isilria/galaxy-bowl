/* 소리 시험 — 폰에서 어느 길로 소리가 들리는지 귀로 가려요 (0.8.15, 인계서 0-37)
   여는 법: 설정의 '소리 시험' (게임 위에 떠요, 하던 영업은 그대로) 또는 주소 sound.html
   번호를 누르면 그 길을 처음부터 새로 열어 번호만큼 '딩' 울려요. '들렸어요'를 누르면 게임도 그 길로 소리를 내요 (설정 sndWay)
   4번은 게임과 상관없는 보통 소리 파일. 이것도 안 들리면 게임이 아니라 폰 쪽을 봐야 해요 */
GB.sndLab = (function () {
  var W = [["tag", "누르기"], ["loop", "누르기"], ["stream", "누르기"], ["", "누르기"]], box = null, cur = 0, heard = {}, plain = null, timer = null, newest = "", els = {};
  function el(t, c, x) { var n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; }
  function btn(c, x, fn) { var b = el("button", c, x); b.type = "button"; b.addEventListener("click", function (e) { e.stopPropagation(); fn(); }); return b; }
  function where() { return GB.standalone ? "홈 화면 앱" : /Version\/[\d.]+.*Safari/.test(navigator.userAgent) ? "사파리" : GB.sfx.ios ? "다른 앱 안의 화면" : "브라우저"; }
  // 요즘 아이폰은 iOS 번호를 18.7쯤으로 멈춰 두고 알려 줘요. 사파리 번호가 진짜에 가까워요
  function phone() { var v = /Version\/([\d.]+)/.exec(navigator.userAgent), m = /OS (\d+[_.]\d+)/.exec(navigator.userAgent); return v ? (where() === "사파리" ? "" : "사파리 ") + v[1] : m && GB.sfx.ios ? "폰 표시 " + m[1].replace("_", ".") : ""; }
  function state() {
    if (cur === 4) return plain ? "보통 파일: " + (plain.error ? "오류 " + plain.error.code : plain.currentTime > 0 ? plain.currentTime.toFixed(1) + "초까지 틂" : "아직 안 틂") + (plain._no ? " (" + plain._no + ")" : "") : "";
    var s = GB.sfx.status();
    return (cur ? cur + "번: " : "") + "소리 장치 " + ({ running: "켜짐", suspended: "잠듦", interrupted: "끊김", closed: "닫힘" }[s.state] || s.state) + (s.time != null ? " " + s.time.toFixed(1) + "초" : "") + (s.way === "tag" ? " " + s.played + "개" : "") + (s.side ? " · 받침 " + s.side : "") + " · 종류 " + s.type + (s.sess ? "/" + s.sess : "") + (s.note ? " · " + s.note : "");
  }
  function ver() { return "게임 버전 " + GB.config.version + (!newest ? "" : newest === GB.config.version ? " (최신)" : " (새 버전 " + newest + "이 있어요)"); }
  function show() {
    if (!box) return; els.ver.textContent = ver() + " · " + where() + (phone() ? " · " + phone() : ""); els.st.textContent = state();
    els.up.hidden = !newest || newest === GB.config.version;
    els.bt.forEach(function (b, i) { b.classList.toggle("on", cur === i + 1); b.lastChild.textContent = heard[i + 1] === true ? "들림" : heard[i + 1] === false ? "안 들림" : W[i][1]; b.classList.toggle("yes", heard[i + 1] === true); b.classList.toggle("no", heard[i + 1] === false); });
  }
  function hit(n) {
    cur = n; if (plain) { plain.pause(); }
    if (n < 4) GB.sfx.probe(W[n - 1][0], "test" + n);
    else {
      GB.sfx.hush(true);
      plain = new Audio(); plain.src = "assets/snd/plain.mp3"; var me = plain, p = plain.play(); if (p && p.catch) p.catch(function (e) { me._no = e && e.name; show(); });
    }
    els.ask.hidden = false; els.q.textContent = n + "번, '딩' 소리가 " + ["", "한", "두", "세", "네"][n] + " 번 들렸나요?"; els.msg.textContent = ""; show();
  }
  function answer(yes) {
    if (!cur) return; heard[cur] = yes; els.ask.hidden = true;
    if (yes && cur < 4) { GB.sfx.probeEnd(W[cur - 1][0]); save(); els.msg.textContent = "좋아요. 이제 게임도 " + cur + "번 방식으로 소리를 내요. 닫고 게임을 해 보세요."; els.close.classList.add("go"); }
    else if (yes) els.msg.textContent = heard[1] === false && heard[2] === false && heard[3] === false ? "보통 파일만 들렸네요. 아래 '결과 복사'를 눌러 저에게 붙여 주세요." : "폰 소리는 괜찮아요. 1번부터 3번도 눌러 보세요.";
    else if ([1, 2, 3, 4].every(function (i) { return heard[i] === false; })) els.msg.textContent = "네 가지가 다 안 들리면 폰 쪽일 수 있어요. 소리가 나올 때 음량을 올려 보고, 이어폰 연결을 확인하고, 아이폰을 껐다 켠 뒤 다시 해 보세요.";
    else if (cur === 4) els.msg.textContent = [1, 2, 3].some(function (i) { return heard[i] === true; }) ? "들린 번호가 있으니 괜찮아요. 게임은 그 방식으로 소리를 내요." : "1번부터 3번도 눌러 보세요.";
    else els.msg.textContent = "그럼 " + (cur + 1) + "번을 눌러 보세요.";
    show();
  }
  function save() { try { GB.layout.saveSettings(); } catch (e) {} }
  function result() {
    return "은하 한 그릇 소리 시험\n" + ver() + " · " + where() + " · " + phone() + "\n" + [1, 2, 3, 4].map(function (i) { return i + "번 " + (heard[i] === true ? "들림" : heard[i] === false ? "안 들림" : "안 해 봄") + (heard["s" + i] ? " (" + heard["s" + i] + ")" : ""); }).join("\n");
  }
  function copy() {
    var t = result(), ok = function () { els.msg.textContent = "복사했어요. 채팅에 붙여 넣어 주세요."; }, no = function () { els.msg.textContent = t; };
    try { navigator.clipboard.writeText(t).then(ok, no); } catch (e) { no(); }
  }
  // 올라와 있는 가장 새 버전. 폰이 옛 화면을 붙잡고 있는지 봐요
  function look() { GB.newest(function (v) { newest = v; show(); }); }
  function open(host, onClose) {
    if (box) return; cur = 0; heard = {};
    box = el("div", "snd-lab" + (host.clientWidth < 520 ? " narrow" : "")); els = { bt: [] };
    var top = el("div", "sl-top"); top.appendChild(el("b", "", "소리 시험")); els.close = btn("sl-x", onClose ? "닫기" : "게임으로", function () { close(onClose); }); top.appendChild(els.close); box.appendChild(top);
    box.appendChild(el("p", "sl-how", "1번부터 차례로 눌러 보세요. 번호만큼 '딩' 하고 울려요."));
    var row = el("div", "sl-row"); W.forEach(function (w, i) { var b = btn("sl-n", "", function () { hit(i + 1); }); b.appendChild(el("b", "", String(i + 1))); b.appendChild(el("span", "", w[1])); els.bt.push(b); row.appendChild(b); }); box.appendChild(row);
    els.ask = el("div", "sl-ask"); els.q = el("span", "", ""); els.ask.appendChild(els.q); els.ask.appendChild(btn("sl-y", "들렸어요", function () { answer(true); })); els.ask.appendChild(btn("sl-z", "안 들려요", function () { answer(false); })); els.ask.hidden = true; box.appendChild(els.ask);
    els.msg = el("p", "sl-msg", ""); els.msg.setAttribute("aria-live", "polite"); box.appendChild(els.msg);
    var foot = el("div", "sl-foot"), tx = el("div", "sl-tx"); els.ver = el("div", "", ""); els.st = el("div", "", ""); tx.appendChild(els.ver); tx.appendChild(els.st); foot.appendChild(tx);
    els.up = btn("sl-z", "새 버전 열기", GB.refresh); els.up.hidden = true; foot.appendChild(els.up); foot.appendChild(btn("sl-z", "결과 복사", copy)); foot.appendChild(btn("sl-z", "조리 소리 듣기", function () { cur = 0; if (plain) plain.pause(); els.ask.hidden = true; show(); GB.cookLab.open(host, function () {}); })); box.appendChild(foot);
    host.appendChild(box); ["test1", "test2", "test3"].forEach(function (n) { GB.sfx.ready(n); });
    timer = setInterval(function () { if (cur) heard["s" + cur] = state(); show(); }, 250); show(); look();
  }
  function close(fn) { clearInterval(timer); if (plain) { plain.pause(); plain = null; } GB.sfx.hush(false); GB.sfx.probeEnd(""); if (box) box.remove(); box = null; if (fn) fn(); else location.href = "./"; }
  return { open: open, on: function () { return !!box || !!GB.cookLab && GB.cookLab.on(); } };
})();
