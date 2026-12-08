/* The app: home, setup, the table, your actions, the coach, practice hands, style and results. */
const E=Engine,B=Bots,K=Coach,CC=Cards;
const TABLES={jade:['Jade','#1d6a4b','#0f3527','#145238','#09241a'],teal:['Teal','#17656c','#0b3337','#0f4c52','#062124'],burgundy:['Burgundy','#7a2635','#3d1219','#5c1a26','#250a0f'],walnut:['Walnut','#6a4429','#2f1d10','#4f311c','#1d1209'],slate:['Slate','#3d4b54','#1d252a','#2b363d','#12181c']};
const BACKS={red:['Red','#b3261e','#8c1c16'],blue:['Blue','#1f4f9e','#173b78'],green:['Green','#1f6b46','#154d32'],purple:['Purple','#5b3a8c','#432a69']};
if(!TABLES[OPT.table])OPT.table='jade';if(!BACKS[OPT.back])OPT.back='red';
function applyStyle(){
  const tb=TABLES[OPT.table],bk=BACKS[OPT.back],r=document.documentElement.style;
  r.setProperty('--felt',`light-dark(${tb[1]},${tb[2]})`);r.setProperty('--felt2',`light-dark(${tb[3]},${tb[4]})`);
  r.setProperty('--bk1',bk[1]);r.setProperty('--bk2',bk[2]);
  document.body.classList.toggle('cls',OPT.face==='classic');
  document.querySelectorAll('meta[name=theme-color]').forEach(m=>m.content=(m.media||'').includes('dark')?tb[2]:tb[1]);
}

/* ---------- games ---------- */
const ORDER=['holdem','omaha','draw','stud'];
const GD={
  holdem:{d:'Two cards each, five shared',icon:[[14,0],[13,0]]},
  omaha:{d:'Four cards each, use exactly two',icon:[[14,1],[13,1],[12,3],[11,2]]},
  draw:{d:'Five cards, swap up to three',icon:[[10,2],[10,3],[10,0],[4,1],[4,2]]},
  stud:{d:'Seven cards each, four face up',icon:[[0,0],[0,0],[12,1]]}
};
const SPEED={slow:1500,normal:950,fast:480},SPN={slow:'Slow',normal:'Normal',fast:'Fast'};
const DIFF=['','Easy','Medium','Hard'];
const COLORS=['#c0392b','#2c7be5','#8e44ad','#d68910','#16a085','#7f8c8d','#c2185b'];
const RULES={
  holdem:['Everyone gets two cards only they can see. Five shared cards are dealt face up in the middle: three at once (the flop), then one (the turn), then one more (the river).','Your hand is the best five cards from your two and the five shared cards, in any combination.','Before the flop, the two players to the left of the dealer button post the small and big blinds, forced bets that start the pot.','Betting goes round the table to the left. You can fold (give up), check (pass, if nobody has bet), call (match the bet) or raise.','There is a round of betting before the flop and after each new shared card. If more than one player is left after the river, hands are shown and the best one wins. Equal hands split the pot.'],
  omaha:['Like Hold\'em, but everyone gets four cards.','Your hand must use exactly two of your four cards and exactly three of the five shared cards. Four hearts in the middle and one heart in your hand is not a flush.','Blinds, betting rounds and showdown work just as in Hold\'em. Omaha is usually played pot limit.'],
  draw:['Everyone gets five cards only they can see. The two players left of the button post blinds.','After a round of betting, everyone still in may swap up to three cards for new ones, starting left of the button.','Then there is a second round of betting, and the best five-card hand wins.','How many cards someone draws is a clue: drawing three usually means a pair, one means two pair or a straight or flush draw, none means a strong hand or a bluff.'],
  stud:['There are no shared cards. Everyone puts in a small ante, then gets two cards face down and one face up (third street).','The lowest card showing must start the betting with a small bring-in (ties go by suit: clubs lowest, then diamonds, hearts, spades). The next player can call it, fold, or complete it to a full bet.','Fourth, fifth and sixth street each bring one more card face up; seventh street is dealt face down. On these streets the best hand showing bets first.','Your hand is the best five of your seven cards. Watch the cards others show: they tell you what they can and can\'t have.'],
  bet:{nl:'No limit: you can bet any amount from the big blind up to all your chips.',pl:'Pot limit: a bet or raise can be at most the size of the pot (counting your call).',fl:'Fixed limit: bets and raises are a set size, small on the early rounds and double on the later ones, with at most four bets a round unless only two players are left.'},
  common:['If you go all in, you can only win as much from each player as you put in. Extra chips from the others go into a side pot.','Cash game: chips are like money, and you can buy back in if you run out. Tournament: everyone starts equal, the blinds go up every 8 hands, and the last player with chips wins.']
};
const RANKS=[['Royal flush','A K Q J 10, all one suit','Ah Kh Qh Jh 10h'],['Straight flush','Five in a row, one suit','9s 8s 7s 6s 5s'],['Four of a kind','Four cards of one rank','Qc Qd Qh Qs 4d'],['Full house','Three of a kind and a pair','Jh Jc Jd 6s 6h'],['Flush','Five of one suit','Ad Jd 9d 6d 3d'],['Straight','Five in a row, any suits','10c 9d 8h 7s 6c'],['Three of a kind','Three cards of one rank','7h 7d 7s Kc 2d'],['Two pair','Two different pairs','Ks Kd 5c 5h 9s'],['Pair','Two cards of one rank','Ac Ad 10s 6h 3c'],['High card','None of the above: highest card counts','Kd Jc 8h 5s 2d']];

/* ---------- card markup ---------- */
function suitClass(s){if(OPT.suits===4)return s===1?'r':s===2?'b4':s===3?'g4':'';return s===1||s===2?'r':''}
function faceHTML(c){const r=CC.rank(c),s=CC.suit(c),R=CC.RCH[r],u=`<svg><use href="#s${s}"/></svg>`;return`<div class="ix"><b>${R}</b>${u}</div><div class="mid${r>10&&r<14?' pic':''}">${r>10&&r<14?`<svg><use href="#f${r}"/></svg>`:u}</div>`}
function cardHTML(c,x,y,cw,o={}){
  const up=c!=null&&!o.back,cls=['card',up?suitClass(CC.suit(c)):'bk',o.mini?'mini':'',o.cls||''].join(' ');
  return`<div class="${cls}" ${o.data||''} style="--cw:${cw}px;transform:translate(${x}px,${y}px)${o.z!=null?';z-index:'+o.z:''}" ${up?`aria-label="${CC.long(c)}"`:'aria-label="Face-down card"'}>${up?faceHTML(c):''}</div>`;
}
const iconCard=([r,s],x,y,cw)=>r?cardHTML(CC.make(r,s),x,y,cw,{mini:cw<34}):cardHTML(null,x,y,cw,{back:true,mini:true});

/* ---------- state ---------- */
let T=null,M=null,view='home',timer=null,autoT=null,shownBoard=0,adviceFor=null,picks=new Set(),rz=null,lastEvSt=false;
const SKEY=v=>'pk-save-v1-'+v;
function save(){if(!T||T.lesson)return;store.set(SKEY(T.v),{T,M})}
function loadSave(v){const o=store.get(SKEY(v),null);if(o&&o.T&&o.T.v===v&&!o.T.over&&o.M)return o;return null}
function clearSave(v){store.del(SKEY(v))}
const stopTimers=()=>{clearTimeout(timer);clearTimeout(autoT);timer=autoT=null};

/* ---------- home ---------- */
function drawHome(){
  const W=$('hero').clientWidth||340,cw=50,cs=[[14,0],[14,1],[13,3],[13,2],[13,0]];
  $('hero').innerHTML=cs.map(([r,s],i)=>cardHTML(CC.make(r,s),W/2-cw/2+(i-2)*36,8+Math.abs(i-2)*6,cw,{z:i})).join('');
  $('games').innerHTML=ORDER.map(k=>{const g=GD[k],ic=g.icon,n=ic.length,step=n>3?7:11,w=n>3?24:28;
    return`<button class="gcard" data-v="${k}"><span class="gicon">${ic.map((c,i)=>iconCard(c,27-w/2+(i-(n-1)/2)*step,10,w)).join('')}</span><span><b>${E.V[k].name}</b><span>${g.d}</span></span>${loadSave(k)?'<span class="res">Resume</span>':''}</button>`}).join('');
}
$('games').addEventListener('click',e=>{const b=e.target.closest('.gcard');if(b)openSetup(b.dataset.v)});

/* ---------- setup ---------- */
let SU={},suV='holdem';
const OLAB={fmt:'Game',n:'Players',diff:'Computer players',struct:'Betting',coach:'Coach'};
function suOpts(v){return{fmt:['cash','tour'],n:[2,3,4,5,6],diff:[1,2,3],struct:E.V[v].structs,coach:[1,0]}}
const optLabel=(k,x)=>k==='fmt'?(x==='cash'?'Cash game':'Tournament'):k==='n'?(x===2?'2 (heads-up)':String(x)):k==='diff'?DIFF[x]:k==='struct'?E.SNAME[x]:k==='coach'?(x?'Coach me as I play':'Off'):x;
function openSetup(v){
  suV=v;SU=Object.assign({fmt:'cash',n:6,diff:2,struct:E.V[v].structs[0]},store.get('pk-setup-'+v,{}));SU.coach=PLAY.coach?1:0;
  if(!E.V[v].structs.includes(SU.struct))SU.struct=E.V[v].structs[0];
  $('suTitle').textContent=E.V[v].name;$('suSub').textContent=GD[v].d;
  const O=suOpts(v);
  $('suOpts').innerHTML=Object.entries(O).filter(([k,vals])=>vals.length>1).map(([k,vals])=>`<div class="lbl">${OLAB[k]}</div><div class="chipset" data-k="${k}">${vals.map(x=>`<button data-x="${x}" aria-pressed="${SU[k]==x}">${optLabel(k,x)}</button>`).join('')}</div>`).join('');
  suNote();
  const sv=loadSave(v);$('suResume').hidden=!sv;$('suStart').textContent=sv?'Start a new game':'Deal';
  $('setup').hidden=false;
}
function suNote(){
  const tour=SU.fmt==='tour';
  $('suWn').textContent=(tour?'Everyone starts with 1,500 chips and the blinds go up every 8 hands. Last player with chips wins.':'Everyone starts with 2,000 chips, blinds 10 and 20. Buy back in any time you run out.')+(loadSave(suV)?' Starting a new game ends your saved one.':'');
}
$('suOpts').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const k=b.parentNode.dataset.k,raw=b.dataset.x;SU[k]=/^\d+$/.test(raw)?+raw:raw;[...b.parentNode.children].forEach(x=>x.setAttribute('aria-pressed',x===b));suNote()});
$('suCancel').addEventListener('click',()=>{$('setup').hidden=true});
$('suStart').addEventListener('click',()=>{
  const old=loadSave(suV);if(old)finishSession(old.T,old.M,'left');
  PLAY.coach=!!SU.coach;savePLAY();
  const keep=Object.assign({},SU);delete keep.coach;store.set('pk-setup-'+suV,keep);
  $('setup').hidden=true;newGame(suV,SU);
});
$('suResume').addEventListener('click',()=>{const o=loadSave(suV);$('setup').hidden=true;if(o){T=o.T;M=o.M;enter()}});
$('suTut').addEventListener('click',()=>{$('setup').hidden=true;startLesson(suV)});
$('suRules').addEventListener('click',()=>openHelp('rules',suV));

function pickBots(n){const ppl=B.PEOPLE.slice();for(let i=ppl.length-1;i>0;i--){const j=(Math.random()*(i+1))|0;[ppl[i],ppl[j]]=[ppl[j],ppl[i]]}return ppl.slice(0,n-1)}
function newGame(v,o){
  stopTimers();
  T=E.create({v,struct:o.struct,fmt:o.fmt,bots:pickBots(o.n),stack:o.fmt==='tour'?1500:2000,every:8});
  M={id:gid(),diff:o.diff,t0:0,hands:0,won:0,big:0,best:-1,rebuys:0,startedAt:Date.now(),notes:{},n:o.n};
  enter(true);
}
function enter(fresh){
  view='game';['home','game','stats'].forEach(s=>$(s).hidden=s!=='game');
  $('tip').hidden=true;closeRaise();
  requestAnimationFrame(()=>{
    if(fresh||T.phase==='idle'){startHand()}
    else{shownBoard=T.board.length;step()}
  });
}
function goHome(){stopTimers();save();closeRaise();view='home';['home','game','stats'].forEach(s=>$(s).hidden=s!=='home');$('tip').hidden=true;T=T&&T.lesson?null:T;drawHome()}
$('gHome').addEventListener('click',goHome);

/* ---------- the flow ---------- */
function startHand(){
  stopTimers();T.handled=false;E.startHand(T);shownBoard=0;picks.clear();adviceFor=null;
  if(!T.lesson)M.hands++;
  step();
}
function step(){
  stopTimers();
  const ev=T.ev.splice(0);sounds(ev);
  render();save();
  if(T.phase==='done'){revealThen(handOver);return}
  if(T.lesson){lessonStep();return}
  if(T.toAct===0){yourTurn();return}
  const me=T.p[0],watching=me.folded||me.out;
  let d=SPEED[PLAY.speed]*(watching?.45:1);
  if(lastEvSt){d+=watching?250:650;lastEvSt=false}
  timer=setTimeout(botMove,d);
}
function botMove(){
  if(!T||T.phase==='done'||T.toAct<=0)return;
  const a=B.decide(T,T.toAct,M.diff);
  if(a.t==='draw')E.drawCards(T,a.idx);else E.act(T,a);
  step();
}
function sounds(ev){
  for(const e of ev){
    if(e.t==='deal'){SND.deal()}
    else if(e.t==='street'){lastEvSt=true;setTimeout(()=>SND.flick(),80)}
    else if(e.t==='call'||e.t==='raise')SND.chips(e.t==='raise'?5:3);
    else if(e.t==='check')SND.knock();
    else if(e.t==='fold')SND.fold();
    else if(e.t==='draw'&&e.n)SND.flick();
    else if(e.t==='level')setTimeout(()=>tip(`Blinds go up to <b>${num(T.sb)} and ${num(T.bb)}</b>.`,3000),400);
  }
}
/* when everyone is all in, the remaining shared cards come one at a time */
function revealThen(fn){
  if(shownBoard>=T.board.length){fn();return}
  timer=setTimeout(()=>{shownBoard=Math.max(shownBoard+1,Math.min(3,T.board.length));SND.flick();render();revealThen(fn)},shownBoard?900:700);
}

/* ---------- your turn ---------- */
function yourTurn(){
  const L=E.legal(T);
  SND.turn();try{navigator.vibrate&&navigator.vibrate(25)}catch(e){}
  const f=$('flash');f.textContent=L.draw?'Your draw':'Your turn';f.classList.add('on');setTimeout(()=>f.classList.remove('on'),900);
  picks.clear();renderBar();renderMine();
  if(PLAY.coach){
    const key=T.handNo+':'+T.street+':'+T.phase+':'+T.p.reduce((a,p)=>a+p.total,0);
    if(adviceFor&&adviceFor.key===key){showAdvice(adviceFor.a);return}
    tip('Thinking…',0);
    setTimeout(()=>{if(!T||T.toAct!==0)return;const a=K.advise(T);adviceFor={key,a};showAdvice(a)},40);
  }else $('tip').hidden=true;
}
function showAdvice(a){
  if(!a)return;
  let btn='';if(a.discard){a.discard.forEach(i=>{});btn=a.discard.length?'<div class="tb"><button id="tPick">Pick these cards</button></div>':''}
  tip(a.html,0,btn);
  renderBar(a);renderMine(a);
}
function doAct(a){
  if(!T||T.toAct!==0)return;
  closeRaise();$('tip').hidden=true;
  if(a.t==='draw'){E.drawCards(T,[...picks]);picks.clear()}else E.act(T,a);
  step();
}

/* ---------- end of a hand ---------- */
function handOver(){
  const R=T.result,me=T.p[0],won=me.won>0;
  if(T.handled&&!T.lesson){ // already counted (e.g. the game was reopened after the hand ended)
    render();const busted=T.fmt==='cash'&&me.chips<=0;
    if(T.over||me.out){tourOver();return}
    if(busted){bustModal();return}
    renderBar();return;
  }
  T.handled=true;
  let msg;
  if(R.uncontested){const w=R.pots[0].win[0];msg=`${w?esc(T.p[w].name)+' wins':'You win'} ${num(R.pots[0].amt)}. Everyone else folded.`}
  else{
    msg=R.pots.map((pt,k)=>{const who=pt.win.map(w=>w?esc(T.p[w].name):'You'),nm=CC.name(pt.score);const label=R.pots.length>1?(k?'Side pot':'Main pot')+' '+num(pt.amt)+': ':'';
      return label+(pt.win.length>1?who.join(' and ')+' split '+(R.pots.length>1?'it':num(pt.amt)):who[0]+(who[0]==='You'?' win ':' wins ')+(R.pots.length>1?'it':num(pt.amt)))+(pt.alone?'':' with '+nm.charAt(0).toLowerCase()+nm.slice(1))}).join('. ')+'.';
  }
  if(!T.lesson){
    if(won)M.won++;
    const got=me.won-me.total;if(won&&me.won>M.big)M.big=me.won;
    if(!R.uncontested&&R.scores&&R.scores[0]!=null&&R.scores[0]>M.best)M.best=R.scores[0];
    handStats(T.v,won,!R.uncontested&&R.scores&&R.scores[0]!=null,me.won,R.scores&&R.scores[0]);
    void got;
  }
  if(won)setTimeout(()=>SND.win(),200);else if(!R.uncontested&&!me.folded)setTimeout(()=>SND.lose(),200);
  render();
  if(T.lesson){lessonStep();return}
  E.nextHandPrep(T);
  const busted=T.fmt==='cash'&&T.p[0].chips<=0;
  if(T.over||T.p[0].out){save();tip(msg,0);setTimeout(()=>tourOver(),1600);renderBar();return}
  if(busted){tip(msg,0);renderBar();setTimeout(bustModal,1400);return}
  tip(msg,0);renderBar();
  const auto=me.folded||(R.uncontested&&!won);
  if(auto)autoT=setTimeout(()=>{if(T&&T.phase==='done'&&view==='game'&&modalsClosed())nextHand()},2600);
  save();
}
const modalsClosed=()=>[...document.querySelectorAll('.modal')].every(m=>m.hidden);
function nextHand(){stopTimers();$('tip').hidden=true;startHand()}
function bustModal(){
  $('endT').textContent='Out of chips';$('endSub').textContent=`${E.V[T.v].name} · cash game`;
  $('endRes').innerHTML=`<div><b>${M.hands}</b><span>Hands</span></div><div><b class="neg">${signed(net())}</b><span>Result so far</span></div>`;
  $('endNote').textContent='Buy back in for another 2,000 chips, or leave the table.';
  $('endGo').textContent='Buy back in';$('endAlt').textContent='Leave the table';$('endAlt').hidden=false;
  endMode='bust';$('endM').hidden=false;
}
const net=()=>T.p[0].chips-T.buyin*(1+M.rebuys);
const ordinal=n=>n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th');
function tourOver(){
  const pl=E.place(T,0)||1,of=T.p.length;
  finishSession(T,M,pl===1?'won':'out');clearSave(T.v);
  $('endT').textContent=pl===1?'You won the tournament!':`You finished ${ordinal(pl)}`;
  $('endSub').textContent=`${E.V[T.v].name} · ${of} players · ${E.SNAME[T.struct]}`;
  $('endRes').innerHTML=`<div><b>${ordinal(pl)}</b><span>of ${of}</span></div><div><b>${M.hands}</b><span>Hands</span></div>`;
  const s=calc(sorted(T.v).filter(r=>r.fmt==='tour'));
  $('endNote').textContent=pl===1?(s.wins===1?'Your first tournament win in '+E.V[T.v].name+'!':`That's ${s.wins} tournament wins.`):pl<=3?'In the money: a top-three finish.':`Winner: ${T.p[T.places[0]].name}.`;
  $('endGo').textContent='Play again';$('endAlt').textContent='See your results';$('endAlt').hidden=false;
  endMode='tour';$('endM').hidden=false;if(pl===1)SND.win();
}
let endMode='';
$('endGo').addEventListener('click',()=>{$('endM').hidden=true;
  if(endMode==='bust'){M.rebuys++;T.p[0].chips=T.buyin;save();tip('Bought back in for 2,000 chips.',1800);nextHand();return}
  if(endMode==='lesson'){newFromSetup(T.v);return}
  newFromSetup(T.v);
});
$('endAlt').addEventListener('click',()=>{$('endM').hidden=true;
  if(endMode==='bust'){finishSession(T,M,'left');clearSave(T.v);T=null;goHome();return}
  if(endMode==='lesson'){startLesson(T.v);return}
  openStats(T.v);
});
$('endHome').addEventListener('click',()=>{$('endM').hidden=true;if(endMode==='bust'){finishSession(T,M,'left');clearSave(T.v);T=null}goHome()});
function newFromSetup(v){const o=Object.assign({fmt:'cash',n:6,diff:2,struct:E.V[v].structs[0]},store.get('pk-setup-'+v,{}));newGame(v,o)}

/* ---------- drawing the table ---------- */
/* seat spots round the table for 1-5 opponents, clockwise from your left: [x across, 'top' or 'side'] */
const POS={1:[[.5,'top']],2:[[.25,'top'],[.75,'top']],3:[[.15,'side'],[.5,'top'],[.85,'side']],4:[[.15,'side'],[.27,'top'],[.73,'top'],[.85,'side']],5:[[.14,'side'],[.18,'top'],[.5,'top'],[.82,'top'],[.86,'side']]};
let G=null;
function geom(){
  const tb=$('table'),W=tb.clientWidth,H=tb.clientHeight,n=T.p.length-1,v=T.v;
  const compact=!!E.V[v].board; // shared-card games: opponents' cards tuck behind their name plates
  const sw=Math.min(118,Math.max(86,W*.29));
  const maxC=v==='stud'?7:v==='draw'?5:v==='omaha'?4:2;
  const scw=compact?15:Math.min(v==='stud'?27:20,sw/(1+(maxC-1)*.5)),sch=Math.round(scw*1.42);
  const plateH=36,labH=21,seatH=compact?plateH+labH:plateH+3+sch+labH;
  const P=POS[n]||POS[5],hasSide=P.some(x=>x[1]==='side');
  const potH=26;let bcw=compact?Math.min(58,(Math.min(W,520)*.66-16)/5):0;
  let top=seatH+4,cy,sideY;
  for(let k=0;k<12;k++){
    const bh=compact?bcw*1.42:0,ch=potH+(compact?6+bh:0);
    cy=top+ch/2;sideY=hasSide?top+ch+6:0;
    const bottom=hasSide?sideY+seatH:top+ch;
    if(bottom<=H-6||!compact||bcw<30)break;
    bcw-=3;
  }
  if(!hasSide&&compact){/* room to spare: centre the shared cards in the space below the top row */const bh=bcw*1.42,ch=potH+6+bh;cy=Math.max(cy,top+(H-top)/2-6);void ch}
  if(hasSide&&sideY+seatH>H-4)sideY=Math.max(top,H-4-seatH);
  // spare height: drop the top row a little and spread the rest out
  const used=hasSide?sideY+seatH:cy+(compact?(potH+6+bcw*1.42)/2:potH/2),spare=Math.max(0,H-30-used);
  const y0=Math.max(compact?13:0,Math.min(16,spare*.15)),mid=Math.min(60,spare*.35);
  cy+=y0+mid*.6;sideY+=y0+mid;
  // showdown in shared-card games: opponents' cards open up under their names, so the middle moves down
  if(compact&&T.phase==='done'&&T.result&&!T.result.uncontested){
    const bh=bcw*1.42,topB=y0+plateH+Math.min(32,sw/2)*1.42+labH+18;
    cy=Math.max(cy,topB+bh/2);
    if(hasSide)sideY=Math.max(sideY,Math.min(H-seatH-2,cy+bh/2+potH+8));
  }
  const seats=P.map(([px,pos])=>({x:px*W,y:pos==='top'?y0:sideY,side:pos==='side'}));
  return{W,H,sw,scw,sch,seatH,seats,cx:W/2,cy,bcw,compact,hasBoard:compact};
}
function render(){
  if(!T||view!=='game')return;
  G=geom();const{W,H,sw,scw,sch,seats,cx,cy,bcw,compact}=G;
  const tb=$('table');tb.style.setProperty('--sw',sw+'px');tb.style.setProperty('--sch',sch+'px');
  const rail=$('rail');rail.style.left='2%';rail.style.right='2%';rail.style.top=G.seatH*.45+'px';rail.style.bottom='4px';
  const done=T.phase==='done',R=T.result;
  const winners=new Set();if(done&&R)R.pots.forEach(p=>p.win.forEach(w=>winners.add(w)));
  const winCards=new Set();
  if(done&&R&&!R.uncontested)for(const w of winners){E.best5(T,T.p[w]).forEach(c=>winCards.add(c))}
  let h='';
  T.p.forEach((p,i)=>{if(!i)return;const s=seats[i-1];
    const show=done&&p.shown&&R&&!R.uncontested;
    const cls=['seat',compact?'cpt':'',show&&compact?'shown':'',T.toAct===i&&!done?'on':'',p.folded&&!p.out?'fold':'',p.out?'out':'',done&&winners.has(i)?'won':''].join(' ');
    const n=p.cards.length;
    let cw=scw,step,box='';
    let shift=0;
    if(show){const rowW=Math.min(Math.max(sw,W*.44),170);cw=Math.min(32,rowW/(1+(n-1)*.62));step=n>1?Math.min(cw*.9,(rowW-cw)/(n-1)):0;
      const full=cw+step*(n-1),left=s.x-full/2;shift=Math.min(Math.max(0,4-left),0)+Math.max(0,4-left)-Math.max(0,left+full-(W-4));
      box=`height:${cw*1.42}px;width:${full}px;margin-left:${(sw-full)/2+shift}px`}
    else if(compact){step=cw*.4;box=`width:${cw+step*(n-1)}px;height:${cw*1.42}px`}
    else step=n>1?Math.min(scw*.78,(sw-scw)/(n-1)):0;
    const x0=show?0:compact?0:(sw-(cw+step*(n-1)))/2;
    const cards=p.cards.map((x,k)=>{const face=x.up||show;const c=face?x.c:null;return cardHTML(c,x0+k*step,0,cw,{mini:true,back:!face,cls:(face&&done&&winCards.size&&winners.has(i)?(winCards.has(x.c)?'win':'dim'):'')})}).join('');
    let lab=p.out?'Out':p.last||'';
    if(p.bet>0&&/blind$/i.test(lab))lab+=' '+num(p.bet);
    let lc=/^(Raise|Bet|All in|Completes)/.test(lab)?'agg':'';
    if(show&&R.scores&&R.scores[i]!=null){lab=shortName(R.scores[i]);lc='hn'}
    if(done&&winners.has(i)&&R.uncontested){lab='Wins '+num(p.won);lc='hn'}
    const hc=p.out||(!n)?'':`<div class="hc" style="${box}">${cards}</div>`;
    const tuck=compact&&!show;
    h+=`<div class="${cls}" style="left:${s.x-sw/2}px;top:${s.y}px"><div class="who"><span class="av" style="background:${COLORS[i%COLORS.length]}">${esc(p.name[0])}</span><span class="nm"><b>${esc(p.name)}</b><span>${p.out?'–':num(p.chips)}</span></span>${tuck?hc:''}${i===T.btn&&!p.out?'<span class="dbtn">D</span>':''}</div>${tuck?'':hc}<div class="lastA ${lc}">${esc(lab)}</div></div>`;
  });
  $('seats').innerHTML=h;
  // pot and shared cards
  const c=$('center');c.style.left=cx+'px';c.style.top=cy+'px';c.classList.toggle('done',done);
  const pot=E.potTotal(T);
  $('pot').innerHTML=done&&R?`<span class="chip"></span>${R.pots.length>1?R.pots.map((p,k)=>(k?'Side ':'Main ')+num(p.amt)).join(' · '):'Pot '+num(R.pots[0].amt)}`:pot?`<span class="chip"></span>Pot ${num(pot)}`:'';
  if(G.hasBoard){
    const gap=4,bw=5*bcw+4*gap;$('board').style.width=bw+'px';$('board').style.height=bcw*1.42+'px';
    let bh='';for(let k=0;k<5;k++){const x=k*(bcw+gap);
      if(k<T.board.length&&k<Math.max(shownBoard,done?0:T.board.length)){const cc=T.board[k];bh+=cardHTML(cc,x,0,bcw,{cls:(winCards.size?(winCards.has(cc)?'win':'dim'):'')+(k>=prevBoard?' new':'')})}
      else bh+=`<div class="slotc" style="left:${x}px;width:${bcw}px;height:${bcw*1.42}px;border-radius:${bcw*.1}px"></div>`}
    $('board').innerHTML=bh;prevBoard=Math.min(T.board.length,done?shownBoard:T.board.length);
  }else{$('board').innerHTML='';$('board').style.height='0';$('board').style.width='0'}
  if(!done)shownBoard=T.board.length;
  // header
  $('gTitle').textContent=T.lesson?E.V[T.v].short+' practice':E.V[T.v].name;
  const st=E.V[T.v].forced==='blinds'?`Blinds ${num(T.sb)}/${num(T.bb)}`:`Bets ${num(T.small)}/${num(T.big)}`;
  const parts=[E.SNAME[T.struct],st];
  if(!T.lesson){parts.push('Hand '+T.handNo);if(T.fmt==='cash'&&M&&net())parts.push(signed(net()));if(T.fmt==='tour')parts.push(`${E.inPlay(T).length} left`)}
  $('gSub').textContent=parts.join(' · ');
  renderMine();renderBar();
}
let prevBoard=0;
const shortName=s=>{const c=CC.cat(s);return c===8&&((s>>16)&15)===14?'Royal flush':c===1?'Pair of '+CC.RPL[(s>>16)&15]:c===0?CC.RNAME[(s>>16)&15]+' high':CC.CAT[c]};

function renderMine(adv){
  if(!T)return;
  const p=T.p[0],box=$('mine'),W=box.clientWidth||340,n=p.cards.length;
  const done=T.phase==='done',R=T.result;
  const maxW=Math.min(W,560);
  let cw=Math.min(78,n<=2?78:n===4?70:n>=6?54:64);
  let step=cw+6;if(n*step-6>maxW){step=(maxW-cw)/(n-1)}
  const tot=cw+step*(n-1),x0=(W-tot)/2,hgt=cw*1.42;
  box.style.height=(hgt+(T.phase==='draw'?14:4))+'px';
  const winCards=new Set();if(done&&R&&!R.uncontested&&R.pots.some(pt=>pt.win.includes(0)))E.best5(T,p).forEach(c=>winCards.add(c));
  const sug=adv&&adv.discard?new Set(adv.discard):adviceFor&&adviceFor.a&&adviceFor.a.discard&&T.phase==='draw'&&T.toAct===0?new Set(adviceFor.a.discard):new Set();
  box.innerHTML=p.cards.map((x,k)=>{const cls=[T.v==='stud'&&!x.up?'down':'',picks.has(k)?'pick':'',sug.has(k)&&T.phase==='draw'?'sugg':'',winCards.size?(winCards.has(x.c)?'win':'dim'):'',x.fresh&&T.phase!=='done'?'new':''].join(' ');
    return cardHTML(x.c,x0+k*step,T.phase==='draw'?12:2,cw,{cls,data:`data-k="${k}"`,z:k})}).join('');
  $('me').classList.toggle('turn',T.toAct===0&&!done);
  const hn=p.out?'Out':p.folded?'Folded':K.handNow(T,p);
  $('meHand').textContent=hn;
  $('meChips').innerHTML=`<span class="chip"></span>${num(p.chips)}`;
  $('meBet').textContent=p.bet?(p.last&&/blind$/i.test(p.last)?p.last+' '+num(p.bet):'Bet '+num(p.bet)):'';
  $('meD').hidden=T.btn!==0;
}
$('mine').addEventListener('click',e=>{
  const c=e.target.closest('.card');if(!c||!T||T.phase!=='draw'||T.toAct!==0)return;
  const k=+c.dataset.k;if(picks.has(k))picks.delete(k);else{if(picks.size>=E.V[T.v].maxDraw){SND.blocked();tip(`You can swap up to ${E.V[T.v].maxDraw} cards.`,1800);return}picks.add(k)}
  SND.tick();renderMine();renderBar();
});

/* ---------- action buttons ---------- */
function renderBar(adv){
  const bar=$('bar');if(!T)return;
  adv=adv||(adviceFor&&T.toAct===0?adviceFor.a:null);
  const sug=t=>PLAY.coach&&adv&&adv.best&&adv.best.t===t?' sug':'';
  if(T.phase==='done'){
    if(T.lesson){bar.innerHTML='';return}
    const busted=T.fmt==='cash'&&T.p[0].chips<=0;
    bar.innerHTML=T.over||T.p[0].out||busted?'<button class="act wait" disabled>Hand over</button>':'<button class="act gold" id="bNext">Next hand</button>';return;
  }
  if(T.toAct!==0){
    const p=T.p[T.toAct],me=T.p[0];
    bar.innerHTML=`<button class="act wait" disabled>${me.folded?'You folded · ':''}${p?esc(p.name)+(T.phase==='draw'?' is drawing…':' is thinking…'):''}</button>`;return;
  }
  const L=E.legal(T),lessonNeed=T.lesson?(lessonYou()||{t:'none',draw:[-1]}):null;
  const dis=t=>lessonNeed&&lessonNeed.t!==t?' disabled':'';
  if(L.draw){
    const n=picks.size;const need=lessonNeed&&lessonNeed.draw;
    const okL=!need||(need.length===n&&need.every(k=>picks.has(k)));
    bar.innerHTML=n?`<button class="act" id="bClear"${need?' disabled':''}>Keep all</button><button class="act pri" id="bDraw"${okL?'':' disabled'}>Draw ${n}<small>${n===1?'card':'cards'}</small></button>`:`<button class="act pri" id="bDraw"${need&&need.length?' disabled':''}>Stand pat<small>keep all five</small></button>`;
    return;
  }
  if(L.bring!=null){
    bar.innerHTML=`<button class="act${sug('bring')}" id="bBring"${dis('bring')}>Bring in<small>${num(L.bring)}</small></button><button class="act pri${sug('complete')}" id="bComplete"${dis('raise')&&dis('complete')}>Complete<small>to ${num(L.complete)}</small></button>`;return;
  }
  let h='';
  if(L.fold)h+=`<button class="act${sug('fold')}" id="bFold"${dis('fold')}>Fold</button>`;
  if(L.check)h+=`<button class="act${sug('check')}" id="bCheck"${dis('check')}>Check</button>`;
  else h+=`<button class="act${sug('call')}" id="bCall"${dis('call')}>${L.allInCall?'All in':'Call'}<small>${num(L.call)}</small></button>`;
  if(L.raise){
    const word=T.v==='stud'&&T.curBet>0&&T.curBet<T.small?'Complete':L.bet?'Bet':'Raise',fixed=L.raise.min===L.raise.max;
    const amt=lessonNeed&&lessonNeed.t==='raise'?lessonNeed.to:fixed?L.raise.min:null;
    const all=L.raise.max>=T.p[0].bet+T.p[0].chips&&fixed;
    h+=`<button class="act pri${sug('raise')}" id="bRaise"${dis('raise')}>${all?'All in':word}${amt!=null?`<small>${L.bet||all?'':'to '}${num(amt)}</small>`:''}</button>`;
  }
  bar.innerHTML=h;
}
$('bar').addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b||b.disabled||!T)return;
  SND.init();
  const id=b.id,L=E.legal(T);
  if(id==='bNext'){nextHand();return}
  if(id==='bFold')return humanAct({t:'fold'});
  if(id==='bCheck')return humanAct({t:'check'});
  if(id==='bCall')return humanAct({t:'call'});
  if(id==='bBring')return humanAct({t:'bring'});
  if(id==='bComplete')return humanAct({t:'complete'});
  if(id==='bClear'){picks.clear();renderMine();renderBar();return}
  if(id==='bDraw')return humanAct({t:'draw'});
  if(id==='bRaise'){
    const need=T.lesson?lessonYou():null;
    if(need&&need.t==='raise')return humanAct({t:'raise',to:need.to});
    if(L.raise.min===L.raise.max)return humanAct({t:'raise',to:L.raise.min});
    openRaise(L);
  }
});
function humanAct(a){
  if(T.lesson){const need=lessonYou();if(need&&!lessonMatch(need,a)){SND.blocked();return}T.step++}
  doAct(a);
}

/* ---------- the raise panel ---------- */
function openRaise(L){
  const p=T.p[0],pot=E.potTotal(T),owe=T.curBet-p.bet,all=p.bet+p.chips;
  const sug=PLAY.coach&&adviceFor&&adviceFor.a&&adviceFor.a.best&&adviceFor.a.best.t==='raise'?adviceFor.a.best.to:null;
  rz={min:L.raise.min,max:L.raise.max,val:sug||L.raise.min,bet:L.bet,step:Math.max(1,E.V[T.v].forced==='blinds'?T.sb:Math.round(T.small/2))};
  const pre=[];
  const add=(lab,v)=>{v=Math.round(Math.max(rz.min,Math.min(rz.max,v)));if(!pre.some(x=>x[1]===v))pre.push([lab,v])};
  if(sug!=null)add('Coach',sug);
  add('Min',rz.min);
  if(T.street===0&&E.V[T.v].forced==='blinds'&&T.curBet<=T.bb){add('3× blind',T.bb*3)}
  else{add('½ pot',T.curBet+(pot+owe)/2);add('¾ pot',T.curBet+(pot+owe)*.75)}
  add(T.struct==='pl'?'Pot':'Pot',T.curBet+pot+owe);
  if(rz.max===all)add('All in',all);
  $('rzPre').innerHTML=pre.slice(0,5).map(([l,v])=>`<button data-v="${v}">${l}</button>`).join('');
  const r=$('rzRange');r.min=rz.min;r.max=rz.max;r.step=1;r.value=rz.val;
  $('rz').hidden=false;$('bar').hidden=true;$('tip').hidden=true;updRaise();
}
function updRaise(){
  const v=rz.val,all=T.p[0].bet+T.p[0].chips;
  $('rzRange').value=v;
  $('rzGo').textContent=v>=all?`All in ${num(v)}`:rz.bet?`Bet ${num(v)}`:`Raise to ${num(v)}`;
}
function closeRaise(){const was=!!rz;$('rz').hidden=true;$('bar').hidden=false;rz=null;if(was&&T&&T.toAct===0&&PLAY.coach&&adviceFor&&!T.lesson)showAdvice(adviceFor.a)}
$('rzRange').addEventListener('input',e=>{rz.val=+e.target.value;updRaise()});
$('rzPre').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;rz.val=+b.dataset.v;SND.tick();updRaise()});
$('rzMinus').addEventListener('click',()=>{rz.val=Math.max(rz.min,rz.val-rz.step*2);updRaise()});
$('rzPlus').addEventListener('click',()=>{rz.val=Math.min(rz.max,rz.val+rz.step*2);updRaise()});
$('rzX').addEventListener('click',closeRaise);
$('rzGo').addEventListener('click',()=>{const v=rz.val;closeRaise();humanAct({t:'raise',to:v})});

/* ---------- the tip line ---------- */
function tip(html,ms=3600,btns){const t=$('tip');t.innerHTML=html+(btns||'');t.hidden=false;clearTimeout(t._h);if(ms)t._h=setTimeout(()=>{t.hidden=true},ms)}
$('tip').addEventListener('click',e=>{
  if(e.target.id==='tPick'&&adviceFor&&adviceFor.a&&adviceFor.a.discard){picks=new Set(adviceFor.a.discard);SND.tick();renderMine();renderBar()}
  if(e.target.id==='tNext'){if(T&&T.lesson){T.step++;step()}}
  if(e.target.id==='tPlay'){const v=T.v;newFromSetup(v)}
  if(e.target.id==='tAgain'){startLesson(T.v)}
  if(e.target.id==='tHome'){goHome()}
});

/* ---------- practice hands ---------- */
function startLesson(v){
  stopTimers();T=K.lessonTable(v);M={id:'lesson',diff:2,t0:0,hands:0,won:0,big:0,best:-1,rebuys:0,notes:{}};
  view='game';['home','game','stats'].forEach(s=>$(s).hidden=s!=='game');closeRaise();
  requestAnimationFrame(()=>{E.startHand(T);shownBoard=0;step()});
}
const lessonCur=()=>T&&T.lesson?K.LESSONS[T.lesson].steps[T.step]:null;
function lessonYou(){const s=lessonCur();return s&&s.you&&T.toAct===0?s.you:null}
function lessonMatch(need,a){if(need.draw)return a.t==='draw';if(need.t==='raise')return a.t==='raise'||a.t==='complete';return need.t===a.t}
function lessonStep(){
  const s=lessonCur();
  if(T.phase==='done'&&!(s&&s.say)){return}
  if(!s){return}
  if(s.end){tip(s.say,0,`<div class="tb"><button class="pri" id="tPlay">Play ${E.V[T.v].short}</button><button id="tAgain">Again</button><button id="tHome">All games</button></div>`);renderBar();return}
  if(s.say&&!s.you){tip(s.say,0,'<div class="tb"><button class="pri" id="tNext">Next</button></div>');renderBar();return}
  if(s.bot){
    timer=setTimeout(()=>{const a=s.bot;T.step++;if(a.draw)E.drawCards(T,a.draw);else E.act(T,a);step()},lastEvSt?1300:1000);lastEvSt=false;
    $('tip').hidden=true;return;
  }
  if(s.you){
    if(T.toAct!==0){return}
    SND.turn();tip(s.say,0);
    if(s.you.draw){adviceFor={key:'lesson',a:{discard:s.you.draw}}}
    renderBar();renderMine();
  }
}

/* ---------- menu ---------- */
function drawMenu(){
  $('mTitle').textContent=E.V[T.v].name;
  $('mCoach').innerHTML=[[1,'On'],[0,'Off']].map(([v,n])=>`<button data-c="${v}" aria-pressed="${PLAY.coach===!!v}">${n}</button>`).join('');
  $('mSpeed').innerHTML=Object.keys(SPEED).map(k=>`<button data-s="${k}" aria-pressed="${PLAY.speed===k}">${SPN[k]}</button>`).join('');
  $('mLeave').textContent=T.lesson?'Stop practice':T.fmt==='tour'?'Quit the tournament':`Leave the table (${signed(net())})`;
  $('mTut').hidden=!!T.lesson;
}
$('gMenu').addEventListener('click',()=>{if(!T)return;drawMenu();$('menu').hidden=false});
$('mClose').addEventListener('click',()=>{$('menu').hidden=true});
$('mCoach').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;PLAY.coach=b.dataset.c==='1';savePLAY();drawMenu();
  if(T.toAct===0&&T.phase!=='done'&&!T.lesson){if(PLAY.coach)yourTurn();else{$('tip').hidden=true;renderBar()}}});
$('mSpeed').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;PLAY.speed=b.dataset.s;savePLAY();drawMenu()});
$('mRanks').addEventListener('click',()=>{$('menu').hidden=true;openHelp('ranks',T.v)});
$('mRules').addEventListener('click',()=>{$('menu').hidden=true;openHelp('rules',T.v)});
$('mTut').addEventListener('click',()=>{$('menu').hidden=true;save();startLesson(T.v)});
let leaveArm=null;
$('mLeave').addEventListener('click',()=>{
  if(T.lesson){$('menu').hidden=true;goHome();return}
  const b=$('mLeave');
  if(!leaveArm){b.textContent='Tap again to leave';leaveArm=setTimeout(()=>{leaveArm=null;drawMenu()},3500);return}
  clearTimeout(leaveArm);leaveArm=null;$('menu').hidden=true;
  finishSession(T,M,T.fmt==='tour'?'quit':'left');clearSave(T.v);stopTimers();T=null;goHome();
});

/* ---------- rules and hand rankings ---------- */
let hlV='holdem',hlT='ranks';
function openHelp(t,v){hlT=t;hlV=v;drawHelp();$('help').hidden=false}
function drawHelp(){
  [...$('hlTabs').children].forEach(b=>b.setAttribute('aria-pressed',b.dataset.t===hlT));
  if(hlT==='ranks'){
    $('hlTitle').textContent='Hand rankings';
    $('hlBody').innerHTML='<ul class="ranks">'+RANKS.map(([n,d,cs])=>`<li><div><b>${n}</b><span>${d}</span></div><div class="rc">${CC.parse(cs).map((c,i)=>cardHTML(c,i*21,0,24,{mini:true})).join('')}</div></li>`).join('')+'</ul><p class="wn">Best at the top. When two hands match, the higher cards win; suits never break a tie.</p>';
  }else{
    $('hlTitle').textContent=E.V[hlV].name;
    const st=(T&&T.v===hlV?T.struct:E.V[hlV].structs[0]);
    $('hlBody').innerHTML='<ul class="rules">'+RULES[hlV].concat(E.V[hlV].structs.map(s=>RULES.bet[s]),RULES.common).map(r=>`<li>${esc(r)}</li>`).join('')+'</ul>';void st;
  }
}
$('hlTabs').addEventListener('click',e=>{const b=e.target.closest('button');if(b){hlT=b.dataset.t;drawHelp()}});
$('hlClose').addEventListener('click',()=>{$('help').hidden=true});

/* ---------- sound and style ---------- */
function setSnd(){const on=!SO.mute;$('gSnd').innerHTML=on?'<svg class="i" viewBox="0 0 24 24"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/></svg>':'<svg class="i" viewBox="0 0 24 24"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="m16 9 6 6M22 9l-6 6"/></svg>';$('gSnd').setAttribute('aria-label',on?'Mute sound':'Turn sound on')}
$('gSnd').addEventListener('click',()=>{SO.mute=!SO.mute;saveSO();setSnd();SND.init();SND.music();if(!SO.mute)SND.tick()});
function drawStyle(){
  const ex=CC.parse('10h Qs 7d');
  $('faces').innerHTML=[['big','Large print'],['classic','Classic']].map(([k,n])=>`<button class="sty" data-f="${k}" aria-pressed="${OPT.face===k}"><span class="pv ${k==='classic'?'cls':''}">${ex.map((c,i)=>cardHTML(c,14+i*30,8,40)).join('')}</span>${n}</button>`).join('');
  $('suitSet').innerHTML=[[2,'Red and black'],[4,'Four colors']].map(([v,n])=>`<button data-s="${v}" aria-pressed="${OPT.suits===v}">${n}</button>`).join('');
  $('backs').innerHTML=Object.entries(BACKS).map(([k,b])=>`<button data-b="${k}" aria-pressed="${OPT.back===k}"><i style="background:repeating-linear-gradient(45deg,${b[1]} 0 4px,${b[2]} 4px 8px)"></i>${b[0]}</button>`).join('');
  $('tbls').innerHTML=Object.entries(TABLES).map(([k,t])=>`<button data-tb="${k}" aria-pressed="${OPT.table===k}"><i style="background:radial-gradient(circle at 40% 35%,${t[1]},${t[3]})"></i>${t[0]}</button>`).join('');
  $('sfxSet').innerHTML=[['1','On'],['0','Off']].map(([v,n])=>`<button data-sfx="${v}" aria-pressed="${(SO.sfx!==false)===(v==='1')}">${n}</button>`).join('');
  $('musSet').innerHTML=[['1','On'],['0','Off']].map(([v,n])=>`<button data-mus="${v}" aria-pressed="${(SO.music!==false)===(v==='1')}">${n}</button>`).join('');
  $('musVol').value=SO.vol==null?.5:SO.vol;
}
const restyle=()=>{saveOPT();applyStyle();drawStyle();if(view==='game')render();else drawHome()};
$('faces').addEventListener('click',e=>{const b=e.target.closest('button');if(b){OPT.face=b.dataset.f;restyle()}});
$('suitSet').addEventListener('click',e=>{const b=e.target.closest('button');if(b){OPT.suits=+b.dataset.s;restyle()}});
$('backs').addEventListener('click',e=>{const b=e.target.closest('button');if(b){OPT.back=b.dataset.b;restyle()}});
$('tbls').addEventListener('click',e=>{const b=e.target.closest('button');if(b){OPT.table=b.dataset.tb;restyle()}});
$('sfxSet').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;SO.sfx=b.dataset.sfx==='1';if(SO.sfx)SO.mute=false;saveSO();drawStyle();setSnd();SND.music();SND.tick()});
$('musSet').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;SO.music=b.dataset.mus==='1';if(SO.music)SO.mute=false;saveSO();drawStyle();setSnd();SND.init();SND.music()});
$('musVol').addEventListener('input',e=>{SO.vol=+e.target.value;saveSO();SND.music()});
$('hStyle').addEventListener('click',()=>{drawStyle();$('style').hidden=false});
$('styDone').addEventListener('click',()=>{$('style').hidden=true});

addEventListener('resize',()=>{if(view==='game')render()});
new ResizeObserver(()=>{if(view==='game')render()}).observe($('table'));
/* time at the table */
setInterval(()=>{if(T&&M&&!T.lesson&&view==='game'&&!document.hidden){M.t0=(M.t0||0)+1;if(M.t0%15===0)save()}},1000);
document.addEventListener('visibilitychange',()=>{if(document.hidden)save()});

/* ---------- results ---------- */
const RKEY='pk-results-v1',HKEY='pk-hands-v1',RES=new Map(),deleting=new Set();
const nz=x=>Math.round(Number(x)||0);
function clean(r){
  if(!r||typeof r!=='object')return null;const id=String(r.id||'');
  if(!/^[\w.-]{4,60}$/.test(id)||!ORDER.includes(r.game)||!['cash','tour'].includes(r.fmt))return null;
  return{id,game:r.game,fmt:r.fmt,status:String(r.status||'').replace(/\W/g,'').slice(0,8),place:Math.max(0,nz(r.place)),of:Math.max(0,nz(r.of)),net:nz(r.net),hands:Math.max(0,nz(r.hands)),won:Math.max(0,nz(r.won)),t:Math.max(0,nz(r.t)),v:String(r.v||'').replace(/[^\w ,.'-]/g,'').slice(0,40),at:Math.max(0,nz(r.at)),synced:!!r.synced};
}
(store.get(RKEY,[])||[]).forEach(r=>{const c=clean(r);if(c)RES.set(c.id,c)});
function saveRes(){store.set(RKEY,[...RES.values()])}
let HS=store.get(HKEY,{});
function handStats(v,won,sd,amt,score){const h=HS[v]||(HS[v]={hands:0,won:0,sd:0,sdWon:0,big:0,best:-1});h.hands++;if(won)h.won++;if(sd){h.sd++;if(won)h.sdWon++}if(won&&amt>h.big)h.big=amt;if(sd&&score!=null&&score>h.best)h.best=score;store.set(HKEY,HS)}
function finishSession(t,m,status){
  if(!t||!m||t.lesson||m.recorded)return;
  if(m.hands<1||(m.hands<2&&t.fmt==='cash'))return;
  m.recorded=true;
  const of=t.p.length;
  const r={id:m.id,game:t.v,fmt:t.fmt,status,place:t.fmt==='tour'?(E.place(t,0)||(status==='won'?1:E.inPlay(t).length)):0,of,net:t.fmt==='cash'?t.p[0].chips-t.buyin*(1+m.rebuys):0,hands:m.hands,won:m.won,t:m.t0||0,v:`${E.SNAME[t.struct]}, ${DIFF[m.diff]}`,at:Date.now(),synced:false};
  RES.set(r.id,r);saveRes();queueUp(r);renderStats();
}
const sorted=f=>[...RES.values()].filter(r=>f==='all'||r.game===f).sort((a,b)=>a.at-b.at);
const when=ms=>new Date(ms).toLocaleString([],{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
const tile=(v,l,s='')=>`<div class="tile"><b>${v}</b><span>${l}</span>${s?`<small>${s}</small>`:''}</div>`;
function calc(list){
  const tours=list.filter(r=>r.fmt==='tour'),cash=list.filter(r=>r.fmt==='cash');
  const wins=tours.filter(r=>r.place===1).length,top3=tours.filter(r=>r.place>0&&r.place<=3).length;
  const avg=tours.length?tours.reduce((a,r)=>a+r.place,0)/tours.length:null;
  return{tours:tours.length,wins,top3,avg,cash:cash.length,net:cash.reduce((a,r)=>a+r.net,0),hands:list.reduce((a,r)=>a+r.hands,0),won:list.reduce((a,r)=>a+r.won,0),t:list.reduce((a,r)=>a+r.t,0)};
}
let filt='all',showN=25;
$('tabs').innerHTML=[['all','All games'],...ORDER.map(k=>[k,E.V[k].short])].map(([k,n])=>`<button data-f="${k}">${n}</button>`).join('');
function hsFor(f){const ks=f==='all'?ORDER:[f];const o={hands:0,won:0,sd:0,sdWon:0,big:0,best:-1};for(const k of ks){const h=HS[k];if(!h)continue;o.hands+=h.hands;o.won+=h.won;o.sd+=h.sd;o.sdWon+=h.sdWon;o.big=Math.max(o.big,h.big);o.best=Math.max(o.best,h.best)}return o}
function renderStats(){
  if(view!=='stats')return;
  [...$('tabs').children].forEach(b=>b.classList.toggle('on',b.dataset.f===filt));
  const list=sorted(filt),st=calc(list),hs=hsFor(filt);let h='';
  if(!list.length&&!hs.hands){$('statsBody').innerHTML=`<div class="ccard"><p class="emptyc">${filt==='all'?'No games yet.':'No '+E.V[filt].name+' games yet.'} Play a few hands and your results will show up here.</p></div>`;return}
  h+=`<div class="tiles">${tile(st.wins,'Tournaments won','of '+st.tours+' played')}${tile(st.avg==null?'–':st.avg.toFixed(1),'Average finish',st.top3+' top-three')}${tile(`<span class="${st.net>0?'pos':st.net<0?'neg':''}">${signed(st.net)}</span>`,'Cash games',plural(st.cash,'session'))}${tile(num(hs.hands),'Hands played')}${tile(hs.hands?Math.round(hs.won/hs.hands*100)+'%':'–','Hands won',hs.sd?`${Math.round(hs.sdWon/hs.sd*100)}% at showdown`:'')}${tile(hs.big?num(hs.big):'–','Biggest pot won')}</div>`;
  if(hs.best>=0)h+=`<div class="ccard"><h3>Best hand shown</h3><p style="margin:0">${esc(CC.name(hs.best))}</p></div>`;
  if(filt==='all')h+=`<div class="ccard"><h3>By game</h3><table class="btab"><thead><tr><th>Game</th><th>Hands</th><th>Wins</th><th>Cash</th></tr></thead><tbody>`+ORDER.map(k=>{const s=calc(sorted(k)),x=hsFor(k);return`<tr><td>${E.V[k].short}</td><td>${num(x.hands)}</td><td>${s.wins}/${s.tours}</td><td>${signed(s.net)}</td></tr>`}).join('')+`</tbody></table></div>`;
  const rows=list.slice().reverse();
  if(rows.length)h+=`<div class="ccard"><h3>Recent games</h3><ul class="hist">`+rows.slice(0,showN).map(r=>{
    const res=r.fmt==='tour'?(r.place?ordinal(r.place)+' of '+r.of:'Quit'):signed(r.net);
    return`<li class="${r.fmt==='tour'&&r.place!==1&&r.status==='quit'?'q':''}"><div><b>${E.V[r.game].short} ${r.fmt==='tour'?'tournament':'cash game'}${r.fmt==='tour'&&r.place===1?'<span class="tag">Won</span>':''}</b><span>${when(r.at)}${r.v?' · '+esc(r.v):''}</span></div><div class="rt"><b class="${r.fmt==='cash'?(r.net>0?'pos':r.net<0?'neg':''):''}">${res}</b><span>${plural(r.hands,'hand')} · ${fmt(r.t)}</span></div></li>`}).join('')+`</ul>${rows.length>showN?`<button class="more" id="moreBtn">Show more (${rows.length-showN} left)</button>`:''}</div>`;
  $('statsBody').innerHTML=h;
}
$('statsBody').addEventListener('click',e=>{if(e.target.closest('#moreBtn')){showN+=25;renderStats()}});
$('tabs').addEventListener('click',e=>{const b=e.target.closest('button');if(b){filt=b.dataset.f;showN=25;renderStats()}});
function openStats(f){stopTimers();if(T)save();if(f)filt=f;view='stats';['home','game','stats'].forEach(s=>$(s).hidden=s!=='stats');$('stats').scrollTop=0;renderStats()}
$('hStats').addEventListener('click',()=>openStats());
$('closeStats').addEventListener('click',()=>{$('csvBox').innerHTML='';goHome()});
const CSVH='date,game,format,result,place,players,chips,hands,hands won,seconds,time,details';
$('copyBtn').addEventListener('click',()=>{
  const csv=CSVH+'\n'+sorted('all').map(r=>{const d=new Date(r.at),p=x=>String(x).padStart(2,'0');
    const res=r.fmt==='tour'?(r.place===1?'Won':r.status==='quit'?'Quit':'Out'):'Cash out';
    return`${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())},${E.V[r.game].short},${r.fmt==='tour'?'Tournament':'Cash game'},${res},${r.place||''},${r.of},${r.fmt==='cash'?r.net:''},${r.hands},${r.won},${r.t},${fmt(r.t)},${r.v.replace(/,/g,' ')}`}).join('\n');
  const b=$('copyBtn'),fallback=()=>{$('csvBox').innerHTML='<textarea class="csv" readonly></textarea>';const t=$('csvBox').firstChild;t.value=csv;t.focus();t.select();b.textContent='Select all and copy'};
  try{navigator.clipboard.writeText(csv).then(()=>{b.textContent='Copied';setTimeout(()=>b.textContent='Copy CSV',2000)},fallback)}catch(e){fallback()}
});
$('impBtn').addEventListener('click',()=>{
  $('csvBox').innerHTML='<div class="imp"><p>Paste results copied with Copy CSV from another copy of this app. Games already here are skipped.</p><textarea class="csv" id="impTxt" placeholder="'+CSVH+'"></textarea><button class="lnk" id="impGo">Import these results</button><p id="impMsg"></p></div>';
  $('impGo').addEventListener('click',()=>{const n=importCsv($('impTxt').value);$('impMsg').textContent=n?`Imported ${plural(n,'game')}.`:'Nothing new to import. Check that you pasted the copied results.'});
});
function importCsv(txt){
  const key=r=>Math.floor(r.at/60000)+'|'+r.game+'|'+r.fmt+'|'+r.hands,have=new Set([...RES.values()].map(key));let n=0;
  for(const line of String(txt).split(/\r?\n/)){
    const f=line.split(',').map(x=>x.trim());if(f.length<12)continue;
    const m=f[0].match(/^(\d{4})-(\d\d)-(\d\d) (\d\d):(\d\d)$/),g=ORDER.find(k=>E.V[k].short===f[1]),fm={'Tournament':'tour','Cash game':'cash'}[f[2]];
    if(!m||!g||!fm)continue;const at=new Date(+m[1],m[2]-1,+m[3],+m[4],+m[5]).getTime();
    const r=clean({id:'imp-'+at.toString(36)+'-'+g+'-'+nz(f[7]),game:g,fmt:fm,status:{Won:'won',Quit:'quit',Out:'out','Cash out':'left'}[f[3]]||'left',place:f[4],of:f[5],net:f[6],hands:f[7],won:f[8],t:f[9],v:f[11],at});
    if(!r||have.has(key(r))||RES.has(r.id))continue;have.add(key(r));RES.set(r.id,r);queueUp(r);n++;
  }
  saveRes();renderStats();return n;
}
let resetArm=null;
$('resetBtn').addEventListener('click',async()=>{
  const b=$('resetBtn');if(!RES.size&&!Object.keys(HS).length)return;
  if(!resetArm){b.textContent='Clear all?';resetArm=setTimeout(()=>{resetArm=null;b.textContent='Clear'},4000);return}
  clearTimeout(resetArm);resetArm=null;b.textContent='Clear';
  const ids=[...RES.keys()];ids.forEach(id=>deleting.add(id));RES.clear();up.length=0;saveRes();HS={};store.set(HKEY,HS);renderStats();
  if(col)for(const id of ids){try{await col.doc(id).delete()}catch(e){}}
});
/* sync to the Claude account when this runs as a Claude artifact */
let col=null,upBusy=false;const up=[];
const SYNC={local:'Results are saved on this device.',loading:'Loading your saved results…',slow:"Can't reach your saved results yet. Showing this device's copy.",synced:'Results sync to your Claude account, so they follow you across devices.',error:'Syncing stopped. Results are still saved on this device.',full:'Your results storage is full. New results are saved on this device only.'};
const setSync=k=>{$('sync').textContent=SYNC[k]};
function queueUp(r){if(col&&!up.includes(r)){up.push(r);pump()}}
async function pump(){if(upBusy)return;upBusy=true;while(up.length){const r=up.shift();if(!RES.has(r.id))continue;const{synced,...body}=r;for(let k=0;k<2;k++){try{await col.doc(r.id).set(body);const c=RES.get(r.id);if(c){c.synced=true;saveRes()}break}catch(e){if(e&&e.code==='unavailable'&&!k){await new Promise(z=>setTimeout(z,800+Math.random()*1200));continue}setSync(e&&e.code==='quota_exceeded'?'full':'error');up.length=0;break}}}upBusy=false}
(async()=>{try{
  if(!window.claude||!window.claude.use)return;
  const db=await window.claude.use('db'),user=await window.claude.use('user');if(!db||!user)return;
  const uid=await user.id();if(!uid)return;col=db.collection('data/users/'+uid);/* private to each player */setSync('loading');
  const tm2=setTimeout(()=>setSync('slow'),10000);
  col.onSnapshot(snap=>{const ids=new Set();for(const d of snap.docs){if(deleting.has(d.id))continue;const c=clean({...d.data(),id:d.id});if(!c)continue;c.synced=true;ids.add(c.id);RES.set(c.id,c)}
    if(!snap.metadata.fromCache){clearTimeout(tm2);setSync('synced');for(const r of [...RES.values()]){if(ids.has(r.id))continue;if(r.synced&&!snap.metadata.hasPendingWrites)RES.delete(r.id);else if(!r.synced)queueUp(r)}}
    saveRes();renderStats()},()=>{clearTimeout(tm2);setSync('error')});
}catch(e){setSync('local')}})();

/* ---------- start ---------- */
applyStyle();setSnd();drawHome();
/* open a game straight from a link such as index.html#omaha (the Android app's shortcuts use this) */
{const dl=location.hash.slice(1);if(ORDER.includes(dl))openSetup(dl)}
addEventListener('hashchange',()=>{const dl=location.hash.slice(1);if(ORDER.includes(dl)){if(view==='game')goHome();openSetup(dl)}});
/* Android back button: close whatever is open, then step back towards the home screen. Returns false at home. */
window.__back=()=>{
  const open=[...document.querySelectorAll('.modal')].filter(m=>!m.hidden);
  if(open.length){open[open.length-1].hidden=true;return true}
  if(!$('rz').hidden){closeRaise();return true}
  if(view!=='home'){goHome();return true}
  return false;
};
window.__pk={get T(){return T},get M(){return M},step:()=>step()};
