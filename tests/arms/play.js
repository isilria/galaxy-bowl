// 진짜 게임에서 무기 하나로 자동 전투를 끝까지: OLD=1 node tests/arms/play.js gear_wind_bow 1 [옷 id] (NODE_PATH=tests/snd/shim:<@napi-rs/canvas 자리>). 그림은 /tmp/arms-*.png
const root=require('path').join(__dirname,'../..'),dev=require(root+'/tests/cook-sound/dev.js'),fs=require('fs');const [,,gid,sd='5',wear]=process.argv;
(async()=>{const T=await dev(root,{way:'tag',vol:1,w:951,h:669}),G=T.GB;await T.load(20);
 G.state.startAt(16);const s=G.state.get();const map=['pipes','field','sea','desert','peak'][sd%5];const L=G.b2data.MAP.filter(m=>m.theme===map)[0];
 const party=['owner','nari','rock'].map(k=>{const r=JSON.parse(JSON.stringify(G.hunt.rec(k)));r.lv=5;r.gear=Object.assign({},r.gear,{w:{id:gid,lv:0}},wear?{a:{id:wear,lv:0}}:{});return{key:k,rec:r};});
 G.go('battle2',{practice:true,map:L.id,name:'시험',week:2,seed:+sd,party,items:[]});await T.load(20);
 const D=G.scenes.battle2._debug,b=()=>D.b();b().canAuto=true;b().coach=[];b().auto=b().S.auto=true;
 const u=b().S.units.find(q=>q.uid==='owner');const cnt={};const at0=G.rules2.attack;let shots=0,next=0;
 D.end&&D.end();let g=0;while(b()&&!b().ended&&g++<500){T.step(100);const a=b()&&b().act;if(a&&a.P&&a.P.st&&!/claw|bite/.test(a.P.st)){const w=G.b2hit;const m=0;const un=b().S.units.find(q=>q.uid===a.a);if(un&&un.side===0){cnt[a.P.st]=(cnt[a.P.st]||0)+1;if(shots<3&&!/tray|fist/.test(a.P.st)&&T.now>next&&a.p>(a.P.f?(a.P.f+a.P.c)/2:a.P.c*.8)){T.shot('/tmp/arms-'+gid+(wear||'')+'_'+shots+'.png');shots++;next=T.now+5000;}}}}
 console.log(gid,map,JSON.stringify({w:u.wpn,rng:u.rng,mv:cnt,ended:!b()||!!b().ended,sec:T.now/1000|0,errs:[...new Set(T.errs.map(e=>String(e&&e.stack||e).slice(0,300)))].slice(0,3)}));process.exit(0);})().catch(e=>{console.log(gid,'FAIL',e.stack.slice(0,500));process.exit(1)});
