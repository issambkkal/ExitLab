'use strict'
const poolURL = id => 'https://api.geckoterminal.com/api/v2/networks/solana/pools/'+id+'/ohlcv/hour?aggregate=1&limit=337&currency=usd&include_empty_intervals=true'
const solURL='https://api.coingecko.com/api/v3/coins/solana/market_chart?vs_currency=usd&days=15'
const initial={pool:0, size:8000, cap:2, shock:60, cost:50, hours:24, start:-1}
function historyFor(data,index){
  const raw=data.pools[index].data.attributes.ohlcv_list
  const rows=raw.filter(r=>r[0]+3600<=data.at/1000).sort((a,b)=>a[0]-b[0]).slice(-336)
  if(rows.length<48||rows.some(([t,o,h,l,c,v],i)=>![t,o,h,l,c,v].every(Number.isFinite)||t%3600||l<=0||l>Math.min(o,c)||h<Math.max(o,c)||v<0||(i&&t-rows[i-1][0]!==3600)))throw Error('Incomplete or invalid hourly pool history')
  const prices=data.prices
  if(!prices.length||prices.some(([t,p],i)=>!Number.isFinite(t)||!Number.isFinite(p)||p<=0||(i&&t<=prices[i-1][0])))throw Error('Invalid SOL history')
  // Use only reference prices already observable at each boundary.
  let j=0
  function sol(t){
    while(j+1<prices.length&&prices[j+1][0]<=t*1000) j++
    const age=t*1000-prices[j][0]
    if(age<0||age>5400000)throw Error('SOL and pool history do not overlap')
    return prices[j][1]
  }
  return rows.map(([t,o,h,l,c,v])=>({t,o,h,l,c,v,s0:sol(t),s1:sol(t+3600)}))
}
function replay(rows,s,start,shock=s.shock){
  const first=rows[start],units=s.size/first.o
  let left=units,cash=0,fees=0,capacity=0,finish=null
  const ledger=[]
  for(let i=0;i<s.hours;i++){
    const r=rows[start+i]
    const room=r.v*(1-shock/100)*s.cap/100/r.c
    capacity+=room
    const qty=Math.min(left,room),gross=qty*r.c,cost=gross*s.cost/10000
    fees+=cost
    cash+=gross-cost
    left-=qty
    if(left<=units*1e-12){left=0;finish??=i+1}
    ledger.push({...r,qty,cost,cash,left,percent:100*(1-left/units)})
  }
  const last=ledger.at(-1),mark=left*last.c
  return {ledger,finish,cash,fees,mark,sold:last.percent,limit:capacity*first.o,
    vsSol:cash+mark-s.size*last.s1/first.s0,units,start}
}
function analyze(data,s){
  const rows=historyFor(data,s.pool)
  const limits=[]
  for(let i=0;i<=rows.length-s.hours;i++)limits.push(replay(rows,s,i).limit)
  const n=limits.length,sorted=limits.slice().sort((a,b)=>a-b)
  const worst=limits.indexOf(sorted[0])
  const start=s.start<0?n-1:Math.min(s.start,n-1)
  return {rows,limits,worst,start,success:limits.filter(x=>x>=s.size-1e-8).length,
    robust:Math.floor(sorted[Math.floor(n*.1)]),base:replay(rows,s,start,0),run:replay(rows,s,start)}
}
