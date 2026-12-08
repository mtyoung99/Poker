/* The coach: names your hand, works out your chances and the price of calling, and suggests a move.
   Also holds the practice hands, where every card is set and the coach walks you through a hand. */
var Coach=(()=>{
  const C=typeof Cards!=='undefined'?Cards:require('./cards.js');
  const E=typeof Engine!=='undefined'?Engine:require('./engine.js');
  const B=typeof Bots!=='undefined'?Bots:require('./bots.js');
  const SN=['Spades','Hearts','Diamonds','Clubs'],SN1=['spade','heart','diamond','club'];
  const pct=x=>Math.round(x*100)+'%';
  const n=x=>Number(x).toLocaleString('en-US');

  /* "Ace-King suited", "Pair of Eights" */
  function startName(h){
    const a=C.rank(h[0]),b=C.rank(h[1]),hi=Math.max(a,b),lo=Math.min(a,b);
    if(a===b)return'Pair of '+C.RPL[a];
    return C.RNAME[hi]+'-'+C.RNAME[lo]+(C.suit(h[0])===C.suit(h[1])?' suited':'');
  }
  /* what you hold right now, in words */
  function handNow(T,p=T.p[0]){
    const own=E.cardsOf(p);if(!own.length)return'';
    if(T.v==='holdem'&&!T.board.length)return startName(own);
    if(T.v==='omaha'&&T.board.length<3)return'';
    return C.name(E.handScore(T,p));
  }
  /* drawing hands worth mentioning */
  function draws(T,p){
    const own=E.cardsOf(p),all=own.concat(T.board),out=[];
    if(T.v==='omaha')return out;
    const total=T.v==='stud'?7:T.v==='draw'?5:7;
    if(all.length>=total&&T.v!=='draw')return out;
    if(T.v==='draw'&&(T.street>0||p.drew!=null))return out;
    const cat=C.cat(C.score(all));
    if(cat<5){for(let s=0;s<4;s++){const k=all.filter(c=>C.suit(c)===s).length;if(k===4&&(T.v!=='holdem'||own.some(c=>C.suit(c)===s)))out.push('a flush draw')}}
    if(cat<4){const rs=new Set(all.map(C.rank));if(rs.has(14))rs.add(1);
      for(let lo=1;lo<=10;lo++){let k=0,miss=-1;for(let r=lo;r<lo+5;r++){if(rs.has(r))k++;else miss=r}
        if(k===4&&(T.v!=='holdem'||own.some(c=>{const r=C.rank(c);return(r>=lo&&r<lo+5)||(r===14&&lo===1)}))){out.push('a straight draw');break}}}
    return out;
  }
  const ITERS={holdem:1500,omaha:480,stud:900,draw:700};

  /* the advice for your turn; returns {html, best:{t,to}|null, discard:[...]} */
  function advise(T,rand=Math.random){
    const p=T.p[0],L=E.legal(T);if(!L)return null;
    const name=handNow(T),dr=draws(T,p);
    const opp=T.p.filter((q,i)=>i&&E.live(q)).length;
    if(L.draw){
      const cards=E.cardsOf(p),d=B.drawPlan(cards),cat=C.cat(C.score(cards));
      let why;
      if(!d.length)why=cat>=4?'Stand pat: '+(cat===7?'four of a kind':cat===6?'a full house':cat===5?'a flush':cat===8?'a straight flush':'a straight')+' is already a strong hand.':'Stand pat.';
      else if(cat===3)why=`Keep your three ${C.RPL[C.rank(cards.find((c,i)=>!d.includes(i)))]} and draw 2.`;
      else if(cat===2)why='Keep both pairs and draw 1. About 1 time in 11 it makes a full house.';
      else if(d.length===1){const kept=cards.filter((_,i)=>!d.includes(i));const fl=kept.every(c=>C.suit(c)===C.suit(kept[0]));
        why=fl?`Keep the four ${SN[C.suit(kept[0])].toLowerCase()} and draw 1. About 1 time in 5 it makes a flush.`:'Keep the four in a row and draw 1. About 1 time in 6 it makes a straight.'}
      else if(cat===1)why=`Keep your pair of ${C.RPL[C.rank(cards.find((c,i)=>!d.includes(i)))]} and draw 3.`;
      else why='Nothing yet: keep your two highest cards and draw 3.';
      const others=T.p.map((q,i)=>i&&E.live(q)&&q.drew!=null?`${q.name} drew ${q.drew}`:'').filter(Boolean);
      T.noted=T.noted||[];let read='';
      if(others.length){read=' '+others.join(', ')+'.';if(!T.noted.includes('draws')){T.noted.push('draws');read+=' Drawing 3 usually means a pair, 1 means two pair or a draw, and none a strong hand or a bluff.'}}
      return{html:`<b>${name}.</b> ${why}${read}`,best:null,discard:d};
    }
    if(L.bring!=null){
      const e=B.estimate(T,0,ITERS.stud,rand,0),rel=e*(opp+1);
      const good=rel>1.45;
      return{html:`Your up card is the lowest, so you start the betting: <b>bring it in</b> for ${L.bring}, or <b>complete</b> to ${L.complete} with a strong start. ${name?'<b>'+name+'</b>. ':''}${good?'Your cards are strong: complete.':'Just bring it in.'}`,best:{t:good?'complete':'bring'}};
    }
    const e=B.estimate(T,0,ITERS[T.v],rand,.5),fair=1/(opp+1),rel=e/fair;
    const pot=E.potTotal(T),left=E.V[T.v].streets.length-1-T.street;
    let h=name?`<b>${name}</b>${dr.length?' and '+dr.join(' and '):''}. `:dr.length?`You have ${dr.join(' and ')}. `:'';
    if(T.v==='omaha'&&T.board.length<3)h+='You\'ll use exactly two of your cards. ';
    const bet=T.p.some((q,i)=>i&&E.live(q)&&(q.vc||q.vr));
    h+=`Wins about <b>${pct(e)}</b> against ${opp===1?'1 player':opp+' players'}${bet?', given their bets':''}. `;
    let best,verb,why;
    const unit=Math.max(1,E.V[T.v].forced==='blinds'?T.sb:Math.round(T.small/2)),clampTo=x=>Math.max(L.raise.min,Math.min(L.raise.max,Math.round(x/unit)*unit));
    const blindRaise=T.street===0&&E.V[T.v].forced==='blinds'&&T.struct!=='fl';
    // nobody has raised yet on the first round: play by hand strength, not by the price of the blinds
    const unopened=T.street===0&&!T.p.some((q,i)=>i&&q.vr>0);
    if(unopened){
      const strong=opp<=2?1.2:1.3;
      if(rel>=strong&&L.raise){const to=clampTo(blindRaise?T.bb*3:L.raise.min);best={t:'raise',to};verb=(L.bet?'bet ':'raise to ')+n(to);why='A better than average start.'}
      else if(L.check){best={t:'check'};verb='check';why='It costs nothing to see more cards.'}
      else if(rel>=1&&L.call<=E.minOpen(T)){best={t:'call'};verb='call';why='An average start, and cheap to see more.'}
      else{best={t:'fold'};verb='fold';why='A below average start.'}
    }else if(L.check){
      const want=1.15+(opp>2?.1:0);
      if(rel>=want&&L.raise){const to=clampTo(blindRaise&&T.curBet<=T.bb?T.bb*3:pot*(rel>2?.7:.55));best={t:'raise',to};verb=(L.bet?'bet ':'raise to ')+n(to);why='Make worse hands pay to see more cards.'}
      else{best={t:'check'};verb='check';why=rel<.8?'You\'re behind; see the next card for free.':'Not strong enough to bet.'}
    }else{
      const owe=L.call,need=owe/(pot+owe),margin=1+left*(T.struct==='fl'?.14:.1);
      h+=`Calling ${n(owe)} to win ${n(pot)} needs ${pct(need)}${left?' (a bit more with betting to come)':''}. `;
      if(rel>=(opp===1?1.4:1.8)&&L.raise&&e>need*1.6){const to=clampTo(blindRaise?T.curBet*3:T.curBet+(pot+owe)*.75);best={t:'raise',to};verb='raise to '+n(to);why='You\'re well ahead.'}
      else if(e>=need*margin){best={t:'call'};verb=L.allInCall?'call (all in)':'call';why='The price is right.'}
      else{best={t:'fold'};verb='fold';why=e>=need?'Close, but more bets are likely to come.':'Not enough to call.'}
    }
    // a word about the player who bet, once per game for each player
    const agg=T.p.map((q,i)=>({q,i})).filter(x=>x.i&&E.live(x.q)&&x.q.hist.some(a=>a.st===T.street&&a.a==='raise')).pop();
    let note='';T.noted=T.noted||[];
    if(agg&&!T.noted.includes(agg.q.name)){const P=B.PEOPLE.find(x=>x.name===agg.q.name);if(P){note=' '+P.say;T.noted.push(agg.q.name)}}
    return{html:h+`<b>Coach: ${verb}.</b> ${why}${note}`,best};
  }

  /* ---------- practice hands ----------
     cards are listed in the order they are dealt: a full hand to each player starting left of the button,
     then the shared cards (or, in Stud, one card each per street, and in Draw the replacement cards in drawing order). */
  const P=t=>C.parse(t);
  const LESSONS={
    holdem:{struct:'nl',bots:['Rosa','Hank'],btn:0,cards:P('9c 4d Kd Qc Ah Kh Ks 7h 2h 9d 5h'),steps:[
      {say:'In Texas Hold\'em everyone gets two private cards. Five shared cards are dealt face up in the middle. Your best five-card hand from all seven wins.'},
      {say:'Rosa and Hank have posted the blinds: small forced bets that start the pot. You have the dealer button (D), so you act first now and last on every later round.'},
      {you:{t:'raise',to:60},say:'Ace-King of hearts is one of the best starting hands. Tap <b>Raise to 60</b>.'},
      {bot:{t:'fold'}},{bot:{t:'call'}},
      {say:'The flop: three shared cards. The King gives you top pair with the best kicker, and the two hearts give you a flush draw.',street:1},
      {bot:{t:'check'}},
      {you:{t:'raise',to:70},say:'Hank checked. Bet about half the pot so worse hands pay you: <b>bet 70</b>.'},
      {bot:{t:'call'}},
      {say:'The turn is the 9 of diamonds.',street:2},
      {bot:{t:'raise',to:100}},
      {you:{t:'call'},say:'Hank bets 100. Calling costs 100 to win 370, so you need to win just over 21% of the time. Top pair plus a flush draw is far better than that: <b>call</b>.'},
      {say:'The river: the 5 of hearts gives you a flush, Ace high. With no pair in the middle, no hand can beat it.',street:3},
      {bot:{t:'check'}},
      {you:{t:'raise',to:250},say:'You have the best possible hand, so bet big: <b>bet 250</b>.'},
      {bot:{t:'call'}},
      {say:'Hank shows a pair of Kings, and your flush wins the 970 pot. That\'s a whole hand of Hold\'em! In real games the coach suggests a move every turn. Turn it off from the menu (⋯) any time.',end:true}
    ]},
    omaha:{struct:'pl',bots:['Rosa','Hank'],btn:0,cards:P('8c 8d 3s 2h As Ad 8s 7d Kh Qh Js 10s Jh 10h 2c 9c 4h'),steps:[
      {say:'Omaha is like Hold\'em, but you get four cards, and your hand must use <b>exactly two</b> of them with three of the five shared cards.'},
      {say:'That rule matters: four hearts in the middle with one heart in your hand is <b>not</b> a flush. You need two hearts of your own.'},
      {you:{t:'raise',to:70},say:'King, Queen, Jack and Ten work together for straights, and two hearts for a flush. This game is pot limit: a raise can be as big as the pot, here 70. <b>Raise to 70</b>.'},
      {bot:{t:'fold'}},{bot:{t:'call'}},
      {say:'The flop: Jack, Ten, Two. Your Jack and Ten make two pair, and you have straight and flush draws too.',street:1},
      {bot:{t:'check'}},
      {you:{t:'raise',to:100},say:'<b>Bet 100</b>, about two thirds of the pot.'},
      {bot:{t:'call'}},
      {say:'The 9 on the turn gives you a straight: your King and Queen with the Jack, Ten and Nine in the middle.',street:2},
      {bot:{t:'raise',to:200}},
      {you:{t:'call'},say:'Hank bets 200. Your straight is strong, so <b>call</b>.'},
      {say:'The 4 of hearts on the river makes your flush: your King and Queen of hearts with three hearts in the middle. Exactly two of yours, three shared.',street:3},
      {bot:{t:'check'}},
      {you:{t:'raise',to:500},say:'<b>Bet 500</b>.'},
      {bot:{t:'call'}},
      {say:'Hank had a straight, Jack high (his 8 and 7 with the Jack, Ten and Nine). Your flush wins the 1,750 pot. In Omaha hands run close, so big hands often lose: be careful with one-pair hands.',end:true}
    ]},
    draw:{struct:'nl',bots:['Rosa','Hank'],btn:0,cards:P('4c 7d 9s Jc 2h Qc Qd 8h 5s 3c 9h 9d Kc 6s 2d 7c 4s Jd 9c Ac 5d'),steps:[
      {say:'In Five-Card Draw everyone gets five private cards. After a round of betting you may swap up to three of them, then there\'s one more round of betting.'},
      {you:{t:'call'},say:'A pair of 9s is a fair start. <b>Call 20</b> to see the draw.'},
      {bot:{t:'fold'}},{bot:{t:'check'}},
      {bot:{draw:[2,3,4]}},
      {you:{draw:[2,3,4]},say:'Hank drew 3, so he probably has a pair. Keep your 9s and swap the rest: tap the <b>King, 6 and 2</b>, then <b>Draw 3</b>.'},
      {say:'You drew the 9 of clubs: three 9s!',street:1},
      {bot:{t:'raise',to:40}},
      {you:{t:'raise',to:120},say:'Hank bets 40. Three of a kind beats any pair, so <b>raise to 120</b>.'},
      {bot:{t:'call'}},
      {say:'Hank had a pair of Queens. Your three 9s win the 290 pot.',end:true}
    ]},
    stud:{struct:'fl',bots:['Rosa','Hank'],btn:0,cards:P('5c 8d 2c Kd 4s Qs 10h 10c Ad 7h 3s 9d 10d Qh 3d 2s 5h'),steps:[
      {say:'In Seven-Card Stud there are no shared cards. Everyone gets seven of their own: three face down and four face up, with betting after each new card. Best five of seven wins.'},
      {say:'Everyone paid a small ante. Rosa shows the lowest card, the 2 of clubs, so she must start the betting with a small bring-in.'},
      {bot:{t:'bring'}},{bot:{t:'call'}},
      {you:{t:'raise',to:20},say:'You have a hidden pair of 10s and an Ace showing. <b>Complete to 20</b>, a full-size bet.'},
      {bot:{t:'fold'}},{bot:{t:'call'}},
      {say:'Fourth street: one more card face up each. Whoever shows the best cards bets first. Your Ace is highest.',street:1},
      {you:{t:'raise',to:20},say:'<b>Bet 20</b>. Bets are fixed: 20 now, 40 from the next card.'},
      {bot:{t:'call'}},
      {say:'Fifth street: the 10 of diamonds gives you three 10s, two of them hidden.',street:2},
      {you:{t:'raise',to:40},say:'Bets are now 40. <b>Bet 40</b>.'},
      {bot:{t:'call'}},
      {say:'Sixth street: Hank pairs his Queens, and the 3 of diamonds gives you a full house, 10s full of 3s. Hank\'s pair showing is higher than yours, so he acts first.',street:3},
      {bot:{t:'raise',to:40}},
      {you:{t:'raise',to:80},say:'Hank bets. Your full house beats anything he\'s likely to have: <b>raise to 80</b>.'},
      {bot:{t:'call'}},
      {say:'Seventh street: the last card comes face down.',street:4},
      {bot:{t:'check'}},
      {you:{t:'raise',to:40},say:'<b>Bet 40</b>.'},
      {bot:{t:'call'}},
      {say:'Hank had a pair of Queens. Your full house wins the 417 pot. Watch the cards others show: they tell you what they can and can\'t have.',end:true}
    ]}
  };
  /* a table set up for a practice hand */
  function lessonTable(v){
    const Ls=LESSONS[v];
    const T=E.create({v,struct:Ls.struct,fmt:'cash',bots:Ls.bots.map(nm=>B.PEOPLE.find(x=>x.name===nm)),stack:2000});
    T.rig=[{btn:Ls.btn,cards:Ls.cards}];T.lesson=v;T.step=0;
    return T;
  }
  return{advise,handNow,startName,draws,LESSONS,lessonTable};
})();
if(typeof module==='object')module.exports=Coach;
