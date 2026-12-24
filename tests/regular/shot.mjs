import c from '@sparticuz/chromium'; import {chromium} from 'playwright-core'; import {spawn} from 'child_process';
export async function open(o={}){ const port=o.port||8099; const srv=spawn('http-server',[process.env.ROOT||'/home/claude/galaxy-bowl','-p',String(port),'-s','-c-1'],{stdio:'ignore',detached:true}); await new Promise(r=>setTimeout(r,1200));
 const b=await chromium.launch({executablePath:await c.executablePath(),args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage'],headless:true}); const x=await b.newContext({viewport:{width:o.w||951,height:o.h||669},deviceScaleFactor:o.dpr||1.5,hasTouch:true,isMobile:true}); const p=await x.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message+' '+(e.stack||'').split('\n').slice(1,3).join('|'))); p.on('console',m=>{if(m.type()==='error'&&!/404/.test(m.text()))errs.push(m.text())});
 if(o.init) await p.addInitScript(o.init);
 await p.goto('http://localhost:'+port+'/'+(o.q??'?reg=1')); await p.waitForTimeout(o.wait||2500);
 return {p,errs,close:async()=>{await b.close(); try{process.kill(-srv.pid)}catch(e){}}} }
export const btn=(p,t)=>p.evaluate(t=>{const l=[...document.querySelectorAll('button')].filter(b=>b.textContent.includes(t)&&b.offsetWidth);if(!l.length)throw new Error('no btn '+t+' in: '+[...document.querySelectorAll('button')].map(b=>b.textContent).join('/').slice(0,300));l[l.length-1].click();},t);
