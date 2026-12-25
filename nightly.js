// Daily bot training. node nightly.js [minutes]
// 1) every seat plays a nudged copy of the champion; evidence adds up day after day until the champion changes
// 2) a challenger built from that evidence must beat the champion twice, on fresh games, to replace it
const fs=require('fs'),{fork}=require('child_process'),os=require('os');
const {T,M,deck}=require('./simtest.js');const {Eng,Ai}=globalThis,BASE=Ai.BASE,K=Object.keys(BASE);
const NN=['tw','kwv','thPow','thPerm','thHand','thLand','thLife','atkThr','atkKill','home','late','over','hold','wipe','cmc','pw','cw','hd','lf','dg','mx','ol'];
function rng(sd){const f=()=>{sd=sd+0x6D2B79F5|0;let t=Math.imul(sd^sd>>>15,sd|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296};f.gau=()=>Math.sqrt(-2*Math.log(f()+1e-12))*Math.cos(6.283185*f());return f}
async function game(seed,W,r){const ks=W.map(()=>2+Math.floor(r()*(M.length-2)));const G=new Eng.Game({seed,tokens:T,maxTurns:150,seats:ks.map((k,i)=>({name:'B'+i,...deck(k)}))});G.ai=new Ai(G,W);const x=await G.play();return x?x.w:-1}
async function explore(m){const r=rng(m.seed),S=Object.fromEntries(K.map(k=>[k,0])),end=Date.now()+m.ms;let n=0,g=0,err=0;while(Date.now()<end){const p=4+g%3,E=Array.from({length:p},()=>Object.fromEntries(K.map(k=>[k,r.gau()])));let w=-1;try{w=await game(m.seed+g,E.map(e=>Object.fromEntries(K.map(k=>[k,m.champ[k]+.8*Ai.scale(k)*e[k]]))),r)}catch(e){err++;console.error('ERR',m.seed+g,e.message,(e.stack.split('\n')[1]||'').trim())}g++;if(w<0)continue;E.forEach((e,i)=>{const y=(i===w?1:0)-1/p;for(const k of K)S[k]+=y*e[k]});n+=p}return{S,n,g,err}}
async function duel(m){const r=rng(m.seed),end=Date.now()+m.ms;let w=0,e=0,v=0,g=0,err=0;while(Date.now()<end){const n=4+g%3,b=Array.from({length:n},(_,i)=>i<(n>>1)+(n%2&&g%2?1:0));for(let i=n-1;i>0;i--){const j=Math.floor(r()*(i+1));[b[i],b[j]]=[b[j],b[i]]}let x=-1;try{x=await game(m.seed+g,b.map(q=>q?m.chal:m.champ),r)}catch(q){err++;console.error('ERR',m.seed+g,q.message,(q.stack.split('\n')[1]||'').trim())}g++;if(x<0)continue;const p=b.filter(q=>q).length/n;e+=p;v+=p*(1-p);w+=b[x]?1:0}return{w,e,v,g,err}}
if(process.send){process.on('message',async m=>{process.send(await(m.job==='explore'?explore:duel)(m));process.exit()});}
else(async()=>{const min=+process.argv[2]||40,ncpu=os.cpus().length,F='state.json';
const st=fs.existsSync(F)?JSON.parse(fs.readFileSync(F)):{champ:{...BASE},gen:0,S:{},n:0,games:0,days:[]};st.champ={...BASE,...st.champ};const seed=Date.now()%1e9|0;
const all=(m,off)=>Promise.all(Array.from({length:ncpu},(_,i)=>new Promise((ok,no)=>{const c=fork(__filename,[],{stdio:'inherit'});let r;c.on('message',x=>r=x);c.on('exit',()=>r?ok(r):no(Error('worker died')));c.send({...m,seed:seed+off+i*5e6})})));
const sum=(L,k)=>L.reduce((a,x)=>a+x[k],0),ms=q=>min*6e4*q;
const A=await all({job:'explore',champ:st.champ,ms:ms(.5)},0);for(const k of K)st.S[k]=(st.S[k]||0)+A.reduce((a,x)=>a+x.S[k],0);st.n+=sum(A,'n');
const chal={};for(const k of K){const z=st.S[k]/Math.sqrt(st.n||1)/.41;chal[k]=st.champ[k]+.9*Ai.scale(k)*Math.tanh(z/2);if(chal[k]<0&&NN.includes(k))chal[k]=0}
const fight=async(q,off)=>{const D=await all({job:'duel',champ:st.champ,chal,ms:ms(q)},off);const w=sum(D,'w'),e=sum(D,'e');return{w,e:+e.toFixed(1),g:sum(D,'g'),err:sum(D,'err'),z:+((w-e)/Math.sqrt(sum(D,'v')||1)).toFixed(2)}};
const d1=await fight(.25,1e8);const d2=d1.z>1.64?await fight(.25,2e8):null,ok=!!d2&&d2.z>1.64;
if(ok)st.vs=null;const day={date:new Date(Date.now()+7*36e5).toISOString().slice(0,10),explore:sum(A,'g'),evidence:st.n,first:d1,second:d2,newChampion:ok,errors:sum(A,'err')+d1.err+(d2?d2.err:0)};
st.games+=day.explore+d1.g+(d2?d2.g:0);if(ok){st.champ=chal;st.gen++;st.S={};st.n=0}st.days.push(day);st.days=st.days.slice(-400);
// each new champion is also measured against the very first bot, so the app can show whether it really improved
if(st.gen&&!st.vs){const D=await all({job:'duel',champ:{...BASE},chal:st.champ,ms:ms(.1)},3e8),w=sum(D,'w'),e=sum(D,'e');st.vs={w,e:+e.toFixed(1),g:sum(D,'g'),z:+((w-e)/Math.sqrt(sum(D,'v')||1)).toFixed(2)}}
fs.writeFileSync(F,JSON.stringify(st,null,1));fs.writeFileSync('brain.json',JSON.stringify({w:st.gen?st.champ:{},gen:st.gen,human:{},games:st.games,date:day.date,vs:st.vs||null}));
const row=d=>`| ${d.date} | ${d.explore+d.first.g+(d.second?d.second.g:0)} | ${d.first.w} / ${d.first.e} | ${d.second?d.second.w+' / '+d.second.e:'-'} | ${d.newChampion?'ได้แชมป์ใหม่':'แชมป์เดิม'} |`;
fs.writeFileSync('RESULTS.md',`# ผลฝึกบอท\n\nแชมป์รุ่นที่ ${st.gen} · เล่นไปแล้ว ${st.games.toLocaleString('en')} เกม${st.vs?` · เทียบบอทตัวแรก ชนะ ${st.vs.w}/${st.vs.g} ถ้าเก่งเท่ากันจะได้ ${st.vs.e}`:''}\n\n| วันที่ | เกม | แข่งรอบแรก ชนะ / ถ้าเก่งเท่ากัน | แข่งรอบยืนยัน | ผล |\n|---|---|---|---|---|\n${[...st.days].reverse().map(row).join('\n')}\n`);console.log(day)})();
