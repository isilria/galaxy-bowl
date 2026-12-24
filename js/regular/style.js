/* 단골 화면 모양 (?reg=1 에서만). 본편에 넣을 땐 css/style.css 로 옮겨요 */
(function () {
  var c = document.createElement("style"); c.textContent = [
    ".reg-face{flex:0 0 auto;width:calc(62px*var(--u));height:calc(62px*var(--u));border-radius:50%;background:#e9dcff;border:3px solid #5a3796;object-fit:cover}",
    ".reg-face.q{display:grid;place-items:center;font-family:var(--font-title);font-size:calc(30px*var(--u));color:#5a3796}",
    ".reg-card{position:absolute;left:var(--l);bottom:calc(var(--b) + 94px*var(--u));max-width:min(350px,40%);display:flex;align-items:center;gap:11px;text-align:left;padding:8px 15px 8px 9px;border-radius:22px;border:3px solid #5a3796;background:#fffaf0;color:var(--text);box-shadow:0 5px 0 rgba(58,32,100,.7),0 10px 24px rgba(15,8,25,.4);pointer-events:auto;opacity:0;transform:translateX(-30px);transition:transform .38s var(--ease-soft),opacity .25s}",
    ".reg-card.show{opacity:1;transform:none}",
    ".tx{display:flex;flex-direction:column;gap:3px;min-width:0;flex:1 1 auto;font-size:max(15px,calc(16px*var(--u)));font-weight:700;line-height:1.35}.tx b{display:flex;align-items:baseline;gap:8px;font-family:var(--font-title);font-weight:400;font-size:max(18px,calc(21px*var(--u)))}.tx em{font-family:var(--font-body);font-style:normal;font-weight:700;font-size:14px;color:#5a3796}",
    ".reg-hearts{display:flex;gap:2px;flex:0 0 auto;color:#8d79ad}.reg-hearts .on{color:#d9447c}.reg-hearts .on path{fill-opacity:1}",
    ".reg-row{display:flex;align-items:center;gap:12px;width:100%;text-align:left;padding:10px 13px;border-radius:18px;border:2.5px solid #5a3796;background:linear-gradient(180deg,#fffdf6,#f1e8ff);box-shadow:0 3px 0 #8b6cc0;color:var(--text);flex:0 0 auto}.reg-row.no{background:#efe6d6;border-color:#9a835f;box-shadow:0 3px 0 #b49c78}.reg-row.flat{box-shadow:none}",
    "#app .reg-box{width:min(560px,calc(100% - var(--l) - var(--r) - 16px))}",
    ".reg-ask{display:flex;gap:16px;align-items:center}.reg-ask .grow{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:8px}.reg-dish{flex:0 0 auto;width:min(170px,30%);max-height:170px;object-fit:contain;filter:drop-shadow(0 5px 5px rgba(60,30,20,.3))}",
    ".reg-need{display:flex;flex-direction:column;gap:5px}.reg-need .list-item{padding:4px 11px}.reg-need .ok{background:#dcefd0}.reg-need b{font-size:18px;color:var(--rust)}.reg-need .ok b{color:#2f7a3f}.reg-need .grow{display:block}",
    ".reg-how{font-size:16px;line-height:1.45;font-weight:700}.reg-name{font-family:var(--font-title);font-size:max(22px,calc(26px*var(--u)))}",
    "#ui>.reg-say{position:absolute;left:max(var(--l),calc((100% - 860px)/2));right:max(var(--brx),calc((100% - 860px)/2));bottom:var(--b);min-height:calc(148px*var(--u));padding:calc(30px*var(--u)) 26px 34px;text-align:left;border-radius:24px;border:3px solid var(--ink);background:var(--cream);color:var(--text);box-shadow:0 6px 0 rgba(60,35,20,.65),0 14px 30px rgba(10,5,20,.5)}",
    ".reg-tx{font-size:max(18px,calc(22px*var(--u)));line-height:1.5;font-weight:700;min-height:3em}.reg-nm{position:absolute;left:22px;top:-19px;padding:4px 17px 5px;border-radius:14px;border:3px solid var(--ink);background:#5a3796;color:#fff;font-family:var(--font-title);font-size:max(18px,calc(21px*var(--u)))}.reg-nm.ow{background:#d9702c}.reg-go{position:absolute;right:20px;bottom:11px;font-size:15px;font-weight:700;color:var(--rust)}",
    ".reg-note{background:#f3eaff;border-color:#8b6cc0}.reg-note .who{color:#5a3796}",
    ".tk.gift{background:#f1e6ff;border-color:#5a3796;box-shadow:0 4px 0 #3f2670,0 0 0 4px rgba(255,211,107,.75)}.tk .gf{color:#fff;background:#5a3796;border-radius:9px;margin:1px 4px 4px;padding:1px 2px 2px;font-weight:700}",
    ".tk.gift b{font-size:max(12px,calc(13px*var(--u)));letter-spacing:-1.1px}",
    "#app.reg-on .toast{left:69%;max-width:46%}",
    ".short .reg-card{padding:5px 12px 5px 7px}.short .reg-face{width:50px;height:50px}.short .reg-ask{gap:12px}.short .reg-ask .place-text,.short .reg-how{font-size:15px;line-height:1.35}.short .reg-dish{width:min(130px,26%)}.short #ui>.reg-say,.short .reg-say{min-height:104px!important;padding:20px 20px 26px!important}.short .reg-need .list-item{padding:2px 10px;font-size:15px}",
  ].join("\n"); document.head.appendChild(c);
})();
