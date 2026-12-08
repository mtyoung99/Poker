/* Plays thousands of hands of every game with computer players and random players,
   checking after every action that chips add up and the rules were followed. */
global.Cards=require('../js/cards.js');global.Engine=require('../js/engine.js');
const C=Cards,E=Engine,B=require('../js/bots.js');
let fails=0,checks=0;const bad=[];
const ok=(c,m)=>{checks++;if(!c){fails++;if(bad.length<25)bad.push(m)}};

function randomAction(T,rand){
  const L=E.legal(T);
  if(L.draw){const n=(rand()*4)|0,idx=[];while(idx.length<n){const k=(rand()*5)|0;if(!idx.includes(k))idx.push(k)}return{t:'draw',idx}}
  if(L.bring!=null)return rand()<.5?{t:'bring'}:{t:'complete'};
  const r=rand();
  if(r<.15&&L.fold)return{t:'fold'};
  if(r<.45&&L.raise){const{min,max}=L.raise;const to=rand()<.25?max:min+Math.floor(rand()*(max-min+1));return{t:'raise',to}}
  return L.check?{t:'check'}:{t:'call'};
}

function playTable(v,struct,fmt,nPlayers,hands,seed,mode){
  const rand=C.rng(seed);
  const bots=B.PEOPLE.slice(0,nPlayers-1);
  const T=E.create({v,struct,fmt,bots,stack:fmt==='tour'?1500:2000,every:4});
  let money=T.p.reduce((a,p)=>a+p.chips,0);
  const tag=()=>`${v}/${struct}/${fmt}/seed${seed}/hand${T.handNo}`;
  let played=0;
  for(let h=0;h<hands&&!T.over;h++){
    if(T.fmt==='cash'&&T.p[0].chips<=0){T.p[0].chips=T.buyin;money+=T.buyin}
    E.startHand(T,rand);played++;
    const start=T.p.map(p=>p.startHandChips);
    // forced bets
    const vd=E.V[v];
    let steps=0,lastStreet=-1;
    while(T.phase==='bet'||T.phase==='draw'){
      if(++steps>400){ok(false,'hand never ended '+tag());break}
      const p=T.p[T.toAct];
      ok(p&&!p.out&&!p.folded,'toAct is a live player '+tag());
      if(T.phase==='bet')ok(!p.allIn,'all-in player asked to bet '+tag());
      const L=E.legal(T);ok(!!L,'legal moves exist '+tag());
      if(L.raise){
        ok(L.raise.min<=L.raise.max,'raise range '+tag());
        ok(L.raise.max<=p.bet+p.chips,'raise within stack '+tag());
        if(struct==='pl'){const owe=T.curBet-p.bet;ok(L.raise.max<=Math.max(L.raise.min,T.curBet+E.potTotal(T)+owe),'pot limit '+tag())}
        if(struct==='fl'&&L.raise.min<p.bet+p.chips){const sz=E.betSize(T);ok(L.raise.min===L.raise.max,'fixed size '+tag());ok((L.raise.min-T.curBet===sz)||(T.curBet<sz&&L.raise.min===sz),'fixed step '+tag()+' '+L.raise.min+' '+T.curBet+' '+sz)}
      }
      const a=(mode==='bots'||(mode==='mix'&&T.toAct%2))?B.decide(T,T.toAct,1+(T.toAct%3),rand):randomAction(T,rand);
      const before=T.curBet,rb=T.raises;
      if(a.t==='draw')E.drawCards(T,a.idx);else E.act(T,a);
      if(struct==='fl'&&T.phase==='bet'&&T.p.filter(E.live).length>2)ok(T.raises<=4,'fixed limit cap '+tag());
      void before;void rb;
      // chips are never created or lost
      const now=T.p.reduce((s,q)=>s+q.chips+q.bet,0)+T.pot;
      ok(now===money,`chips add up ${tag()} ${now} vs ${money}`);
      ok(T.p.every(q=>q.chips>=0),'no negative stacks '+tag());
      if(T.phase==='bet'&&T.street!==lastStreet){lastStreet=T.street}
    }
    ok(T.phase==='done','hand finished '+tag());
    const R=T.result;
    // pots: the total paid out equals what went in
    const paid=R.pots.reduce((a,x)=>a+x.amt,0),inn=T.p.reduce((a,p)=>a+p.total,0);
    ok(paid===inn,`pots equal contributions ${tag()} ${paid} vs ${inn}`);
    ok(T.p.reduce((a,p)=>a+p.won,0)===paid,'winnings equal pots '+tag());
    // net result per player = won - put in
    T.p.forEach((p,i)=>ok(p.chips===start[i]-p.total+p.won,'stack change '+tag()+' seat'+i));
    if(!R.uncontested){
      // every pot went to the best hand among the players who could win it
      for(const pt of R.pots){if(pt.alone)continue;
        const el=T.p.map((p,i)=>i).filter(i=>E.live(T.p[i])&&T.p[i].total>=0);
        for(const w of pt.win)ok(R.scores[w]===pt.score,'winner score '+tag());
        // nobody eligible beat the winner
        const elig=el.filter(i=>R.scores[i]!=null&&T.p[i].total>=Math.min(...pt.win.map(w=>T.p[w].total)));
        for(const i of elig)ok(R.scores[i]<=pt.score||T.p[i].total<Math.min(...pt.win.map(w=>T.p[w].total)),'no better hand left out '+tag());
      }
      // card counts at showdown
      const want={holdem:2,omaha:4,draw:5,stud:7}[v];
      T.p.filter(E.live).forEach(p=>ok(p.cards.length===want,`card count ${tag()} ${p.cards.length}`));
      if(vd.board)ok(T.board.length===5,'board has five cards '+tag());
      // the hand score agrees with a slow check
      for(const i of Object.keys(R.scores)){const p=T.p[i];const own=E.cardsOf(p);
        if(v==='omaha'){let best=-1;for(let a=0;a<4;a++)for(let b=a+1;b<4;b++)for(let x=0;x<5;x++)for(let y=x+1;y<5;y++)for(let z=y+1;z<5;z++){const s=C.score([own[a],own[b],T.board[x],T.board[y],T.board[z]]);if(s>best)best=s}ok(best===R.scores[i],'omaha score '+tag())}
      }
    }
    // no card dealt twice
    const seen=new Set();let dup=false;for(const p of T.p)for(const x of p.cards){if(seen.has(x.c))dup=true;seen.add(x.c)}for(const c of T.board){if(seen.has(c))dup=true;seen.add(c)}
    ok(!dup,'no duplicate cards '+tag());
    E.nextHandPrep(T);
    if(fmt==='cash')money=T.p.reduce((a,p)=>a+p.chips,0);
  }
  if(fmt==='tour'&&T.over&&!T.p[0].out){
    const w=T.p.filter(p=>!p.out);ok(w.length===1,'one winner '+v);ok(w[0].chips===money,'winner has every chip');
    ok(new Set(T.places).size===T.p.length,'every place given '+T.places);
    T.p.forEach((_,i)=>ok(E.place(T,i)>=1&&E.place(T,i)<=T.p.length,'place in range'));
  }
  return{played,over:T.over};
}

/* Stud: the bring-in is the lowest card showing */
function studBringIn(seed){
  const rand=C.rng(seed),T=E.create({v:'stud',struct:'fl',fmt:'cash',bots:B.PEOPLE.slice(0,5)});
  E.startHand(T,rand);
  const v=i=>{const u=E.upOf(T.p[i])[0];return C.rank(u)*4+(3-C.suit(u))};
  const lo=[0,1,2,3,4,5].reduce((a,b)=>v(a)<v(b)?a:b);
  ok(T.toAct===lo&&T.bringPending,'bring-in seat');
}

/* specific situations */
function scenarios(){
  // heads-up: the button posts the small blind and acts first before the flop, last after
  const T=E.create({v:'holdem',struct:'nl',fmt:'cash',bots:[B.PEOPLE[0]]});T.btn=1;
  T.rig=[{btn:0,cards:C.parse('Ah Kh 2c 7d 3s 8s 9c Jd Qh')}];E.startHand(T);
  ok(T.p[0].bet===T.sb&&T.p[1].bet===T.bb,'heads-up blinds');ok(T.toAct===0,'heads-up button acts first');
  E.act(T,{t:'call'});ok(T.toAct===1,'big blind gets the option');const L=E.legal(T);ok(L.check&&L.raise,'big blind may check or raise');
  E.act(T,{t:'check'});ok(T.street===1&&T.toAct===1,'after the flop the big blind acts first heads-up');
  ok(JSON.stringify(T.board)===JSON.stringify(C.parse('3s 8s 9c')),'rigged flop');

  // a short all-in raise does not reopen the betting for someone who already acted
  const U=E.create({v:'holdem',struct:'nl',fmt:'cash',bots:B.PEOPLE.slice(0,2),stack:1000});
  U.p[2].chips=0;U.rig=[{btn:0,cards:C.parse('Ah Kh 2c 7d 3s 8s 9c Jd Qh 4h 5h')}];
  U.p[2].chips=50; // seat 2 (big blind) will be short
  E.startHand(U);
  // btn 0, sb 1, bb 2 ; 0 acts first
  ok(U.toAct===0,'first to act three-handed is the button');
  E.act(U,{t:'raise',to:40});// 0 raises to 40
  E.act(U,{t:'call'});      // 1 calls 40
  E.act(U,{t:'raise',to:50});// 2 all in for 50: only 10 more than 40, less than a full raise
  ok(U.toAct===0,'action back to the raiser');const L2=E.legal(U);ok(!L2.raise&&L2.call===10,'raiser can only call the short all-in');

  // uncalled bet comes back
  const W=E.create({v:'holdem',struct:'nl',fmt:'cash',bots:[B.PEOPLE[0]],stack:1000});W.rig=[{btn:0,cards:C.parse('Ah Kh 2c 7d 3s 8s 9c Jd Qh')}];E.startHand(W);
  E.act(W,{t:'raise',to:1000});E.act(W,{t:'fold'});ok(W.p[0].chips===1020&&W.p[1].chips===980,'uncalled all-in returned, blind won '+W.p[0].chips+' '+W.p[1].chips);

  // side pots: three players all in for different amounts
  const X=E.create({v:'holdem',struct:'nl',fmt:'cash',bots:B.PEOPLE.slice(0,2),stack:1000});
  X.p[0].chips=100;X.p[1].chips=300;X.p[2].chips=1000;
  // seat0 AA, seat1 KK, seat2 QQ; board blanks: seat0 wins main, seat1 wins side, seat2 gets the rest
  X.rig=[{btn:2,cards:C.parse('As Ad Ks Kd Qs Qd 2c 7h 9d 3c 4s')}];E.startHand(X);
  // btn 2, sb 0, bb 1 ; first to act: 2
  E.act(X,{t:'raise',to:1000});E.act(X,{t:'call'});E.act(X,{t:'call'});
  ok(X.phase==='done','all in, dealt to the end');
  ok(X.p[0].chips===300&&X.p[1].chips===400&&X.p[2].chips===700,'side pots paid '+X.p.map(p=>p.chips));

  // split pot with an odd chip: it goes to the winner closest to the left of the button
  const Y=E.create({v:'holdem',struct:'nl',fmt:'cash',bots:B.PEOPLE.slice(0,2),stack:1000});
  Y.rig=[{btn:0,cards:C.parse('As Kc Ah Kd 2c 3d Qh Jh 10s 4c 5d')}];E.startHand(Y); // seat1 As Kc, seat2 Ah Kd, seat0 2c 3d
  E.act(Y,{t:'raise',to:45});E.act(Y,{t:'call'});E.act(Y,{t:'call'});   // pot 135
  E.act(Y,{t:'raise',to:50});E.act(Y,{t:'call'});E.act(Y,{t:'fold'});   // seat1 bets, seat2 calls, seat0 folds: pot 235
  for(let k=0;k<4&&Y.phase==='bet';k++)E.act(Y,{t:'check'});
  ok(Y.phase==='done'&&Y.result.pots[0].win.length===2,'split pot');
  ok(Y.p[1].chips===1023&&Y.p[2].chips===1022&&Y.p[0].chips===955,'odd chip left of the button '+Y.p.map(p=>p.chips));

  // Omaha uses exactly two hole cards: four hearts on board + one heart in hand is not a flush
  ok(C.cat(E.omahaScore(C.parse('Ah 2c 3d 4s'),C.parse('Kh Qh Jh 9h 7c')))!==5,'omaha needs two hole cards for a flush');
  ok(C.cat(E.omahaScore(C.parse('Ah 2h 3d 4s'),C.parse('Kh Qh Jh 9c 7c')))===5,'omaha flush with two hole hearts');
  ok(C.cat(E.omahaScore(C.parse('Ac Ad Ah 4s'),C.parse('Kh Qh Jh 9c 7c')))===1,'omaha three aces in hand only make a pair');

  // pot limit: the most you can raise is the pot after calling
  const Z=E.create({v:'omaha',struct:'pl',fmt:'cash',bots:B.PEOPLE.slice(0,2),stack:5000});Z.rig=[{btn:0,cards:C.deck(C.rng(5)).slice(0,20)}];E.startHand(Z);
  // blinds 10/20, first to act may raise to 20 + (30 + 20) = 70
  ok(E.legal(Z).raise.max===70,'pot-limit opening raise is 70, got '+E.legal(Z).raise.max);

  // draw: up to three cards
  const D=E.create({v:'draw',struct:'nl',fmt:'cash',bots:[B.PEOPLE[1]]});E.startHand(D);
  E.act(D,{t:'call'});E.act(D,{t:'check'});ok(D.phase==='draw','draw phase after the first round');
  const who=D.toAct;E.drawCards(D,[0,1,2,3,4]);ok(D.p[who].drew===3&&D.p[who].cards.length===5,'at most three cards drawn');

  // the draw plan keeps the right cards
  const plan=t=>B.drawPlan(C.parse(t)).length;
  ok(plan('Ah Ad 7c 4s 2h')===3,'pair: draw three');ok(plan('Ah Ad 7c 7s 2h')===1,'two pair: draw one');
  ok(plan('5h 6h 9h Jh 2c')===1,'four flush: draw one');ok(plan('5h 6d 7c 8s Kd')===1,'open straight: draw one');
  ok(plan('5h 6h 7h 8h 9h')===0,'straight flush: stand pat');ok(plan('Kh Kd Ks 7c 2d')===2,'trips: draw two');
  ok(plan('Ah Jd 8c 5s 2h')===3,'nothing: keep two');
}

const t0=Date.now();let hands=0;
scenarios();
for(let s=1;s<=30;s++)studBringIn(s);
const vs=['holdem','omaha','draw','stud'];
if(!process.env.QUICK)for(const v of vs)for(const st of E.V[v].structs)for(const mode of ['random','bots','mix']){
  for(let k=0;k<(mode==='bots'?3:4);k++){
    const n=2+((k*3+st.length)%5);
    hands+=playTable(v,st,k%2?'tour':'cash',n,mode==='random'?150:120,1000+k*17+v.length*101+st.charCodeAt(0),mode).played;
  }
}
console.log(`engine: ${hands} hands, ${checks} checks, ${fails} failures, ${((Date.now()-t0)/1000).toFixed(1)}s`);
bad.forEach(b=>console.log('FAIL',b));
process.exit(fails?1:0);
