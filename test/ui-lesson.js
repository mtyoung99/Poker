/* Walks through every practice hand by pressing what the coach asks, then checks save and resume. */
const {chromium}=require(process.env.PW||'playwright');
const W=+(process.argv[2]||360),H=+(process.argv[3]||740),OUT=process.env.OUT||'/tmp/lesson';
require('fs').mkdirSync(OUT,{recursive:true});
(async()=>{
  const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:W,height:H},deviceScaleFactor:2});
  const pg=await ctx.newPage();const errs=[];
  pg.on('pageerror',e=>errs.push('pageerror: '+e.message));pg.on('console',m=>{if(m.type()==='error')errs.push('console: '+m.text())});
  await pg.goto('http://localhost:8765/index.html');await pg.waitForTimeout(400);
  for(const v of ['holdem','omaha','draw','stud']){
    await pg.click(`.gcard[data-v=${v}]`);await pg.waitForTimeout(200);await pg.click('#suTut');
    let n=0,ended=false;
    for(let k=0;k<120&&!ended;k++){
      await pg.waitForTimeout(350);
      const st=await pg.evaluate(()=>{const T=__pk.T;const s=Coach.LESSONS[T.lesson].steps[T.step];return{step:T.step,s,toAct:T.toAct,phase:T.phase}});
      if(!st.s){break}
      if(st.s.end){await pg.waitForSelector('#tPlay');await pg.screenshot({path:`${OUT}/${v}-end.png`});ended=true;break}
      if(st.s.say&&!st.s.you){const nx=await pg.$('#tNext');if(nx){if(n<2){await pg.screenshot({path:`${OUT}/${v}-say${st.step}.png`});n++}await nx.click()}continue}
      if(st.s.you&&st.toAct===0){
        await pg.waitForTimeout(200);
        if(n<4){await pg.screenshot({path:`${OUT}/${v}-you${st.step}.png`});n++}
        const y=st.s.you;
        if(y.draw){for(const k2 of y.draw)await pg.click(`#mine .card[data-k="${k2}"]`);await pg.click('#bDraw')}
        else{const id={fold:'bFold',check:'bCheck',call:'bCall',raise:'bRaise'}[y.t];
          // a wrong button must be disabled
          const dis=await pg.evaluate(id=>[...document.querySelectorAll('#bar button')].filter(b=>b.id!==id).every(b=>b.disabled),id);
          if(!dis)errs.push(`${v} step ${st.step}: other buttons not locked`);
          await pg.click('#'+id)}
      }
    }
    const res=await pg.evaluate(()=>({won:__pk.T.p[0].won,phase:__pk.T.phase}));
    console.log(v,'practice finished:',ended,JSON.stringify(res));
    await pg.click('#tHome');await pg.waitForTimeout(200);
  }
  // save and resume
  await pg.click('.gcard[data-v=holdem]');await pg.click('#suStart');await pg.evaluate(()=>{PLAY.speed='fast'});
  await pg.waitForFunction(()=>__pk.T&&__pk.T.toAct===0&&__pk.T.phase==='bet',null,{timeout:30000});
  const before=await pg.evaluate(()=>JSON.stringify(__pk.T.p.map(p=>p.cards)));
  await pg.reload();await pg.waitForTimeout(400);
  const badge=await pg.$('.gcard[data-v=holdem] .res');
  await pg.click('.gcard[data-v=holdem]');await pg.click('#suResume');await pg.waitForTimeout(800);
  const after=await pg.evaluate(()=>({cards:JSON.stringify(__pk.T.p.map(p=>p.cards)),toAct:__pk.T.toAct,bar:document.querySelector('#bar').innerText}));
  console.log('resume badge shown:',!!badge,'| same cards after reload:',before===after.cards,'| your turn again:',after.toAct===0,'| buttons:',after.bar.replace(/\n/g,' '));
  await pg.screenshot({path:`${OUT}/resume.png`});
  console.log(errs.length?errs.join('\n'):'no page errors');
  await b.close();
})();
