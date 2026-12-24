// 장비 공방 무기 탭: 갈래, 아이콘, 사서 끼기. 쓰기는 play.js 와 같아요
const root=require('path').join(__dirname,'../..'),dev=require(root+'/tests/cook-sound/dev.js'),fs=require('fs'),C=require('@napi-rs/canvas');
(async()=>{const T=await dev(root,{way:'tag',vol:1,w:951,h:669}),G=T.GB,d=T.d;await T.load(20);G.state.startAt(16);const s=G.state.get();s.cash=20000;G.go('gear');await T.load(30);
 const tx=q=>[...d.querySelectorAll(q)].map(e=>e.textContent);console.log(tx('.g-sub'));const rows=()=>[...d.querySelectorAll('button.who-row')];console.log(rows().map(r=>r.textContent).join('\n'));
 // 아이콘 모아 그리기
 const rc=el=>{const g=el.getContext('2d');return g.canvas||g;};const icons=rows().map(r=>r.querySelector('canvas'));console.log('캔버스',icons.filter(Boolean).length,icons[0]&&icons[0].width);
 const O=C.createCanvas(8*130,4*130),x=O.getContext('2d');x.fillStyle='#5b4a78';x.fillRect(0,0,1040,520);icons.forEach((c,i)=>{if(c){const src=c.getContext('2d').canvas;x.drawImage(src,i%8*130+5,(i/8|0)*130+5,120,120);}});fs.writeFileSync('/tmp/arms-icons.png',O.toBuffer('image/png'));
 for(const nm of ['바람 활','낫','유탄포']){const b=rows().find(r=>r.textContent.includes(nm)&&/₵/.test(r.textContent));if(!b){console.log('없음',nm);continue;}b.click();T.step(400);const y=[...d.querySelectorAll('button')].filter(q=>q.textContent==='지점장'&&q.className.includes('primary')).pop();y.click();await T.load(20);T.step(600);console.log(nm,G.crew.weaponOf('owner'),tx('.g-tag').slice(0,3));T.shot('/tmp/arms-shop_'+nm+'.png');}
 console.log('오류',[...new Set(T.errs.map(e=>String(e&&e.stack||e).slice(0,300)))]);process.exit(0);})().catch(e=>{console.log(e.stack);process.exit(1)});
