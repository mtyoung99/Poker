/* Computer players and win-chance estimates shared with the coach.
   A computer player estimates how often its hand wins against the players still in,
   compares that with the price of calling, and then leans on its personality. */
var Bots=(()=>{
  const C=typeof Cards!=='undefined'?Cards:require('./cards.js');
  const E=typeof Engine!=='undefined'?Engine:require('./engine.js');

  /* personalities: tight = how picky about starting hands, aggr = how often it bets/raises instead of calling,
     bluff = how often it bets with nothing, call = how far it chases (calling station > 0) */
  const PEOPLE=[
    {name:'Rosa',style:'aggressive',tight:0,aggr:.75,bluff:.14,call:0,say:'Rosa bets and raises a lot, so she doesn\'t always have it.'},
    {name:'Hank',style:'tight',tight:.1,aggr:.4,bluff:.04,call:-.03,say:'Hank plays few hands. When he bets big, believe him.'},
    {name:'Mae',style:'loose',tight:-.08,aggr:.25,bluff:.05,call:.08,say:'Mae calls a lot and rarely raises. Bet your good hands against her, but don\'t bluff her.'},
    {name:'Gus',style:'wild',tight:-.1,aggr:.8,bluff:.22,call:.04,say:'Gus is wild: lots of bets and bluffs. Call him down more with decent hands.'},
    {name:'Ivy',style:'solid',tight:.04,aggr:.55,bluff:.08,call:0,say:'Ivy plays a solid, balanced game.'},
    {name:'Theo',style:'tricky',tight:.02,aggr:.5,bluff:.1,call:.02,trap:.35,say:'Theo likes to check his strong hands and raise later.'}
  ];
  const SKILL={1:{noise:.12,iters:.5,read:0},2:{noise:.05,iters:1,read:.35},3:{noise:.02,iters:1.6,read:.5}};

  /* ---------- five-card draw: which cards to throw away ---------- */
  function drawPlan(cards,sloppy=0,rand=Math.random){
    const s=C.score(cards),cat=C.cat(s),r=cards.map(C.rank),su=cards.map(C.suit);
    const byR={};r.forEach((x,i)=>(byR[x]=byR[x]||[]).push(i));
    const idx=[0,1,2,3,4];
    if(cat>=4&&cat!==7)return[]; // straight or better: stand pat (four of a kind too, below)
    if(cat===7)return[];
    if(cat===3){const t=+Object.keys(byR).find(k=>byR[k].length===3);return idx.filter(i=>r[i]!==t)}
    if(cat===2){return idx.filter(i=>byR[r[i]].length===1)}
    // four to a flush
    for(let s2=0;s2<4;s2++){const k=idx.filter(i=>su[i]===s2);if(k.length===4)return idx.filter(i=>su[i]!==s2)}
    // four to an open-ended straight
    const uniq=[...new Set(r)].sort((a,b)=>a-b);
    for(let lo=2;lo<=10;lo++){const run=[lo,lo+1,lo+2,lo+3];if(run.every(x=>uniq.includes(x))){const keep=new Set(run.map(x=>byR[x][0]));return idx.filter(i=>!keep.has(i))}}
    if(cat===1){const pr=+Object.keys(byR).find(k=>byR[k].length===2);let d=idx.filter(i=>r[i]!==pr);
      if(sloppy&&rand()<sloppy){const keepHi=d.reduce((a,b)=>r[a]>r[b]?a:b);d=d.filter(i=>i!==keepHi)} // easy players keep a kicker
      return d}
    // nothing: keep the two highest cards
    const order=idx.slice().sort((a,b)=>r[b]-r[a]);return order.slice(2);
  }

  /* ---------- win chances for one seat, using only what that seat can see ----------
     Opponents' hidden cards are dealt at random, but a player who has called or raised is
     given a hand that fits: the more they've put in, the stronger the hands they're dealt
     (with some room left for bluffs and draws). read 0 = ignore their betting, 1 = full weight. */
  function omahaPre(h){let v=0;const r=h.map(C.rank),s=h.map(C.suit);
    for(let a=0;a<4;a++)for(let b=a+1;b<4;b++){if(r[a]===r[b])v+=8+r[a]*.7;else{v+=(Math.max(r[a],r[b])-7)*.5;if(s[a]===s[b])v+=3;const d=Math.abs(r[a]-r[b]);if(d<=2)v+=2.5-d*.5}}
    return v}
  function estimate(T,seat,iters=300,rand=Math.random,read=0){
    const v=T.v,me=T.p[seat],mine=E.cardsOf(me),opp=T.p.map((p,i)=>i).filter(i=>i!==seat&&E.live(T.p[i]));
    if(!opp.length)return 1;
    if(v==='holdem'&&!T.board.length&&!read)return C.preEquity(mine,Math.min(opp.length,5));
    const known=new Uint8Array(52);mine.forEach(c=>known[c]=1);T.board.forEach(c=>known[c]=1);
    if(v==='stud')T.p.forEach((p,i)=>{if(i!==seat)E.upOf(p).forEach(c=>known[c]=1)});
    if(v==='draw'&&me.kept)me.kept.forEach(c=>known[c]=1);
    const rest=[];for(let i=0;i<52;i++)if(!known[i])rest.push(i);
    const R=rest.length;let k=0;
    const take=()=>{const j=k+((rand()*(R-k))|0),t=rest[k];rest[k]=rest[j];rest[j]=t;return rest[k++]};
    const pre=v==='draw'&&T.street===0;
    const hole=v==='omaha'?4:2;
    /* deal one opponent's unknown cards: now = what they hold at this moment, fin = their final cards */
    function deal(o){
      const q=T.p[o];
      if(v==='holdem'||v==='omaha'){const h=[];for(let i=0;i<hole;i++)h.push(take());return{now:h,fin:h}}
      if(v==='stud'){const up=E.upOf(q),hid=q.cards.length-up.length,now=up.slice();for(let i=0;i<hid;i++)now.push(take());return{now,fin:now}}
      // draw
      if(q.drew==null){const h=[take(),take(),take(),take(),take()];return{now:h,fin:h,todo:pre}}
      const k0=k;let h,d;
      for(let t=0;;t++){h=[take(),take(),take(),take(),take()];d=drawPlan(h);if(d.length===q.drew||t>=30)break;k=k0}
      const keep=h.filter((_,i)=>!d.includes(i)).slice(0,5-q.drew);while(keep.length<5)keep.push(take());
      return{now:keep,fin:keep};
    }
    const strength=x=>{
      if(v==='holdem')return T.board.length?C.score(x.now.concat(T.board)):C.pre1(x.now);
      if(v==='omaha')return T.board.length>=3?E.omahaScore(x.now,T.board):omahaPre(x.now);
      return C.score(x.now);
    };
    /* how picky to be about each opponent's hand */
    const keep=opp.map(o=>{if(!read)return 1;const q=T.p[o];const pr=q.vc+2*q.vr;return Math.max(.07,Math.pow(.6,pr*read))});
    const thr=opp.map((o,n)=>{
      if(keep[n]>=1)return -Infinity;
      const xs=[];for(let i=0;i<120;i++){k=0;xs.push(strength(deal(o)))}
      xs.sort((a,b)=>a-b);return xs[Math.min(xs.length-1,Math.floor((1-keep[n])*xs.length))];
    });
    const BLUFF=.13;
    let tot=0;
    for(let it=0;it<iters;it++){
      k=0;const hands=[];
      for(let n=0;n<opp.length;n++){
        const k0=k;let x;
        for(let t=0;;t++){x=deal(opp[n]);if(thr[n]===-Infinity||t>=25||strength(x)>=thr[n]||rand()<BLUFF)break;k=k0}
        hands.push(x);
      }
      let myScore,theirs;
      if(v==='holdem'||v==='omaha'){
        const b=T.board.slice();while(b.length<5)b.push(take());
        myScore=v==='omaha'?E.omahaScore(mine,b):C.score(mine.concat(b));
        theirs=hands.map(x=>v==='omaha'?E.omahaScore(x.fin,b):C.score(x.fin.concat(b)));
      }else if(v==='stud'){
        const m=mine.slice();while(m.length<7)m.push(take());myScore=C.score(m);
        theirs=hands.map(x=>{const h=x.fin.slice();while(h.length<7)h.push(take());return C.score(h)});
      }else{
        let m=mine.slice();
        if(pre&&me.drew==null){const d=drawPlan(m);m=m.filter((_,i)=>!d.includes(i));while(m.length<5)m.push(take())}
        myScore=C.score(m);
        theirs=hands.map(x=>{let h=x.fin;if(x.todo){const d=drawPlan(h);h=h.filter((_,i)=>!d.includes(i));while(h.length<5)h.push(take())}return C.score(h)});
      }
      let lost=false,ties=0;for(const s of theirs){if(s>myScore){lost=true;break}if(s===myScore)ties++}
      if(!lost)tot+=1/(ties+1);
    }
    return tot/iters;
  }
  const itersFor=v=>({holdem:400,omaha:160,stud:300,draw:240})[v];

  /* ---------- deciding what to do ---------- */
  function decide(T,seat,skill=2,rand=Math.random){
    const p=T.p[seat],L=E.legal(T);if(!L)return null;
    const P=PEOPLE.find(x=>x.name===p.name)||PEOPLE[4],S=SKILL[skill]||SKILL[2];
    if(L.draw){return{t:'draw',idx:drawPlan(E.cardsOf(p),skill===1?.5:0,rand)}}
    const opp=T.p.filter((q,i)=>i!==seat&&E.live(q)).length;
    let e=estimate(T,seat,Math.round(itersFor(T.v)*S.iters),rand,S.read);
    e=Math.max(0,Math.min(1,e+(rand()*2-1)*S.noise));
    const fair=1/(opp+1),rel=e/fair; // 1 = an average hand for this many players
    const pot=E.potTotal(T),nSt=E.V[T.v].streets.length,left=nSt-1-T.street,final=left===0;
    const eAdj=Math.min(1,e+P.call*fair*2);
    const relAdj=eAdj/fair;
    const tight=P.tight+(T.street===0?.0:0);
    if(L.bring!=null){ // Stud: bring it in, or complete with a good start
      return rel>1.5-P.aggr*.3&&rand()<.6+P.aggr*.3?{t:'complete'}:{t:'bring'};
    }
    const size=(frac)=>{ // a bet of about frac of the pot, made legal
      if(!L.raise)return null;
      let to;
      if(T.curBet===0)to=Math.round(pot*frac);
      else to=Math.round(T.curBet+(pot+(T.curBet-p.bet))*frac);
      if(T.street===0&&E.V[T.v].forced==='blinds'&&T.curBet<=T.bb){const limp=T.p.filter(q=>q.bet===T.bb&&E.live(q)).length-1;to=Math.round(T.bb*(2.5+rand()+Math.max(0,limp)))}
      const unit=Math.max(1,E.V[T.v].forced==='blinds'?T.sb:Math.round(T.small/2));to=Math.round(to/unit)*unit;
      to=Math.max(L.raise.min,Math.min(L.raise.max,to));
      if(to>(p.bet+p.chips)*.6&&rel>1.6)to=L.raise.max; // most of the stack: put it all in
      return{t:'raise',to};
    };
    const stackBB=p.chips/E.minOpen(T);
    // short stack before the flop in big-bet games: all in or fold
    if(T.struct==='nl'&&T.street===0&&stackBB<11&&L.raise&&T.v!=='stud'){
      if(relAdj>1.25-tight)return{t:'raise',to:L.raise.max};
      return L.check?{t:'check'}:{t:'fold'};
    }
    const want=1.12+tight*2-P.aggr*.12; // strength needed to bet for value
    if(L.check){
      if(relAdj>want&&L.raise){
        if(P.trap&&rel>2&&!final&&rand()<P.trap)return{t:'check'};
        if(rand()<.45+P.aggr*.55)return size(relAdj>2?.75:.55+rand()*.15);
      }
      // bluff: fewer opponents, later streets, nobody has shown strength
      if(L.raise&&opp<=2&&rand()<P.bluff*(final?1.3:1)*(opp===1?1.4:.8))return size(.5+rand()*.25);
      return{t:'check'};
    }
    // facing a bet
    const owe=L.call,need=owe/(pot+owe);
    const deep=owe/(p.chips+p.bet)>.5; // calling would cost most of the stack
    // more betting to come makes a call now cost more than it looks (and big bets come later in fixed limit)
    let margin=(1+tight*1.5+(deep?.25:0))*(1+left*(T.struct==='fl'?.14:.1));
    if(relAdj>(opp===1?1.45:1.75)+tight&&L.raise&&rand()<.35+P.aggr*.6){const r=size(relAdj>2.6?.9:.7);if(r)return r}
    if(eAdj>need*margin)return L.allInCall&&eAdj<need*1.35&&rand()<.4?{t:'fold'}:{t:'call'};
    // semi-bluff raise with a drawing hand, or a pure bluff raise now and then
    if(L.raise&&!final&&opp<=2&&e>.28&&rand()<P.bluff*1.6)return size(.75);
    if(L.raise&&opp===1&&rand()<P.bluff*.4)return size(.8);
    return{t:'fold'};
  }

  return{PEOPLE,SKILL,drawPlan,estimate,decide,itersFor};
})();
if(typeof module==='object')module.exports=Bots;
