// 잠들었다 깬 사람이 자동으로 공격할 때 (0.8.51까지는 여기서 화면이 통째로 멈췄어요). node tests/auto/sleep.js [무기] [신발]
const root=process.env.ROOT||require('path').join(__dirname,'../..'),env=require('./env.js');
(async()=>{const T=await env(root,{w:951,h:669,fake:true,ms:33}),G=T.GB;await T.load(20);G.state.startAt(16);
 const party=['owner','nari','rock'].map(k=>{const r=JSON.parse(JSON.stringify(G.hunt.rec(k)));r.lv=5;r.gear={w:{id:process.argv[2]||'gear_heat_pistol',lv:0},a:process.argv[3]?{id:process.argv[3],lv:0}:undefined};return{key:k,rec:r}});
 G.go('battle2',{trip:true,nx:true,map:'pipes1',name:'x',week:1,seed:3,party,items:[],canAuto:true,known:{},onKeep(){},onEnd(){}});T.step(400);for(let i=0;i<20;i++){await new Promise(r=>setTimeout(r,40));T.step(60)}
 const D=G.scenes.battle2._debug,b=D.b(),u=b.S.units[0];const ok=()=>Object.keys(G.spr).length;
 const B=G.spr.battle;T.errs.length=0;
 b.S.units.filter(q=>!q.side).forEach(q=>{q.sleep=1;D.play([{t:'sleep',u:q.uid}],null)});b.auto=b.S.auto=true;
 let g=0,z=0,p=0;while(D.b()&&!D.b().ended&&g++<400&&!T.errs.length&&!(G.stage.errs||[]).length){T.step(100);const c=D.b();if(c&&c.pose){p++;if(c.V[c.pose.u].sleep)z++;}}
 const sp=D.b().V;console.log(['owner','nari','rock'].map(k=>k+' '+['d','p','w'].map(z=>z+':'+G.spr.has(k,z)+'/'+(G.spr.load(k,z)||{}).ok).join(' ')).join(' | '));console.log('포즈',p,'자는 채 포즈',z,'오류',T.errs.concat(G.stage.errs||[]).map(e=>String(e.stack||e).split('\n').slice(0,3).join('|')),'차례',D.b()&&D.b().S.turn,'hand',JSON.stringify(G.spr.hand).slice(0,200));process.exit(z||T.errs.length||(G.stage.errs||[]).length||!p?1:0)})()
