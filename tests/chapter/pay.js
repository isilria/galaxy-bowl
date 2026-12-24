// 같은 재료, 같은 지출로 '직접 요리하는 접시 수'만 바꿔서 28일 돈을 견줘요 (weeks.mjs의 28일 코드를 그대로 써요. 브라우저 없이 노드만으로)
// 쓰기: node pay.js 판수 [조건 이름들]    ROOT=다른 소스 폴더 로 옛 버전도 잴 수 있어요
//   S3=0.54 S2=0.99 AMT=0.95(부탁을 맞출 확률) 를 앞에 붙이면 직접 만든 접시의 ★3 비율과, 나머지 가운데 ★2 비율을 바꿔요 (tests/cook-score 에서 잰 값을 넣어요)
//   조건: idle 시장 재료만, 원정·장비 없음 · mid 보통(원정 주 3, 종족별 재료 절반, 장비 사흘에 250) · good 잘함(원정 주 4, 종족별 재료, 일손)
const path = require("path"), fs = require("fs"), { Worker, isMainThread, workerData, parentPort } = require("worker_threads");
const COND = {
  idle: { base: { trips: 0, smart: 0, s3: .6 }, hands: [0, 5, 10] },
  idleGear: { base: { trips: 0, smart: 0, s3: .6, gear: 250 }, hands: [0, 5] },
  mid: { base: { trips: 3, some: .5, care: 1, wipe: .4, gear: 250, s3: .6 }, hands: [0, 5, 10] },
  midTrip0: { base: { trips: 0, some: .5, care: 1, wipe: .4, gear: 250, s3: .6 }, hands: [0, 5] },
  idleSmart: { base: { trips: 0, smart: 1, s3: .6 }, hands: [0, 5] },
  idleSome: { base: { trips: 0, some: .5, s3: .6 }, hands: [0, 5] },
  trip: { base: { trips: 3, smart: 0, s3: .6 }, hands: [0] },
  mgr: { base: { trips: 3, smart: 0, care: 1, wipe: .4, s3: .6 }, hands: [5] },
  race: { base: { trips: 3, smart: .5, care: 1, wipe: .4, s3: .6 }, hands: [5] },
  good: { base: { trips: 4, smart: 1, care: 1, tap: 1, wipe: .8, s3: .85 }, hands: [0, 5, 10] },
};
if (!isMainThread) {
  const { root, seed, plan, n } = workerData, w = require("./node-env")(root, seed), src = fs.readFileSync(path.join(__dirname, "weeks.mjs"), "utf8");
  const run = w.run("(" + src.match(/p\.evaluate\((P=>\{[\s\S]*?\n \}),Object\.assign/)[1] + ")"), GB = w.GB; let plates = 0, st3 = 0, got = 0;
  const dl = GB.shopApi.deliver; GB.shopApi.deliver = function (id, sc, a) { plates++; if (sc === 3) st3++; return dl(id, sc, a); };
  for (let i = 0; i < n; i++) { plates = st3 = 0; const r = run(Object.assign({}, plan)), s = GB.state.get(), h = s.hist, sum = f => Math.round(h.reduce((a, x) => a + f(x), 0)); r.net = r.cash + r.repaid; r.inn = sum(x => x.inn); r.ing = sum(x => x.ing); r.trip = sum(x => x.trip); r.gear = sum(x => x.gear); r.etc = sum(x => x.etc); r.pay = sum(x => x.pay); r.plates = plates; r.st3 = st3; r.big = (h.find(x => x.inn > 1200) || {}).d || 99; delete r.log; parentPort.postMessage(r); }
} else (async () => {
  const N = +process.argv[2] || 40, want = process.argv.slice(3), root = process.env.ROOT || path.join(__dirname, "..", ".."), jobs = [];
  for (const c of want.length ? want : ["idle", "mid", "good"]) for (const hand of COND[c].hands) jobs.push({ c, hand, out: [] });
  const queue = jobs.flatMap(j => [0, 1, 2, 3].map(k => ({ j, k }))), one = async () => { let q; while (q = queue.shift()) await new Promise((ok, no) => { const k = q.k, j = q.j, wk = new Worker(__filename, { workerData: { root, seed: 1000 + k * 77, plan: Object.assign({}, COND[j.c].base, { hand: j.hand }, process.env.S3 != null ? { s3: +process.env.S3, s2: +process.env.S2 || .85, amt: +process.env.AMT || +process.env.S3 } : {}), n: Math.ceil(N / 4) } }); wk.on("message", r => j.out.push(r)); wk.on("error", no); wk.on("exit", ok); }); };
  await Promise.all([1, 2, 3, 4].map(one));
  console.log("조건 직접 | 판 빚갚음 돈별 평판별 셋다 | 번 돈−빚 전(중간값, 갚은 판만) 최소~최대 | 매출+팁 재료비 연료 장비 급여 | 직접 접시(★3)");
  for (const { c, hand, out } of jobs) { const ok = out.filter(r => r.repaid >= 11000), med = a => a.slice().sort((x, y) => x - y)[a.length >> 1], av = k => Math.round(out.reduce((a, r) => a + r[k], 0) / out.length), S = i => out.filter(r => r.stars[i] === "1").length;
    console.log(c.padEnd(9), String(hand).padStart(2), "|", out.length, ok.length, S(1), S(2), out.filter(r => r.stars === "111").length, "| 남은 돈", med(ok.map(r => r.cash).concat(ok.length ? [] : [0])), ok.length ? Math.min(...ok.map(r => r.cash)) + "~" + Math.max(...ok.map(r => r.cash)) : "", "모든 판 평균(남은 돈+갚은 빚)", av("net"), "|", av("inn"), av("ing"), av("trip"), av("gear"), av("pay"), "|", av("plates"), "(" + av("st3") + ")"); }
})();
