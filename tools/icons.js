/* Draws the app icons (web app, Android launcher, game shortcuts) with a headless browser.
   Run: node tools/icons.js   (needs Playwright) */
const {chromium}=require(process.env.PW||'playwright');
const path=require('path'),fs=require('fs');
const root=path.join(__dirname,'..'),res=path.join(root,'android/app/src/main/res');
const SUIT={s:'M50 4C38 22 8 38 8 60c0 15 12 24 25 24 7 0 12-3 15-7-1 9-5 15-12 19h28c-7-4-11-10-12-19 3 4 8 7 15 7 13 0 25-9 25-24C92 38 62 22 50 4z',h:'M50 92C22 70 6 54 6 33 6 18 18 8 31 8c9 0 16 5 19 12 3-7 10-12 19-12 13 0 25 10 25 25 0 21-16 37-44 59z',d:'M50 4 88 50 50 96 12 50z',c:'M50 9a19 19 0 1 1-.1 0zM27 39a19 19 0 1 1-.1 0zM73 39a19 19 0 1 1-.1 0zM44 58c0 18-5 28-12 36h36c-7-8-12-18-12-36z'};
function card(x,y,w,rot,r,s,back){
  const h=w*1.4,red=s==='h'||s==='d',col=red?'#c62828':'#1b1b1b';
  const inner=back?`<rect x="${w*.08}" y="${w*.08}" width="${w*.84}" height="${h-w*.16}" rx="${w*.06}" fill="url(#bk)"/>`:
  `<text x="${w*.1}" y="${w*.42}" font-family="Arial,Helvetica,sans-serif" font-weight="700" font-size="${w*.38}" fill="${col}">${r}</text>
   <g transform="translate(${w*.42},${h*.5}) scale(${w*.5/100})"><path d="${SUIT[s]}" fill="${col}"/></g>`;
  return`<g transform="translate(${x},${y}) rotate(${rot},${w/2},${h/2})"><rect width="${w}" height="${h}" rx="${w*.09}" fill="${back?'#8c1c16':'#fffdf8'}" stroke="#d9d2c0" stroke-width="${w*.015}"/>${inner}</g>`;
}
function chip(cx,cy,R){
  let spots='';for(let i=0;i<8;i++){const a=i*Math.PI/4;spots+=`<rect x="${-R*.11}" y="${-R*.98}" width="${R*.22}" height="${R*.24}" rx="${R*.03}" fill="#fffdf8" transform="rotate(${i*45})"/>`}
  return`<g transform="translate(${cx},${cy})"><circle r="${R}" fill="#c0392b"/>${spots}<circle r="${R*.66}" fill="none" stroke="#fffdf8" stroke-width="${R*.05}" stroke-dasharray="${R*.16} ${R*.12}"/><circle r="${R*.56}" fill="#a93226"/><circle r="${R*.56}" fill="none" stroke="rgba(0,0,0,.18)" stroke-width="${R*.04}"/></g>`;
}
function app(size,{bg=true,pad=0}={}){
  const s=100*(1-2*pad),o=100*pad;
  return`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100"><defs><pattern id="bk" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="3" height="6" fill="#b3261e"/></pattern></defs>
  ${bg?'<rect width="100" height="100" fill="#1d6a4b"/>':''}
  <g transform="translate(${o},${o}) scale(${s/100})">${card(18,14,36,-12,'A','s')}${card(40,12,36,9,'A','h')}${chip(64,70,20)}</g></svg>`;
}
const GAMEART={
  holdem:()=>card(22,22,32,-10,'A','s')+card(44,20,32,8,'K','h'),
  omaha:()=>card(12,26,26,-16,'A','h')+card(28,20,26,-5,'K','h')+card(46,20,26,5,'Q','c')+card(62,26,26,16,'J','d'),
  draw:()=>['10d','10c','10s','4h','4d'].map((c,i)=>card(10+i*14,24+Math.abs(i-2)*3,24,(i-2)*9,c.slice(0,-1),c.slice(-1))).join(''),
  stud:()=>card(16,24,28,-10,'',null,true)+card(36,22,28,0,'',null,true)+card(56,24,28,10,'Q','h')
};
function shortcut(g,size){return`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100"><defs><pattern id="bk" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="3" height="6" fill="#b3261e"/></pattern></defs><circle cx="50" cy="50" r="50" fill="#1d6a4b"/>${GAMEART[g]()}</svg>`}
(async()=>{
  const b=await chromium.launch();const pg=await b.newPage();
  async function shot(svg,size,file,transparent){
    await pg.setViewportSize({width:size,height:size});
    await pg.setContent(`<html><body style="margin:0;background:${transparent?'transparent':'#1d6a4b'}">${svg}</body></html>`);
    fs.mkdirSync(path.dirname(file),{recursive:true});
    await pg.screenshot({path:file,omitBackground:!!transparent,clip:{x:0,y:0,width:size,height:size}});
  }
  await shot(app(512),512,path.join(root,'icon-512.png'));
  await shot(app(192),192,path.join(root,'icon-192.png'));
  await shot(app(180),180,path.join(root,'apple-touch-icon.png'));
  await shot(app(512,{pad:.11}),512,path.join(root,'icon-maskable-512.png'));
  // Android: adaptive icon foreground (art within the middle 66%), plus plain icons for older phones
  await shot(app(432,{bg:false,pad:.19}),432,path.join(res,'drawable-nodpi/ic_fg.png'),true);
  for(const[d,s]of Object.entries({mdpi:48,hdpi:72,xhdpi:96,xxhdpi:144,xxxhdpi:192})){
    await shot(`<div style="width:${s}px;height:${s}px;border-radius:50%;overflow:hidden">${app(s)}</div>`,s,path.join(res,`mipmap-${d}/ic_launcher.png`),true);
  }
  for(const g of Object.keys(GAMEART))await shot(shortcut(g,192),192,path.join(res,`drawable-nodpi/sc_${g}.png`),true);
  await b.close();console.log('icons done');
})();
