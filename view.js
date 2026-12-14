const fg='#f4f5f9',muted='#a5adc2',green='#bafa73',violet='#b3a1ff',panel='#161923',line='#313643',bg='#0d1017'
const money=x=>x.toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0})
const fmt=t=>new Date(t*1000).toISOString().slice(5,16).replace('T',' ')
const text=(x,y,t,size=14,color=fg,bold=false,anchor='start')=>'<text x="'+x+'" y="'+y+'" fill="'+color+'" font-size="'+size+'" font-weight="'+(bold?700:400)+'" text-anchor="'+anchor+'">'+t+'</text>'
const box=(x,y,w,h,c,r=0,stroke='none')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'" stroke="'+stroke+'"/>'
function draw(data,s,mobile=false){
 const a=analyze(data,s),{run,base,limits,start,rows}=a
 const n=limits.length,p=data.pools[s.pool],tag=p.meta.base.symbol.toUpperCase()
 const control=(id,x,y,w,h,label,sel=false)=>'<g data-act="'+id+'" role="button" tabindex="0" aria-label="'+label+'">'+box(x,y,w,h,sel?green:'#222735',8,sel?'none':line)+text(x+w/2,y+h/2+5,label,14,sel?bg:fg,true,'middle')+'</g>'
 let header='<path d="M32 43L47 21H58L43 43ZM49 43L64 21H75L60 43Z" fill="'+green+'"/>'+text(85,40,'ExitLab',24,fg,true)+text(189,39,'/    SOLANA',13,muted,true)
 header+=control('refresh',887,15,127,36,'Refresh data')+control('source',1026,15,142,36,'Data &amp; model')
 header+=text(32,109,'Can you exit in '+s.hours+' hours?',34,fg,true)+text(1168,104,'HISTORICAL REPLAY     /     '+new Date(data.at).toISOString().slice(0,10)+' UTC',13,muted,true,'end')
 let controls=box(0,0,314,638,panel,16,line)+text(22,36,'Scenario',20,fg,true)+control('reset',216,13,76,32,'Reset')
 controls+=text(22,76,'SOLANA POOL',12,muted,true)
 data.pools.forEach((q,i)=>controls+=control('pool'+i,22+i*92,89,86,37,q.meta.base.symbol.toUpperCase(),s.pool===i))
 controls+=text(22,151,tag+' / '+p.meta.quote.symbol+'   ·   '+p.dex,15,fg,true)
 const sliders=[['size','Position at open',money(s.size),100,50000,100],['cap','Share of hourly volume',s.cap+'%',.5,10,.5],['shock','Volume removed',s.shock+'%',0,100,5],['cost','All-in cost per fill',s.cost+' bps',0,300,5]]
 sliders.forEach(([id,label,value,min,max,step],i)=>{
   const y=204+80*i,ratio=id==='size'?Math.log(s.size/min)/Math.log(max/min):(s[id]-min)/(max-min)
   controls+=text(22,y,label,15)+text(292,y,value,16,green,true,'end')
   controls+='<g data-slide="'+id+'" data-y="'+(y+25)+'" data-min="'+min+'" data-max="'+max+'" data-step="'+step+'" role="slider" tabindex="0" aria-label="'+label+'" aria-valuenow="'+s[id]+'" aria-valuemin="'+min+'" aria-valuemax="'+max+'">'+box(22,y+23,270,5,line,2)+box(22,y+23,270*ratio,5,green,2)+'<circle cx="'+(22+270*ratio)+'" cy="'+(y+25)+'" r="8" fill="'+green+'"/>'+box(10,y+6,294,40,'transparent')+'</g>'
 })
 controls+=text(22,521,'Exit horizon',15)
 ;[6,12,24,48].forEach((v,i)=>controls+=control('h'+v,22+69*i,537,62,36,v+'h',v===s.hours))
 controls+=text(22,610,'Paper simulation   /   No wallet',14,muted)
 let body=box(0,0,802,393,panel,16,line)
 const metrics=[['Position sold',run.sold.toFixed(1)+'%',run.finish?'Completed in '+run.finish+'h':(100-run.sold).toFixed(1)+'% still held'],['Net proceeds',money(run.cash),money(run.fees)+' in assumed costs'],['Unsold value',money(run.mark),'Marked at last close']]
 metrics.forEach(([title,val,note],i)=>{
  const x=24+i*263
  body+=text(x,32,title,15,muted)+text(x,76,val,35,i===0?green:fg,true)+text(x,101,note,14,muted)
 })
 body+=box(24,122,754,1,line)+text(24,157,'Cumulative sales',18,fg,true)+text(778,156,'Share of starting tokens',13,muted,false,'end')
 const X=i=>74+i*697/s.hours,Y=v=>326-v*1.44
 for(let i=0;i<=100;i+=25)body+=box(74,Y(i),697,1,line)+text(61,Y(i)+5,i+'%',12,muted,false,'end')
 for(let i=0;i<=s.hours;i+=s.hours/6)body+=text(X(i),347,i+'h',12,muted,false,'middle')
 function path(r){return 'M74 326'+r.ledger.map((d,i)=>'H'+X(i+1)+'V'+Y(d.percent)).join('')}
 body+='<path d="'+path(run)+'V326Z" fill="url(#fade)"/><path d="'+path(base)+'" fill="none" stroke="'+violet+'" stroke-width="3" stroke-dasharray="6 4"/><path d="'+path(run)+'" fill="none" stroke="'+green+'" stroke-width="3"/>'
 body+=box(25,369,18,4,green)+text(52,376,'Stress  ·  '+s.shock+'% volume removed',14)+box(335,369,18,4,violet)+text(362,376,'Original volume  ·  '+(base.finish?base.finish+'h to exit':base.sold.toFixed(1)+'% sold'),14)
 let strip=box(0,0,802,225,panel,16,line)+text(24,35,'Rolling exit test',19,fg,true)+control('worst',486,13,154,35,'Weakest window',start===a.worst)+control('latest',650,13,128,35,'Latest',start===n-1)
 strip+=text(24,67,a.success+' of '+n+' windows fully sold   /   '+(a.success/n*100).toFixed(1)+'% completion',15,muted)
 const w=752/n
 strip+='<g data-slide="start" data-min="0" data-max="'+(n-1)+'" data-step="1" role="slider" aria-label="Replay window" tabindex="0" aria-valuenow="'+start+'" aria-valuemin="0" aria-valuemax="'+(n-1)+'">'
 limits.forEach((v,i)=>strip+=box(25+i*w,86,w+.1,32,v>=s.size?green:v>=s.size*.5?'#b3a1ff':'#f29172'))
 strip+=box(25+(start+.5)*w-3,80,6,44,bg,2,fg)+box(23,77,756,49,'transparent')+'</g>'
 strip+=text(24,145,fmt(rows[start].t)+' UTC start',14,fg,true)+text(778,145,'Green  100%      Violet  50–99%      Coral  &lt;50%',13,muted,false,'end')
 strip+=box(24,160,754,1,line)+text(24,196,'90% historical capacity',15,muted)+text(201,197,money(a.robust),19,fg,true)+control('apply',310,173,119,36,'Test size')+text(776,196,'vs. SOL   '+(run.vsSol>0?'+':'')+money(run.vsSol),17,fg,true,'end')
 const footer=control('ledger',32,797,154,40,'View fill ledger')+control('csv',198,797,127,40,'Export CSV')+'<a href="https://www.coingecko.com/en/api" target="_blank">'+text(1168,823,'Data by CoinGecko API',15,green,true,'end')+'</a>'
 const group=(x,y,z,content)=>'<g transform="translate('+x+' '+y+') scale('+z+')">'+content+'</g>'
 if(mobile) header=header.split('data-act="refresh"')[0].slice(0,-3)+control('refresh',324,14,147,38,'Refresh data')+control('source',485,14,157,38,'Data &amp; model')+text(32,102,'Can you exit in '+s.hours+' hours?',32,fg,true)
 const layout=mobile?group(0,0,.78,header)+group(42,100,1.4,controls)+group(0,1010,.65,body)+group(0,1280,.65,strip)+control('ledger',8,1440,160,50,'View fill ledger')+control('csv',180,1440,120,50,'Export CSV')+'<a href="https://www.coingecko.com/en/api">'+text(514,1471,'Data by CoinGecko API',16,green,true,'end')+'</a>':header+group(32,140,1,controls)+group(366,140,1,body)+group(366,553,1,strip)+footer
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+(mobile?'524 1520':'1200 860')+'" font-family="Arial, sans-serif"><defs><linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop stop-color="'+green+'" stop-opacity=".26"/><stop offset="1" stop-color="'+green+'" stop-opacity=".02"/></linearGradient></defs>'+box(0,0,1200,1520,bg)+layout+'</svg>'
}
