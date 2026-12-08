/* Drives the app in a phone-sized headless browser and takes screenshots. node test/ui.js [width] [height] */
const {chromium}=require(process.env.PW||'playwright');
const W=+(process.argv[2]||360),H=+(process.argv[3]||740),OUT=process.env.OUT||'/tmp/shots';
require('fs').mkdirSync(OUT,{recursive:true});
(async()=>{
  const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:W,height:H},deviceScaleFactor:2,hasTouch:true});
  const pg=await ctx.newPage();const errs=[];
  pg.on('pageerror',e=>errs.push('pageerror: '+e.message));pg.on('console',m=>{if(m.type()==='error')errs.push('console: '+m.text())});
  await pg.goto('http://localhost:8765/index.html');await pg.waitForTimeout(500);
  const shot=async n=>{await pg.screenshot({path:`${OUT}/${W}-${n}.png`})};
  await shot('home');
  const fast=async()=>pg.evaluate(()=>{PLAY.speed='fast'});
  for(const v of (process.env.GAMES||'holdem,omaha,draw,stud').split(',')){
    await pg.click(`.gcard[data-v=${v}]`);await pg.waitForTimeout(300);await shot(v+'-setup');
    await pg.click('#suStart');await fast();
    // play: wait for our turn, screenshot first decision, then follow the coach for a few hands
    let shots=0;
    for(let k=0;k<160;k++){
      await pg.waitForTimeout(250);
      const st=await pg.evaluate(()=>{const T=__pk.T;return T?{phase:T.phase,toAct:T.toAct,hand:T.handNo,street:T.street}:null});
      if(!st)break;
      if(st.phase==='done'){if(shots<6&&st.hand<=2){await pg.waitForTimeout(1200);await shot(`${v}-end${st.hand}`);shots++}
        const nb=await pg.$('#bNext');if(nb)await nb.click();else{const g=await pg.$('#endGo:visible');if(g)await g.click()}
        if(st.hand>=3)break;continue}
      if(st.toAct===0){
        await pg.waitForTimeout(600);
        if(shots<4){await shot(`${v}-h${st.hand}-s${st.street}-${st.phase}`);shots++}
        // act: draw -> pick coach cards; else click suggested button or call/check
        if(st.phase==='draw'){const p=await pg.$('#tPick');if(p)await p.click();await pg.click('#bDraw');continue}
        const sug=await pg.$('.act.sug');
        if(sug){const id=await sug.getAttribute('id');await sug.click();if(id==='bRaise'){await pg.waitForTimeout(200);if(shots<5){await shot(`${v}-raise`);shots++}const go=await pg.$('#rzGo:visible');if(go)await go.click()}}
        else{const c=await pg.$('#bCheck')||await pg.$('#bCall')||await pg.$('#bBring');if(c)await c.click()}
      }
    }
    await pg.click('#gHome');await pg.waitForTimeout(300);
  }
  await shot('home-after');
  // menus
  await pg.click('#hStyle');await pg.waitForTimeout(200);await shot('style');await pg.click('#styDone');
  await pg.click('#hStats');await pg.waitForTimeout(200);await shot('stats');await pg.click('#closeStats');
  console.log(errs.length?errs.join('\n'):'no page errors');
  await b.close();
})();
