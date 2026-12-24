/* Deck analysis: what each card does (read from its rules script), and plain odds. Estimates, not a grade. */
(function(root){const E=root.Eng,{subOf,mvOf,parseCost}=E;
const RT=[['land','แลนด์'],['ramp','เร่งมานา'],['draw','จั่ว'],['kill','กำจัดเป้าหมาย'],['wipe','ล้างสนาม'],['stop','ค้านเวท'],['rest','แผนของเด็ค']];
/* every effect on a card, following sub-effects, modes and triggers */
function effs(d){const L=[],seen=new Set(),go=(a,k=0)=>{for(;a&&k<14;k++){if(seen.has(a))return;seen.add(a);L.push(a);for(const n of(a.Choices||'').split(','))if(a.api==='Charm'&&n)go(subOf(d,n),k+1);if(a.Execute)go(subOf(d,a.Execute),k+1);a=subOf(d,a.SubAbility)}};go(d.sp);d.ab.forEach(a=>go(a));d.tr.forEach(t=>go(subOf(d,t.Execute)));return L}
function roles(d){const r=new Set();if(d.types.includes('Land')){r.add('land');return r}const L=effs(d);if(d.m||L.some(a=>a.api==='Mana'||a.api==='ManaReflected')||L.some(a=>a.api==='ChangeZone'&&/Library/.test(a.Origin||'')&&/Land|Forest|Plains|Island|Swamp|Mountain/.test(a.ChangeType||''))||d.st.some(s=>s.AdjustLandPlays))r.add('ramp');
for(const a of L){const self=/Self/.test(a.Defined||'');if(a.api==='Draw'&&!/Opponent/.test(a.Defined||''))r.add('draw');if(a.api==='Dig'&&/Hand/.test(a.DestinationZone||'Hand')||a.api==='Connive'||a.api==='Investigate')r.add('draw');if(a.api==='Counter')r.add('stop');
if(/^(DestroyAll|DamageAll|SacrificeAll)$/.test(a.api)||a.api==='ChangeZoneAll'&&/Battlefield/.test(a.Origin||'')||a.api==='PumpAll'&&/^-/.test(a.NumDef||''))r.add('wipe');
const t=a.ValidTgts||'',mine=/YouCtrl/.test(t)&&!/YouDontCtrl/.test(t);if(t&&!mine&&!self){if(/^(Destroy|GainControl|Fight)$/.test(a.api)||a.api==='ChangeZone'&&/Battlefield/.test(a.Origin||'')&&/Exile|Hand|Library/.test(a.Destination||'')||a.api==='DealDamage'&&/Creature|Any|Permanent/.test(t)||a.api==='Pump'&&/^-/.test(a.NumDef||''))r.add('kill')}if(a.api==='Sacrifice'&&/Opponent|Player.Opponent/.test(a.Defined||t))r.add('kill')}
if(d.kx.Overload&&(r.has('kill')))r.add('wipe');if(!r.size)r.add('rest');return r}
const ORD=['land','wipe','stop','kill','ramp','draw','rest'],main=d=>{const r=roles(d);return ORD.find(k=>r.has(k))};
/* chance of at least k hits when drawing n cards from N with K hits */
function atLeast(N,K,n,k){const lc=(a,b)=>{let s=0;for(let i=0;i<b;i++)s+=Math.log((a-i)/(i+1));return s};let p=0;for(let i=k;i<=Math.min(K,n);i++)if(n-i<=N-K)p+=Math.exp(lc(K,i)+lc(N-K,n-i)-lc(N,n));return Math.min(1,p)}
/* Wizards' Game Changers list as shown on playgroup.gg, December 2026 */
const GC=new Set("Aura Shards|Ad Nauseam|Ancient Tomb|Bolas's Citadel|Braids, Cabal Minion|Chrome Mox|Crop Rotation|Cyclonic Rift|Demonic Consultation|Demonic Tutor|Displacer Kitten|Drannith Magistrate|Enlightened Tutor|Entomb|Farewell|Field of the Dead|Fierce Guardianship|Force of Will|Gaea's Cradle|Gamble|Gemstone Caverns|Gifts Ungiven|Glacial Chasm|Grand Arbiter Augustin IV|Grim Monolith|Griselbrand|Humility|Imperial Seal|Intuition|Jeska's Will|Lion's Eye Diamond|Mana Drain|Mana Vault|Mishra's Workshop|Mox Amber|Mox Diamond|Mox Opal|Mystical Tutor|Narset, Parter of Veils|Natural Order|Necropotence|Notion Thief|Opposition Agent|Orcish Bowmasters|Rhystic Study|Seedborn Muse|Serra's Sanctum|Smothering Tithe|Survival of the Fittest|Sylvan Primordial|Tainted Pact|Teferi's Protection|Tergrid, God of Fright|Thassa's Oracle|The One Ring|The Tabernacle at Pendrell Vale|Underworld Breach|Vampiric Tutor|Worldly Tutor".split('|'));
function analyse(d){const L=d.list,N=L.length,n=Object.fromEntries(RT.map(r=>[r[0],0])),spells=L.filter(x=>!x.types.includes('Land'));for(const x of L)for(const k of roles(x))n[k]++;
const ci=[...new Set([...(d.cmd.ci||'')])].filter(c=>'WUBRG'.includes(c)),pips=Object.fromEntries(ci.map(c=>[c,0])),src=Object.fromEntries(ci.map(c=>[c,0]));for(const x of[d.cmd,...spells])for(const p of parseCost(x.cost,0).p)for(const c of p)if(c in pips)pips[c]+=1/p.length;for(const x of L)if(x.m)for(const c of ci)if(x.m.includes(c))src[c]++;
const mv=spells.reduce((a,x)=>a+mvOf(x),0)/(spells.length||1);
return{N,n,mv,pips,src,gc:[d.cmd,...L].filter(x=>GC.has(x.n.split(' // ')[0])).map(x=>x.n),
 keep:atLeast(N,n.land,7,2)-atLeast(N,n.land,7,6),lands:[2,3,4,5].map(t=>[t,atLeast(N,n.land,7+t,t)]),see:k=>atLeast(N,n[k],7+4,1)}}
root.An={RT,roles,main,analyse,atLeast};
})(typeof self!=='undefined'?self:globalThis);
