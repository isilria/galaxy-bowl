export * from './shot.mjs';
// 본편 저장으로 시작해 원하는 날·단골 상태로 (예전 시험판의 시작 고르기 대신)
export const setup=(p,o)=>p.evaluate(o=>{ GB.state.startAt(o.day); const s=GB.state.get(); s.tips.belt=s.did.belt=true; s.today.news=true;
 if(o.big){const c=s.cash;s.cash=9999;GB.shops.move();s.cash=c;delete s.movedDay;GB.crew.hire('ciel');s.staff.ciel.hiredDay=1;}
 for(const k in o.reg||{})Object.assign(GB.reg.of(k),o.reg[k]); for(const k in o.stock||{})GB.state.addStock(k,o.stock[k]); GB.state.newlyKnown(); GB.state.save(); GB.go('day'); },o);
