/* Checks hand ranking against a separate, slow, obviously-correct ranker on many random hands. */
const C=require('../js/cards.js');
let fails=0;const ok=(c,m)=>{if(!c){fails++;console.log('FAIL',m)}};

/* reference: rank exactly 5 cards by grouping, then take the best of every 5-card choice */
function ref5(cs){
  const r=cs.map(C.rank).sort((a,b)=>b-a),s=cs.map(C.suit);
  const flush=s.every(x=>x===s[0]);
  const u=[...new Set(r)];let st=0;
  if(u.length===5){if(u[0]-u[4]===4)st=u[0];else if(u.join()==='14,5,4,3,2')st=5}
  const g={};r.forEach(x=>g[x]=(g[x]||0)+1);
  const groups=Object.entries(g).map(([k,v])=>[v,+k]).sort((a,b)=>b[0]-a[0]||b[1]-a[1]);
  const shape=groups.map(x=>x[0]).join('');
  let cat;
  if(st&&flush)cat=8;else if(shape==='41')cat=7;else if(shape==='32')cat=6;else if(flush)cat=5;else if(st)cat=4;else if(shape==='311')cat=3;else if(shape==='221')cat=2;else if(shape==='2111')cat=1;else cat=0;
  const tb=(cat===8||cat===4)?[st]:groups.map(x=>x[1]);
  return [cat,...tb];
}
const cmp=(a,b)=>{for(let i=0;i<Math.max(a.length,b.length);i++){const x=a[i]||0,y=b[i]||0;if(x!==y)return x-y}return 0};
function refBest(cs){let best=null;const n=cs.length;for(let a=0;a<n;a++)for(let b=a+1;b<n;b++)for(let c=b+1;c<n;c++)for(let d=c+1;d<n;d++)for(let e=d+1;e<n;e++){const v=ref5([cs[a],cs[b],cs[c],cs[d],cs[e]]);if(!best||cmp(v,best)>0)best=v}return best}

/* 1. pairs of random 7-card hands must compare the same way under both rankers */
const rand=C.rng(12345);let n=0;
for(let i=0;i<60000;i++){
  const d=C.deck(rand),a=d.slice(0,7),b=d.slice(7,14);
  const sa=C.score(a),sb=C.score(b),ra=refBest(a),rb=refBest(b);
  ok(C.cat(sa)===ra[0],'category '+a.map(C.short).join(' ')+' got '+C.cat(sa)+' want '+ra[0]);
  ok(Math.sign(sa-sb)===Math.sign(cmp(ra,rb)),'compare '+a.map(C.short)+' vs '+b.map(C.short));
  n++;
}
/* 2. also 5- and 6-card hands (Five-Card Draw and partial boards) */
for(let i=0;i<20000;i++){const d=C.deck(rand),k=5+(i&1),a=d.slice(0,k),b=d.slice(10,10+k);ok(Math.sign(C.score(a)-C.score(b))===Math.sign(cmp(refBest(a),refBest(b))),'short hands '+a.map(C.short)+' vs '+b.map(C.short))}

/* 3. how often each hand comes up in 7 cards should match the known odds */
const freq=new Array(9).fill(0),N=400000;
for(let i=0;i<N;i++){const d=C.deck(rand);freq[C.cat(C.score(d.slice(0,7)))]++}
const want=[.1741,.4383,.2350,.0483,.0462,.0303,.0260,.00168,.000311];
freq.forEach((f,i)=>{const p=f/N,tol=Math.max(.002,want[i]*.08);ok(Math.abs(p-want[i])<tol,`${C.CAT[i]} frequency ${p.toFixed(5)} want ${want[i]}`)});

/* 4. hand-picked cases */
const P=C.parse,S=t=>C.score(P(t)),N2=t=>C.name(S(t));
ok(N2('Ah 2d 3c 4s 5h 9d Kc')==='Straight, Five high','wheel');
ok(N2('As 2s 3s 4s 5s 9d Kc')==='Straight flush, Five high','steel wheel');
ok(N2('As Ks Qs Js 10s 9s 8s')==='Royal flush','royal with extra suited cards');
ok(N2('Kh Kd Ks 7c 7d 7h 2s')==='Full house, Kings full of Sevens','two trips');
ok(N2('Qh Qd 8s 8c 4d 4h As')==='Two pair, Queens and Eights','three pairs');
ok(S('Qh Qd 8s 8c 4d 4h As')>S('Qh Qd 8s 8c 4d 4h Ks'),'three pairs: kicker beats the third pair');
ok(S('2h 5h 7h 9h Jh')>S('2s 3s 4s 5s 7s'),'flush: Jack high beats Seven high');
ok(S('9h 9d 9s 9c Ah 2d 3c')>S('9h 9d 9s 9c Kh Qd Jc'),'quad kicker');
ok(S('2h 5h 7h 9h Jh Qh 3h')>S('2h 5h 7h 9h Jh 10h 3h'),'flush uses top five suited cards');
ok(S('As Ad Kc Kh 5s 5c 2d')===S('As Ad Kc Kh 5h 5d 2c'),'equal two pair ties');
ok(S('6c 7d 8h 9s 10c Jd 2h')>S('6c 7d 8h 9s 10c 2d 3h'),'higher straight');
ok(N2('Ac Kd 9h 7s 4c 3d 2h')==='Ace high','high card');
ok(C.best5(P('Ah Kh Qh Jh 10h 2c 3d')).length===5,'best five');
ok(JSON.stringify(C.best5(P('Ah Kh Qh Jh 10h 2c 3d')).sort())===JSON.stringify(P('Ah Kh Qh Jh 10h').sort()),'best five are the royal');

/* 5. win chances: well-known matchups */
const e1=C.equity(P('As Ad'),[],1,40000,C.rng(7));ok(Math.abs(e1-.852)<.01,'AA vs random '+e1);
const e2=C.equity(P('7d 2c'),[],1,40000,C.rng(8));ok(Math.abs(e2-.346)<.012,'72o vs random '+e2);
const e3=C.equity(P('As Ad'),[],5,20000,C.rng(9));ok(Math.abs(e3-.49)<.02,'AA vs 5 random '+e3);
const e4=C.equity(P('Ah Kh'),P('2h 7h Qc'),1,30000,C.rng(10));ok(e4>.6&&e4<.75,'nut flush draw + overs on flop '+e4);
const e5=C.equity(P('As Ks'),P('Ad Ac Ah Kd Kc'),1,2000,C.rng(11));ok(e5>.99,'four aces on board with king kicker '+e5);

console.log(`cards: ${n} random hand pairs checked, ${fails} failures`);
process.exit(fails?1:0);
