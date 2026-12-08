/* Cards, deck, hand ranking and win chances.
   A card is a number 0-51: rank = (c>>2)+2 (2..14, ace high), suit = c&3 (0 spades, 1 hearts, 2 diamonds, 3 clubs). */
var Cards=(()=>{
  const rank=c=>(c>>2)+2, suit=c=>c&3;
  const RCH={2:'2',3:'3',4:'4',5:'5',6:'6',7:'7',8:'8',9:'9',10:'10',11:'J',12:'Q',13:'K',14:'A'};
  const RNAME={2:'Two',3:'Three',4:'Four',5:'Five',6:'Six',7:'Seven',8:'Eight',9:'Nine',10:'Ten',11:'Jack',12:'Queen',13:'King',14:'Ace'};
  const RPL={2:'Twos',3:'Threes',4:'Fours',5:'Fives',6:'Sixes',7:'Sevens',8:'Eights',9:'Nines',10:'Tens',11:'Jacks',12:'Queens',13:'Kings',14:'Aces'};
  const SNAME=['Spades','Hearts','Diamonds','Clubs'],SCH=['♠','♥','♦','♣'];
  const short=c=>RCH[rank(c)]+SCH[suit(c)];
  const long=c=>RNAME[rank(c)]+' of '+SNAME[suit(c)];
  const make=(r,s)=>((r-2)<<2)|s;
  /* parse "Ah Kd 10c" style text, used by tests and the practice hand */
  const parse=t=>t.trim().split(/\s+/).map(x=>{const m=x.match(/^(10|[2-9TJQKA])([shdc])$/i);if(!m)throw Error('bad card '+x);const r={T:10,J:11,Q:12,K:13,A:14}[m[1].toUpperCase()]||+m[1];return make(r,'shdc'.indexOf(m[2].toLowerCase()))});

  /* random numbers: Math.random by default, or a seeded generator for repeatable deals */
  function rng(seed){let a=seed>>>0||1;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
  function deck(rand=Math.random){const d=[];for(let i=0;i<52;i++)d.push(i);for(let i=51;i>0;i--){const j=(rand()*(i+1))|0;[d[i],d[j]]=[d[j],d[i]]}return d}

  /* ---------- hand ranking ----------
     score = category<<20 | five 4-bit tie-breakers, so a bigger score is always the better hand.
     Categories: 0 high card, 1 pair, 2 two pair, 3 three of a kind, 4 straight, 5 flush, 6 full house, 7 four of a kind, 8 straight flush */
  const CAT=['High card','Pair','Two pair','Three of a kind','Straight','Flush','Full house','Four of a kind','Straight flush'];
  const cnt=new Int8Array(15),sc=new Int8Array(4),sm=new Int32Array(4);
  function straightTop(mask){ // mask has bit r set for each rank r present (bit 1 also set for an ace)
    for(let r=14;r>=5;r--){const need=0x1F<<(r-4);if((mask&need)===need)return r}
    return 0;
  }
  function score(cards,n=cards.length){
    cnt.fill(0);sc.fill(0);sm.fill(0);let all=0;
    for(let i=0;i<n;i++){const c=cards[i],r=(c>>2)+2,s=c&3;cnt[r]++;sc[s]++;sm[s]|=1<<r;all|=1<<r}
    if(all&(1<<14))all|=2;
    let fs=-1;for(let s=0;s<4;s++)if(sc[s]>=5)fs=s;
    if(fs>=0){
      let m=sm[fs];if(m&(1<<14))m|=2;
      const st=straightTop(m);if(st)return 8<<20|st<<16;
    }
    let q=0,t1=0,t2=0,p1=0,p2=0;
    for(let r=14;r>=2;r--){const k=cnt[r];if(k===4)q=r;else if(k===3){if(!t1)t1=r;else if(!t2)t2=r}else if(k===2){if(!p1)p1=r;else if(!p2)p2=r}}
    const kick=(ex,k)=>{let v=0,got=0;for(let r=14;r>=2&&got<k;r--){if(cnt[r]&&!ex.includes(r)){v=v<<4|r;got++}}return v<<(4*(k-got))};
    if(q)return 7<<20|q<<16|kick([q],1)<<12;
    if(t1&&(t2||p1)){const pr=Math.max(t2,p1);return 6<<20|t1<<16|pr<<12}
    if(fs>=0){let v=0,got=0;for(let r=14;r>=2&&got<5;r--)if(sm[fs]&(1<<r)){v=v<<4|r;got++}return 5<<20|v}
    const st=straightTop(all);if(st)return 4<<20|st<<16;
    if(t1)return 3<<20|t1<<16|kick([t1],2)<<8;
    if(p1&&p2)return 2<<20|p1<<16|p2<<12|kick([p1,p2],1)<<8;
    if(p1)return 1<<20|p1<<16|kick([p1],3)<<4;
    return kick([],5);
  }
  const cat=s=>s>>20;
  const nib=(s,i)=>(s>>(16-4*i))&15;
  function name(s){ // "Full house, Kings full of Sevens"
    const c=cat(s),a=nib(s,0),b=nib(s,1);
    switch(c){
      case 8:return a===14?'Royal flush':'Straight flush, '+RNAME[a]+' high';
      case 7:return'Four '+RPL[a];
      case 6:return'Full house, '+RPL[a]+' full of '+RPL[b];
      case 5:return'Flush, '+RNAME[a]+' high';
      case 4:return'Straight, '+RNAME[a]+' high';
      case 3:return'Three '+RPL[a];
      case 2:return'Two pair, '+RPL[a]+' and '+RPL[b];
      case 1:return'Pair of '+RPL[a];
      default:return RNAME[a]+' high';
    }
  }
  /* the five cards that make the hand, for highlighting */
  function best5(cards){
    const n=cards.length;if(n<=5)return cards.slice();
    const target=score(cards);let best=null;
    const pick=[];
    (function rec(start){
      if(best)return;
      if(pick.length===5){if(score(pick)===target)best=pick.slice();return}
      for(let i=start;i<n;i++){pick.push(cards[i]);rec(i+1);pick.pop()}
    })(0);
    return best;
  }

  /* ---------- win chances ----------
     Deals the unknown cards many times at random and counts how often the hand wins (ties count as a share). */
  function equity(hole,board,opp,iters=1000,rand=Math.random,known=[]){
    if(opp<1)return 1;
    const used=new Uint8Array(52);for(const c of hole)used[c]=1;for(const c of board)used[c]=1;for(const c of known)used[c]=1;
    const rest=[];for(let i=0;i<52;i++)if(!used[i])rest.push(i);
    const need=5-board.length,take=need+opp*2,me=new Array(7),them=new Array(7),R=rest.length;
    for(let i=0;i<board.length;i++){me[2+i]=board[i];them[2+i]=board[i]}
    me[0]=hole[0];me[1]=hole[1];
    let tot=0;
    for(let it=0;it<iters;it++){
      for(let i=0;i<take;i++){const j=i+((rand()*(R-i))|0);const t=rest[i];rest[i]=rest[j];rest[j]=t}
      for(let i=0;i<need;i++){me[2+board.length+i]=rest[i];them[2+board.length+i]=rest[i]}
      const mine=score(me,7);let best=0,ties=0,lost=false;
      for(let o=0;o<opp;o++){them[0]=rest[need+o*2];them[1]=rest[need+o*2+1];const s=score(them,7);if(s>mine){lost=true;break}if(s===mine)ties++}
      if(!lost)tot+=1/(ties+1);
    }
    return tot/iters;
  }
  /* preflop: the same for every hand of a kind (e.g. "AKs"), so results are kept */
  const PRE={};
  function handKey(h){const a=rank(h[0]),b=rank(h[1]),hi=Math.max(a,b),lo=Math.min(a,b);return RCH[hi].replace('10','T')+RCH[lo].replace('10','T')+(hi===lo?'':suit(h[0])===suit(h[1])?'s':'o')}
  function preEquity(h,opp){const k=handKey(h)+opp;if(PRE[k]==null)PRE[k]=equity(h,[],opp,opp>3?1400:1800);return PRE[k]}

  /* heads-up win chance of every starting hand against one random hand (30,000 deals each), as thousandths.
     13x13 grid: row/column 0 = Ace ... 12 = Two; above the diagonal suited, below offsuit. */
  const PRE1='nriki9i8i1hhh8gugqglgeg3g2i3myhlhhh1gmgcfzfrflf5ezeri1h5m6gqgjg5fmf1evepece6dwhpgxg3ljg1fjeyeme5dtdsdhd2hegog0fbkqf4eje0dpd4ctcscggxg1fleqedk0e4dkd6cnc4c0bogpflese9dwdcjadecwcabubdb8gcfceedtdccuclifcnc4bmb5amg3f0e9dbctcabzbqhnc5bdb0aeg1epe2d1c8bvbjbab3gwbjb0alftendrcsc2bbazapanahfvawaafiebdhcjbsb6afa6a2a59reua0f7e0d7cdbmaya79o9e9j998we0';
  function pre1(h){const a=rank(h[0]),b=rank(h[1]),hi=Math.max(a,b),lo=Math.min(a,b),su=suit(h[0])===suit(h[1]);
    const i=hi===lo?14-hi:su?14-hi:14-lo,j=hi===lo?14-hi:su?14-lo:14-hi,k=(i*13+j)*2;return parseInt(PRE1.slice(k,k+2),36)/1000}

  /* outs: unseen cards that would improve the hand to a better category on the next card */
  function outs(hole,board){
    if(board.length<3||board.length>4)return null;
    const cur=cat(score(hole.concat(board))),used=new Set(hole.concat(board)),list=[];
    const boardCat=cat(score(board.length>=5?board:board));
    for(let c=0;c<52;c++){if(used.has(c))continue;const s=score(hole.concat(board,[c]));
      if(cat(s)>cur&&cat(s)>=2){ // ignore improvements that only come from the shared cards
        const bs=score(board.concat([c]));if(cat(bs)>=cat(s))continue;list.push({c,cat:cat(s)})}}
    void boardCat;return list;
  }

  return{pre1,rank,suit,short,long,make,parse,rng,deck,score,cat,name,best5,equity,preEquity,handKey,outs,CAT,RNAME,RPL,RCH};
})();
if(typeof module==='object')module.exports=Cards;
