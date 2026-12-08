/* Plays each practice hand exactly as scripted and checks the cards, the turn order and the result.
   Also asks the coach for advice in many random spots to make sure it always has an answer. */
global.Cards=require('../js/cards.js');global.Engine=require('../js/engine.js');global.Bots=require('../js/bots.js');
const C=Cards,E=Engine,B=Bots,K=require('../js/coach.js');
let fails=0;const ok=(c,m)=>{if(!c){fails++;console.log('FAIL',m)}};
const POTS={holdem:970,omaha:1750,draw:290,stud:417};
for(const v of Object.keys(K.LESSONS)){
  const T=K.lessonTable(v);E.startHand(T);
  const steps=K.LESSONS[v].steps;
  for(const [k,s] of steps.entries()){
    const tag=`${v} step ${k}`;
    if(s.street!=null)ok(T.street===s.street,`${tag}: on street ${T.street}, script says ${s.street}`);
    if(s.say&&!s.you)continue;
    if(s.bot){
      ok(T.toAct>0,`${tag}: a computer player should be acting, toAct=${T.toAct}`);
      if(s.bot.draw){ok(T.phase==='draw',tag+' draw phase');E.drawCards(T,s.bot.draw)}
      else{const L=E.legal(T);const a=s.bot;
        if(a.t==='raise')ok(L.raise&&a.to>=L.raise.min&&a.to<=L.raise.max,`${tag}: raise ${a.to} legal? ${JSON.stringify(L.raise)}`);
        if(a.t==='check')ok(L.check,tag+' check legal');if(a.t==='fold')ok(L.fold,tag+' fold legal');
        if(a.t==='bring')ok(L.bring!=null,tag+' bring-in');
        E.act(T,a)}
    }
    if(s.you){
      ok(T.toAct===0,`${tag}: your turn expected, toAct=${T.toAct} phase=${T.phase}`);
      const adv=K.advise(T);ok(adv&&adv.html,tag+' coach has advice');
      if(s.you.draw){E.drawCards(T,s.you.draw);ok(JSON.stringify(adv.discard)===JSON.stringify(s.you.draw),`${tag}: coach discards ${adv.discard}`)}
      else{const L=E.legal(T);if(s.you.t==='raise')ok(L.raise&&s.you.to>=L.raise.min&&s.you.to<=L.raise.max,`${tag}: your raise ${s.you.to} legal? ${JSON.stringify(L.raise)}`);
        if(adv.best&&adv.best.t!==s.you.t)console.log(`  note ${tag}: script says ${s.you.t}, coach would ${adv.best.t}`);
        E.act(T,s.you)}
    }
  }
  ok(T.phase==='done',v+' hand finished');
  const won=T.result&&T.result.pots.reduce((a,p)=>a+(p.win.includes(0)?p.amt:0),0);
  ok(won===POTS[v],`${v}: you win ${won}, script says ${POTS[v]}`);
  console.log(v,'practice hand:',T.result.pots.map(p=>p.amt+' to '+p.win.map(w=>T.p[w].name)).join(', '),'|',C.name(T.result.scores[0]));
}
/* advice everywhere */
const rand=C.rng(3);let asked=0;
for(const v of ['holdem','omaha','draw','stud'])for(const st of E.V[v].structs){
  const T=E.create({v,struct:st,fmt:'cash',bots:B.PEOPLE.slice(0,4)});
  for(let h=0;h<25;h++){E.startHand(T,rand);
    while(T.phase==='bet'||T.phase==='draw'){
      if(T.toAct===0){const a=K.advise(T,rand);asked++;ok(a&&typeof a.html==='string'&&a.html.length>10,'advice '+v);
        const L=E.legal(T);if(a.best&&a.best.t==='raise')ok(L.raise&&a.best.to>=L.raise.min&&a.best.to<=L.raise.max,'advised raise is legal '+v+' '+JSON.stringify([a.best,L.raise]));
        if(L.draw)E.drawCards(T,a.discard);else E.act(T,a.best||{t:'check'})}
      else{const a=B.decide(T,T.toAct,2,rand);if(a.t==='draw')E.drawCards(T,a.idx);else E.act(T,a)}
    }
    E.nextHandPrep(T);T.p[0].chips=T.p[0].chips||T.buyin;
  }
}
console.log(`lessons + coach: ${asked} pieces of advice, ${fails} failures`);
process.exit(fails?1:0);
