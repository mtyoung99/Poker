/* The poker table: dealing, forced bets, betting rounds, the draw, side pots and showdown.
   Everything lives in one plain object T, so a game can be saved and resumed as JSON.
   Seats go round in index order; seat 0 is you. */
var Engine=(()=>{
  const C=typeof Cards!=='undefined'?Cards:require('./cards.js');

  const V={
    holdem:{name:"Texas Hold'em",short:"Hold'em",hole:2,board:[0,3,1,1],streets:['Before the flop','Flop','Turn','River'],forced:'blinds',structs:['nl','pl','fl'],bigFrom:2},
    omaha:{name:'Omaha',short:'Omaha',hole:4,board:[0,3,1,1],streets:['Before the flop','Flop','Turn','River'],forced:'blinds',structs:['pl','nl','fl'],bigFrom:2,omaha:true},
    draw:{name:'Five-Card Draw',short:'Draw',hole:5,streets:['Before the draw','After the draw'],forced:'blinds',structs:['nl','pl','fl'],bigFrom:1,maxDraw:3},
    stud:{name:'Seven-Card Stud',short:'Stud',streets:['Third street','Fourth street','Fifth street','Sixth street','Seventh street'],stud:[[0,0,1],[1],[1],[1],[0]],forced:'antes',structs:['fl','pl','nl'],bigFrom:2}
  };
  const SNAME={nl:'No limit',pl:'Pot limit',fl:'Fixed limit'};
  /* tournament blind levels, as the big blind (or small bet in Stud) */
  const LEVELS=[20,30,40,60,80,100,150,200,300,400,600,800,1000,1500,2000,3000,4000,6000,8000,10000];

  /* ---------- seats ---------- */
  const live=p=>!p.out&&!p.folded;
  const canAct=p=>live(p)&&!p.allIn;
  function next(T,i,pred){const n=T.p.length;for(let k=1;k<=n;k++){const j=(i+k)%n;if(pred(T.p[j]))return j}return -1}
  const inPlay=T=>T.p.filter(p=>!p.out);

  /* ---------- stakes ---------- */
  function stakes(T){
    const u=T.u;
    T.bb=u;T.sb=Math.max(1,Math.floor(u/2));
    T.small=u;T.big=u*2;
    T.ante=Math.max(1,Math.round(u/5));T.bring=Math.max(T.ante+1,Math.round(u/4));
  }
  const minOpen=T=>V[T.v].forced==='blinds'?T.bb:T.small;
  const betSize=T=>T.street>=V[T.v].bigFrom?T.big:T.small;

  /* ---------- a new table ---------- */
  function create(o){
    // o: {v, struct, fmt:'cash'|'tour', bots:[{name,style}], u, stack, every, seed}
    const T={v:o.v,struct:o.struct||V[o.v].structs[0],fmt:o.fmt||'cash',u:o.u||20,level:0,every:o.every||8,
      p:[],btn:-1,handNo:0,street:0,phase:'idle',deck:[],di:0,board:[],pot:0,curBet:0,minRaise:0,raises:0,toAct:-1,
      bringPending:false,result:null,ev:[],over:false,places:[],buyin:o.stack||2000,startStack:o.stack||2000};
    if(T.fmt==='tour')T.u=LEVELS[0];
    stakes(T);
    const mk=(name,human,style)=>({name,human:!!human,style:style||null,chips:T.buyin,cards:[],bet:0,total:0,folded:false,allIn:false,acted:false,out:false,last:'',drew:null,shown:false,won:0,rebuys:0});
    T.p.push(mk('You',true));
    for(const b of o.bots)T.p.push(mk(b.name,false,b.style));
    return T;
  }

  /* ---------- dealing ---------- */
  const deal1=T=>T.deck[T.di++];
  function cardsOf(p){return p.cards.map(x=>x.c)}
  function upOf(p){return p.cards.filter(x=>x.up).map(x=>x.c)}

  function startHand(T,rand=Math.random){
    if(T.over)return;
    T.handNo++;
    const rig=T.rig&&T.rig.shift?T.rig.shift():null;
    for(const p of T.p){Object.assign(p,{cards:[],bet:0,total:0,folded:p.out,allIn:false,acted:false,last:'',drew:null,shown:false,won:0,kept:null,startHandChips:p.chips,vc:0,vr:0,hist:[]})}
    T.btn=rig&&rig.btn!=null?rig.btn:T.btn<0?next(T,(rand()*T.p.length)|0,p=>!p.out):next(T,T.btn,p=>!p.out);
    T.deck=rig?rigDeck(rig.cards):C.deck(rand);T.di=0;
    T.board=[];T.street=0;T.pot=0;T.result=null;T.curBet=0;T.raises=0;T.minRaise=minOpen(T);T.bringPending=false;T.phase='bet';
    T.ev.push({t:'hand'});
    const vd=V[T.v];
    if(vd.forced==='blinds'){
      const n=inPlay(T).length;
      const sbS=n===2?T.btn:next(T,T.btn,p=>!p.out),bbS=next(T,sbS,p=>!p.out);
      T.sbS=sbS;T.bbS=bbS;
      put(T,T.p[sbS],T.sb);T.p[sbS].last='Small blind';
      put(T,T.p[bbS],T.bb);T.p[bbS].last='Big blind';
      T.curBet=T.bb;T.raises=1;T.minRaise=T.bb;
      // deal from the left of the button, a full hand at a time
      let s=T.btn;for(let k=0;k<n;k++){s=next(T,s,p=>!p.out);const p=T.p[s];for(let j=0;j<vd.hole;j++)p.cards.push({c:deal1(T),up:false})}
      T.toAct=next(T,bbS,canAct);
      if(n===2)T.toAct=canAct(T.p[sbS])?sbS:next(T,sbS,canAct);
    }else{
      // Stud: everyone antes, gets two cards down and one up; the lowest card showing must bring it in
      for(const p of T.p)if(!p.out){const a=Math.min(T.ante,p.chips);p.chips-=a;p.total+=a;T.pot+=a;if(!p.chips)p.allIn=true}
      dealStud(T,0);
      const s=lowCard(T);T.bringS=s;T.toAct=s;
      if(canAct(T.p[s]))T.bringPending=true;else T.toAct=next(T,s,canAct);
    }
    T.ev.push({t:'deal',street:0});
    if(!roundOpen(T))advance(T);
  }
  function rigDeck(cards){ // the practice hands: given cards first, the rest shuffled after them
    const used=new Set(cards),rest=[];for(let i=0;i<52;i++)if(!used.has(i))rest.push(i);
    return cards.concat(C.deck(C.rng(99)).filter(c=>!used.has(c)));
  }
  function dealStud(T,st){
    const pat=V.stud.stud[st];
    let s=T.btn;const order=[];for(let k=0;k<T.p.length;k++){s=next(T,s,()=>true);if(live(T.p[s]))order.push(s)}
    for(const i of order)for(const up of pat)T.p[i].cards.push({c:deal1(T),up:!!up});
  }
  function lowCard(T){ // bring-in: lowest card showing; suits break ties, clubs lowest then diamonds, hearts, spades
    let best=-1,bv=1e9;
    for(let i=0;i<T.p.length;i++){const p=T.p[i];if(!live(p))continue;const u=upOf(p)[0];const v=C.rank(u)*4+(3-C.suit(u));if(v<bv){bv=v;best=i}}
    return best;
  }
  function highShow(T){ // later Stud streets: the best hand showing acts first
    let best=-1,bv=-1,s=T.btn;
    for(let k=0;k<T.p.length;k++){s=(s+1)%T.p.length;const p=T.p[s];if(!live(p))continue;const v=C.score(upOf(p));if(v>bv){bv=v;best=s}}
    return best;
  }

  /* ---------- money ---------- */
  function put(T,p,amt){amt=Math.max(0,Math.min(amt,p.chips));p.chips-=amt;p.bet+=amt;p.total+=amt;if(p.chips===0)p.allIn=true;return amt}
  const potTotal=T=>T.pot+T.p.reduce((a,p)=>a+p.bet,0);

  /* ---------- what the player to act may do ---------- */
  function legal(T){
    const p=T.p[T.toAct];if(!p)return null;
    if(T.phase==='draw')return{draw:true,max:V[T.v].maxDraw};
    if(T.phase!=='bet')return null;
    if(T.bringPending)return{bring:Math.min(T.bring,p.chips),complete:Math.min(p.chips,T.small)};
    const owe=Math.max(0,T.curBet-p.bet),call=Math.min(owe,p.chips);
    const L={fold:owe>0,check:owe===0,call:owe>0?call:0,raise:null,bet:T.curBet===0,allInCall:owe>0&&call>=p.chips};
    const others=T.p.filter(q=>q!==p&&canAct(q)).length;
    const liveN=T.p.filter(live).length;
    const capped=T.struct==='fl'&&T.raises>=4&&liveN>2;
    if(p.chips>owe&&!p.acted&&others>0&&!capped){
      const all=p.bet+p.chips;let min,max;
      if(T.struct==='fl'){const sz=betSize(T);min=max=T.curBet===0?sz:T.curBet<sz?sz:T.curBet+sz}
      else{
        min=T.curBet===0?minOpen(T):T.curBet+Math.max(T.minRaise,minOpen(T));
        if(T.v==='stud'&&T.curBet>0&&T.curBet<T.small)min=T.small; // completing the bring-in
        max=all;
        if(T.struct==='pl')max=Math.min(all,T.curBet+potTotal(T)+owe);
      }
      const full=min;
      if(min>=all){min=max=all}else if(max>all)max=all;
      if(max<min)max=min;
      L.raise={min,max,full};
    }else if(p.chips>owe&&p.acted&&others>0&&owe>0){/* a short all-in didn't reopen the betting: call or fold only */}
    return L;
  }

  /* ---------- actions ---------- */
  function act(T,a){
    const i=T.toAct,p=T.p[i];if(!p||T.phase!=='bet')return false;
    const L=legal(T);let txt='';
    if(T.bringPending){
      if(a.t==='complete'){put(T,p,L.complete);p.vr++;T.curBet=p.bet;T.raises=1;T.minRaise=T.small;txt=p.allIn?'All in '+p.bet:'Completes to '+p.bet;T.ev.push({t:'raise',s:i,amt:p.bet})}
      else{put(T,p,L.bring);T.curBet=p.bet;T.raises=0;T.minRaise=T.small;txt=p.allIn?'All in '+p.bet:'Brings in '+p.bet;T.ev.push({t:'call',s:i,amt:p.bet})}
      T.bringPending=false;p.acted=true;
      // bringing in for the minimum is not a raise: everyone else still to act
      p.last=txt;return advance(T);
    }
    if(a.t==='fold'&&!L.fold)a={t:'check'};
    if(a.t==='check'&&!L.check)a={t:'call'};
    if(a.t==='raise'&&!L.raise)a={t:L.check?'check':'call'};
    if(a.t==='fold'){p.folded=true;txt='Fold';T.ev.push({t:'fold',s:i})}
    else if(a.t==='check'){txt='Check';T.ev.push({t:'check',s:i})}
    else if(a.t==='call'){const amt=put(T,p,L.call);p.vc++;txt=p.allIn?'All in '+p.bet:'Call '+amt;T.ev.push({t:'call',s:i,amt})}
    else if(a.t==='raise'){
      let to=Math.round(a.to||L.raise.min);to=Math.max(L.raise.min,Math.min(L.raise.max,to));
      const was=T.curBet;put(T,p,to-p.bet);p.vr++;
      const inc=p.bet-was,full=p.bet>=L.raise.full; // a short all-in is not a full raise
      if(p.bet>T.curBet)T.curBet=p.bet;
      if(full||(T.v==='stud'&&was<T.small&&p.bet>=T.small)){
        if(T.struct!=='fl')T.minRaise=Math.max(inc,minOpen(T));
        T.raises++;
        for(const q of T.p)if(q!==p&&canAct(q))q.acted=false;
      }
      txt=p.allIn?'All in '+p.bet:was===0?'Bet '+p.bet:'Raise to '+p.bet;
      T.ev.push({t:'raise',s:i,amt:p.bet});
    }
    p.acted=true;p.last=txt;p.hist.push({st:T.street,a:a.t});
    return advance(T);
  }

  /* ---------- the draw ---------- */
  function drawCards(T,idx){
    const i=T.toAct,p=T.p[i];if(T.phase!=='draw'||!p)return false;
    idx=[...new Set(idx)].filter(k=>k>=0&&k<p.cards.length).sort((a,b)=>b-a).slice(0,V[T.v].maxDraw);
    p.kept=p.cards.filter((_,k)=>!idx.includes(k)).map(x=>x.c);
    for(const k of idx)p.cards.splice(k,1);
    for(let k=0;k<idx.length;k++)p.cards.push({c:deal1(T),up:false,fresh:true});
    p.drew=idx.length;p.last=idx.length?'Draws '+idx.length:'Stands pat';
    T.ev.push({t:'draw',s:i,n:idx.length});
    // everyone still in draws once, starting left of the button
    T.drawLeft.shift();
    if(T.drawLeft.length){T.toAct=T.drawLeft[0];return true}
    T.street=1;T.phase='bet';T.curBet=0;T.raises=0;T.minRaise=minOpen(T);
    for(const q of T.p)q.acted=false;
    T.ev.push({t:'street',street:1});
    if(T.p.filter(canAct).length<2)return advance(T);
    T.toAct=next(T,T.btn,canAct);
    return true;
  }

  /* ---------- moving the hand along ---------- */
  function roundOpen(T){
    const L=T.p.filter(live),actors=L.filter(p=>!p.allIn);
    if(L.length<2)return false;
    if(T.bringPending)return true;
    if(actors.length===0)return false;
    // only one player can still bet: they act only if facing more than they have put in
    if(actors.length===1){const a=actors[0],mx=Math.max(0,...L.filter(p=>p!==a).map(p=>p.bet));return a.bet<mx}
    return actors.some(p=>!p.acted||p.bet<T.curBet);
  }
  function advance(T){
    const L=T.p.filter(live);
    if(L.length===1){finish(T);return true}
    if(roundOpen(T)){
      T.toAct=next(T,T.toAct,p=>canAct(p)&&(!p.acted||p.bet<T.curBet));
      return true;
    }
    // betting round over: bets go into the pot
    collect(T);
    const vd=V[T.v],last=vd.streets.length-1;
    if(T.street>=last){showdown(T);return true}
    if(T.v==='draw'&&T.street===0){
      T.phase='draw';T.drawLeft=[];let s=T.btn;
      for(let k=0;k<T.p.length;k++){s=(s+1)%T.p.length;if(live(T.p[s]))T.drawLeft.push(s)}
      T.toAct=T.drawLeft[0];T.ev.push({t:'drawphase'});
      return true;
    }
    T.street++;
    if(vd.board){for(let k=0;k<vd.board[T.street];k++)T.board.push(deal1(T))}
    if(vd.stud)dealStud(T,T.street);
    T.ev.push({t:'street',street:T.street});
    for(const p of T.p){p.acted=false;if(live(p)&&!p.allIn)p.last=''}
    T.curBet=0;T.raises=0;T.minRaise=minOpen(T);
    if(T.p.filter(canAct).length<2)return advance(T); // all in: deal the rest with no more betting
    if(vd.stud){const h=highShow(T);T.toAct=canAct(T.p[h])?h:next(T,h,canAct)}
    else T.toAct=next(T,T.btn,canAct);
    return true;
  }
  function collect(T){for(const p of T.p){T.pot+=p.bet;p.bet=0}T.curBet=0}

  /* ---------- the best hand ---------- */
  function omahaScore(h,b){
    if(b.length<3)return -1;let best=-1;const f=[0,0,0,0,0];
    for(let a=0;a<h.length;a++)for(let c=a+1;c<h.length;c++){f[0]=h[a];f[1]=h[c];
      for(let x=0;x<b.length;x++)for(let y=x+1;y<b.length;y++)for(let z=y+1;z<b.length;z++){f[2]=b[x];f[3]=b[y];f[4]=b[z];const s=C.score(f,5);if(s>best)best=s}}
    return best;
  }
  function omahaBest5(h,b){const t=omahaScore(h,b);for(let a=0;a<h.length;a++)for(let c=a+1;c<h.length;c++)for(let x=0;x<b.length;x++)for(let y=x+1;y<b.length;y++)for(let z=y+1;z<b.length;z++){const f=[h[a],h[c],b[x],b[y],b[z]];if(C.score(f)===t)return f}return[]}
  function handScore(T,p){
    const own=cardsOf(p);
    if(V[T.v].omaha)return omahaScore(own,T.board);
    const all=own.concat(T.board);return all.length?C.score(all):-1;
  }
  function best5(T,p){const own=cardsOf(p);return V[T.v].omaha?omahaBest5(own,T.board):C.best5(own.concat(T.board))}

  /* ---------- end of the hand ---------- */
  function refund(T){ // a bet nobody could match comes back
    const tot=T.p.map(p=>p.total),mx=Math.max(...tot),who=tot.indexOf(mx),second=Math.max(0,...tot.filter((_,i)=>i!==who));
    if(mx>second){const r=mx-second;T.p[who].total-=r;T.p[who].chips+=r;T.pot-=r;if(T.p[who].chips>0)T.p[who].allIn=false;return{s:who,amt:r}}
    return null;
  }
  function finish(T){ // everyone else folded
    collect(T);const rf=refund(T);
    const w=T.p.findIndex(live),amt=T.pot;
    T.p[w].chips+=amt;T.p[w].won=amt;
    T.result={uncontested:true,pots:[{amt,win:[w],score:null}],refund:rf};
    T.pot=0;endHand(T);
  }
  function showdown(T){
    const rf=refund(T);
    const L=T.p.map((p,i)=>i).filter(i=>live(T.p[i]));
    const sc={};for(const i of L){sc[i]=handScore(T,T.p[i]);T.p[i].shown=true}
    const levels=[...new Set(L.map(i=>T.p[i].total))].sort((a,b)=>a-b);
    const pots=[];let prev=0;
    for(const lv of levels){
      let amt=0;for(const p of T.p)amt+=Math.max(0,Math.min(p.total,lv)-prev);
      const el=L.filter(i=>T.p[i].total>=lv);
      if(amt>0)pots.push({amt,el});prev=lv;
    }
    // chips from folded players above the last level (cannot normally happen) join the last pot
    const extra=T.p.reduce((a,p)=>a+Math.max(0,p.total-prev),0);if(extra&&pots.length)pots[pots.length-1].amt+=extra;
    const res=[];
    for(const pt of pots){
      if(pt.el.length===1){const w=pt.el[0];T.p[w].chips+=pt.amt;T.p[w].won+=pt.amt;res.push({amt:pt.amt,win:[w],score:sc[w],alone:true});continue}
      const top=Math.max(...pt.el.map(i=>sc[i])),win=pt.el.filter(i=>sc[i]===top);
      const share=Math.floor(pt.amt/win.length);let odd=pt.amt-share*win.length;
      // odd chips go to the winners closest to the left of the button
      const order=[];let s=T.btn;for(let k=0;k<T.p.length;k++){s=(s+1)%T.p.length;if(win.includes(s))order.push(s)}
      for(const w of order){const x=share+(odd>0?1:0);if(odd>0)odd--;T.p[w].chips+=x;T.p[w].won+=x}
      res.push({amt:pt.amt,win:order,score:top});
    }
    T.result={uncontested:false,pots:res,refund:rf,scores:sc};
    T.pot=0;endHand(T);
  }
  function endHand(T){
    T.phase='done';T.toAct=-1;
    for(const p of T.p)p.bet=0;
    T.ev.push({t:'end'});
  }
  /* between hands: knock out empty seats, raise the blinds */
  function nextHandPrep(T){
    const outNow=[];
    for(let i=0;i<T.p.length;i++){const p=T.p[i];if(!p.out&&p.chips<=0){
      if(T.fmt==='tour'){p.out=true;outNow.push(i)}
      else if(!p.human){p.chips=T.buyin;p.rebuys++;T.ev.push({t:'rebuy',s:i})}
    }}
    if(T.fmt==='tour'){
      // players knocked out on the same hand: the one who started with more finishes higher
      outNow.sort((a,b)=>(T.p[a].startHandChips||0)-(T.p[b].startHandChips||0));
      for(const i of outNow)T.places.unshift(i);
      const left=inPlay(T);
      if(left.length===1){T.places.unshift(T.p.indexOf(left[0]));T.over=true}
      if(T.p[0].out)T.over=true;
      const lv=Math.min(LEVELS.length-1,Math.floor(T.handNo/T.every));
      if(lv!==T.level){T.level=lv;T.u=LEVELS[lv];stakes(T);T.ev.push({t:'level',u:T.u})}
    }
  }
  /* finishing place in a tournament (1 = winner), or null while still playing */
  function place(T,i){const k=T.places.indexOf(i);if(k<0)return null;const ahead=T.p.filter((p,j)=>!p.out&&!T.places.includes(j)).length;return ahead+k+1}

  return{V,SNAME,LEVELS,create,startHand,legal,act,drawCards,nextHandPrep,handScore,best5,omahaScore,potTotal,cardsOf,upOf,live,canAct,next,inPlay,place,minOpen,betSize,stakes};
})();
if(typeof module==='object')module.exports=Engine;
