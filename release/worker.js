/* Bot training room. Runs bot-against-bot games with the decks of the current table; nothing is downloaded. */
importScripts('engine.js','ai.js');
const BASE=Ai.BASE,K=Object.keys(BASE),rnd=Math.random,gau=()=>Math.sqrt(-2*Math.log(rnd()+1e-12))*Math.cos(6.283185*rnd());
const scale=Ai.scale,NN=['tw','kwv','thPow','thPerm','thHand','thLand','thLife','atkThr','atkKill','home','late','over','hold','wipe','cmc','pw','cw','hd','lf','dg','mx','ol'];
let D=[],TOK={},champ,tab,run=false,hum,prior={};
async function game(brains,know){const n=brains.length,pick=[...D];for(let i=pick.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[pick[i],pick[j]]=[pick[j],pick[i]]}const seats=pick.slice(0,n).map((d,i)=>({name:'B'+i,...d}));const g=new Eng.Game({seed:Math.floor(rnd()*2**31)+1,tokens:TOK,maxTurns:140,seats});g.ai=new Ai(g,brains,know);const r=await g.play();if(r)Ai.tally(tab,g);return r?r.w:-1}
const yieldNow=()=>new Promise(r=>setTimeout(r,0));
async function loop(){let gen=champ.gen||0;while(run){const know={...prior,...Ai.learn(tab)},S=Object.fromEntries(K.map(k=>[k,0]));let n=0;const NA=160,NB=200;
const mim=gen%2===1&&hum&&hum.n>=40&&Object.keys(hum.S).length>0;
/* 1. every seat plays a slightly different copy: see which nudges win */
for(let q=0;q<NA&&run&&!mim;q++){const m=Math.min(D.length,4),E=Array.from({length:m},()=>Object.fromEntries(K.map(k=>[k,gau()])));const w=await game(E.map(e=>Object.fromEntries(K.map(k=>[k,champ.w[k]+e[k]*.8*scale(k)]))),know);if(w>=0){E.forEach((e,i)=>{const y=(i===w?1:0)-1/m;for(const k of K)S[k]+=y*e[k]});n+=m}if(q%5===4){postMessage({t:'p',ph:'ลองวิธีเล่น',q:q+1,of:NA});await yieldNow()}}if(!run)break;
const c={};for(const k of K){const z=mim?2*(hum.S[k]||0)/Math.sqrt(hum.n):S[k]/Math.sqrt(n)/.43;c[k]=champ.w[k]+(.4+.6*rnd())*scale(k)*Math.tanh(z/2);if(c[k]<0&&NN.includes(k))c[k]=0}
/* 2. the challenger only replaces the champion if it wins clearly more than its share */
let w=0,e=0,v=0,g=0;for(;g<NB&&run;g++){const m=Math.min(D.length,4),b=Array.from({length:m},(_,i)=>i<m/2);b.sort(()=>rnd()-.5);const r=await game(b.map(x=>x?c:champ.w),know);if(r<0)continue;const p=b.filter(x=>x).length/m;e+=p;v+=p*(1-p);w+=b[r]?1:0;if(g%5===4){postMessage({t:'p',ph:mim?'ลองเล่นแบบเรา แข่งกับแชมป์':'แข่งกับแชมป์',q:g+1,of:NB,w,e});await yieldNow()}}if(!run)break;
const z=(w-e)/Math.sqrt(v||1),ok=z>1.64;gen++;if(ok)champ.w=c;champ.gen=gen;postMessage({t:'gen',gen,ok,w,e:Math.round(e),g,z:+z.toFixed(2),champ:champ.w,tab,mim,games:(mim?0:NA)+NB})}postMessage({t:'stop',tab})}
/* the shipped bot against the very first one, half the seats each */
async function proof(N){let w=0,e=0,v=0,g=0;for(;g<N&&run;g++){const m=Math.min(D.length,4),b=Array.from({length:m},(_,i)=>i<m/2);for(let i=m-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[b[i],b[j]]=[b[j],b[i]]}const r=await game(b.map(x=>x?champ.w:BASE),{});if(r<0)continue;const p=b.filter(x=>x).length/m;e+=p;v+=p*(1-p);w+=b[r]?1:0;if(g%5===4){postMessage({t:'pf',w,e,g:g+1,of:N,z:(w-e)/Math.sqrt(v||1)});await yieldNow()}}run=false;postMessage({t:'pf',w,e,g,of:N,z:(w-e)/Math.sqrt(v||1),end:1})}
onmessage=e=>{const m=e.data;if(m.t==='start'){TOK=m.tok;for(const t in TOK)delete TOK[t]._d;const def=([row,scr])=>Eng.compile(row[0],row,scr);D=m.decks.map(d=>({cmd:def(d.cmd),list:(()=>{const C=d.cards.map(def);return d.list.map(i=>C[i])})()}));champ=m.champ;hum=m.hum;prior=m.prior||{};tab=m.tab||{};if(!run){run=true;(m.proof?proof(m.proof):loop()).catch(x=>postMessage({t:'err',m:x.message}))}}else run=false};
