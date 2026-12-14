const assert=require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm')
for(const name of ['snapshot','engine','view'])vm.runInThisContext(fs.readFileSync(name+'.js','utf8'))
const fake=[{o:10,c:10,v:100,s0:20,s1:20},{o:10,c:5,v:100,s0:20,s1:20}]
const check=replay(fake,{size:40,cap:10,cost:100,hours:2,shock:0},0)
assert.equal(check.cash,19.8)
assert.equal(check.mark,5)
assert.equal(check.sold,75)
assert.equal(check.limit,30)
assert.equal(check.finish,null)
for(const pool of [0,1,2])for(const hours of [6,12,24,48])for(const shock of [0,60,100]){
 const s={...initial,pool,hours,shock},a=analyze(snapshot,s)
 assert.equal(a.limits.length,337-hours)
 assert.ok(a.limits.filter(v=>v>=a.robust).length>=.9*a.limits.length)
 assert.ok(a.run.sold<=a.base.sold+1e-9)
 if(shock===100)assert.equal(a.run.cash,0)
 for(const r of [a.run,a.base]){
  assert.ok(Math.abs(r.units-r.ledger.reduce((v,f)=>v+f.qty,0)-r.ledger.at(-1).left)<1e-5)
  assert.ok(r.ledger.every((f,i)=>!i||f.cash>=r.ledger[i-1].cash))
 }
 for(const mobile of [false,true])assert.doesNotMatch(draw(snapshot,s,mobile),/NaN|undefined|Infinity/)
}
console.log('36 replay configurations and hand-calculated fixture passed')
