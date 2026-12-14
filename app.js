const root=document.querySelector('main'),modal=document.querySelector('dialog'),notice=document.querySelector('#note')
let data=snapshot,s={...initial},drag=null,loading=false,timer
function paint(){root.innerHTML=draw(data,s,innerWidth<760)}
function note(msg){clearTimeout(timer);notice.textContent=msg;timer=setTimeout(()=>notice.textContent='',5500)}
function show(html){modal.querySelector('article').innerHTML=html;modal.showModal();modal.scrollTop=0}
async function refresh(){
 if(loading)return
 loading=true
 note('Fetching three Solana pools and SOL/USD…')
 try{
  async function get(u){const r=await fetch(u,{signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error();return r.json()}
  const prices=(await get(solURL)).prices
  const pools=[]
  for(const p of snapshot.pools){
   const q=await get(poolURL(p.id))
   if(q.meta.base.address!==p.meta.base.address||q.meta.quote.address!==p.meta.quote.address)throw Error()
   pools.push({...p,data:q.data})
  }
  const next={prices,pools,at:Date.now()}
  pools.forEach((_,i)=>{const rows=historyFor(next,i);if(next.at/1000-rows.at(-1).t>10800)throw Error()})
  data=next;s.start=-1;paint();note('Updated all pools. Latest complete window selected.')
 }catch{note('Refresh unavailable. Keeping the displayed dataset unchanged.')}
 finally{loading=false}
}
function details(){
 const p=data.pools[s.pool],a=analyze(data,s),r=a.run
 show(`<h2>Data &amp; model</h2><p>${p.meta.base.symbol} / ${p.meta.quote.symbol} · ${p.dex} · Solana<br>Pool <a href="https://www.geckoterminal.com/solana/pools/${p.id}" target="_blank">${p.id}</a></p>
 <p>Snapshot timestamp ${new Date(data.at).toISOString()}. Replay from ${fmt(r.ledger[0].t)} to ${fmt(r.ledger.at(-1).t+3600)} UTC (month-day). <a href="${poolURL(p.id)}">Pool candles</a> · <a href="${solURL}">SOL/USD history</a> · <a href="https://www.coingecko.com/en/api">Data by CoinGecko API</a></p>
 <h3>What could be sold?</h3><p>We start with ${r.units.toLocaleString('en-US')} tokens at the first open. Each hour we sell at most ${s.cap}% of recorded USD volume after removing ${s.shock}% of it, at the hourly close. The original-volume curve uses the same participation cap. We deduct ${s.cost} basis points (${s.cost/100}%) for assumed fees and slippage on each sale.</p>
 <p>Remaining tokens are marked at the last close. They are not cash. The SOL comparison subtracts the ending value of an equal starting investment in SOL from proceeds plus that mark. Reference prices use the latest observation at or before each boundary.</p>
 <h3>How much fit historically?</h3><p>Each colored bar represents one hourly start. Click or drag across the strip. The weakest window has the lowest capacity. The displayed 90% size is rounded down to whole dollars and would fit in at least 90% of the overlapping windows. These are not independent trials or future odds.</p>
 <p>Historical illustration only. Volume includes both sides. An hourly candle cannot establish available bids, price impact or actual fills. The stress test holds prices fixed and ignores routing, gas, MEV and failed transactions. No orders are placed.</p>`)
}
function ledger(csv){
 const r=analyze(data,s).run
 const head=['UTC open','USD close','Volume USD','Tokens sold','Cost USD','Net USD to date','Tokens left']
 const rows=r.ledger.map(d=>[new Date(d.t*1000).toISOString(),d.c,d.v,d.qty,d.cost,d.cash,d.left])
 if(csv){
  const a=document.createElement('a')
  const extra=['pool','start_usd','participation_pct','removed_pct','cost_bps','SOL_USD_end']
  a.href=URL.createObjectURL(new Blob([[head.concat(extra),...rows.map((row,i)=>row.concat(data.pools[s.pool].id,s.size,s.cap,s.shock,s.cost,r.ledger[i].s1))].map(row=>row.join(',')).join('\n')],{type:'text/csv'}))
  a.download='ExitLab-'+data.pools[s.pool].meta.base.symbol+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);return
 }
 show('<h2>Hourly fills</h2><p>'+s.hours+' hours · '+money(r.cash)+' net cash · '+money(r.mark)+' unsold · Data by <a href="https://www.coingecko.com/en/api">CoinGecko API</a></p><div style="overflow:auto"><table><tr>'+head.map(h=>'<th>'+h+'</th>').join('')+'</tr>'+rows.map(row=>'<tr>'+row.map((v,i)=>'<td>'+(i?v.toLocaleString('en-US',{maximumSignificantDigits:7}):v.slice(5,16).replace('T',' '))+'</td>').join('')+'</tr>').join('')+'</table></div>')
}
function action(id){
 const a=analyze(data,s)
 if(id==='refresh')return refresh()
 if(id==='source')return details()
 if(id==='ledger'||id==='csv')return ledger(id==='csv')
 if(id==='reset')s={...initial}
 if(id==='latest')s.start=-1
 if(id==='worst')s.start=a.worst
 if(id==='apply'){
  if(a.robust<100||a.robust>50000)return note('Capacity outside the $100–$50,000 slider range.')
  s.size=a.robust
 }
 if(id.startsWith('pool')){s.pool=+id.slice(4);s.start=-1}
 if(/^h\d/.test(id)){s.hours=+id.slice(1);s.start=-1}
 paint()
}
root.onclick=e=>{const el=e.target.closest('[data-act]');if(el)action(el.dataset.act)}
function slide(e){
 if(!drag)return
 const {id,min,max,step,matrix}=drag
 const x=new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix).x
 const f=Math.max(0,Math.min(1,id==='start'?(x-25)/752:(x-22)/270))
 const value=id==='size'?min*(max/min)**f:min+(max-min)*f
 s[id]=Math.round(value/step)*step;paint()
}
root.onpointerdown=e=>{
 const el=e.target.closest('[data-slide]')
 if(!el)return
 const {slide:id,min,max,step}=el.dataset
 drag={id,min:+min,max:+max,step:+step,matrix:el.getScreenCTM().inverse()}
 root.setPointerCapture(e.pointerId);slide(e)
}
root.onpointermove=slide
root.onlostpointercapture=root.onpointercancel=root.onpointerup=()=>drag=null
root.onkeydown=e=>{
 const {slide:id,act,min,max,step}=e.target.dataset
 if(act&&['Enter',' '].includes(e.key)){e.preventDefault();action(act);root.querySelector('[data-act="'+act+'"]')?.focus()}
 if(id&&e.key.startsWith('Arrow')){
  e.preventDefault()
  const v=+e.target.getAttribute('aria-valuenow')
  s[id]=Math.max(+min,Math.min(+max,v+(/Right|Up/.test(e.key)?1:-1)*step))
  paint();root.querySelector('[data-slide="'+id+'"]').focus()
 }
}
window.onresize=paint
paint()
