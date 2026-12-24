const fs=require('fs');require('./app/engine.js');require('./app/ai.js');const {Eng,Ai}=globalThis;
const I=JSON.parse(fs.readFileSync('raw/cards.json')),T=JSON.parse(fs.readFileSync('raw/tokens.json')),M=JSON.parse(fs.readFileSync('raw/decks.json'));
const SC={};for(let i=0;i<48;i++)Object.assign(SC,JSON.parse(fs.readFileSync(`raw/c/${i}.json`)));const DK={};for(let i=0;i<24;i++)Object.assign(DK,JSON.parse(fs.readFileSync(`raw/d/${i}.json`)));
const C={};const def=i=>C[i]||(C[i]=Eng.compile(I[i][0],I[i],SC[I[i][0]]));
const deck=k=>({cmd:def(M[k][0]),list:DK[k].flatMap(x=>Array.isArray(x)?Array(x[0]).fill(def(x[1])):[def(x)])});
module.exports={I,T,M,SC,DK,def,deck};
if(require.main===module)(async()=>{const N=+process.argv[2]||50,s0=+process.argv[3]||1,fix=process.argv[4];let err={},turns=[],why={},to=0,wins={},t0=Date.now(),lastE='';
for(let g=0;g<N;g++){const n=4+(g%3),R=k=>Math.floor((((s0+g)*7919+k*104729)%99991)/99991*M.length);const ks=Array.from({length:n},(_,k)=>R(k+1));if(fix!=null)ks[g%n]=+fix;
const G=new Eng.Game({seed:s0+g,tokens:T,maxTurns:160,seats:ks.map((k,i)=>({name:'B'+i,...deck(k)}))});G.ai=new Ai(G);
try{const r=await G.play();if(!r)to++;else{turns.push(r.turn/n);const w=r.why.replace(/ .*/,'');why[w]=(why[w]||0)+1;if(fix!=null&&r.w===g%n)wins.fix=(wins.fix||0)+1}for(const p of G.P)if(p.why)wins[p.why]=(wins[p.why]||0)+1}catch(e){const k=e.message+' @ '+(e.stack.split('\n')[1]||'').trim().slice(0,90);err[k]=(err[k]||0)+1;lastE=e.stack}}
turns.sort((a,b)=>a-b);console.log({N,ms:(Date.now()-t0)/N|0,to,medRounds:turns[turns.length>>1],p10:turns[turns.length*.1|0],p90:turns[turns.length*.9|0],why,wins});console.log(err);if(lastE)console.log(lastE.slice(0,700))})();
