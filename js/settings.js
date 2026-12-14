/* Small helpers and saved settings shared by every screen. */
const $=id=>document.getElementById(id);
const fmt=t=>{const h=(t/3600)|0,m=((t%3600)/60)|0,s=t%60;return(h?h+':'+String(m).padStart(2,'0'):m)+':'+String(s).padStart(2,'0')};
const gid=()=>Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8);
const plural=(n,w)=>n+' '+w+(n===1?'':'s');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=x=>Number(x).toLocaleString('en-US');
const signed=x=>(x>0?'+':x<0?'−':'')+num(Math.abs(x));
const store={get(k,d){try{const v=JSON.parse(localStorage.getItem(k));return v==null?d:v}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}},del(k){try{localStorage.removeItem(k)}catch(e){}}};

/* ---------- options ---------- */
let OPT=Object.assign({face:'big',suits:2,back:'red',table:'jade',flow:true},store.get('pk-style-v1',{}));
let SO=Object.assign({sfx:true,music:true,vol:.5,mute:false},store.get('pk-sound-v1',{}));
let PLAY=Object.assign({coach:true,speed:'normal'},store.get('pk-play-v1',{}));
const saveOPT=()=>store.set('pk-style-v1',OPT),saveSO=()=>store.set('pk-sound-v1',SO),savePLAY=()=>store.set('pk-play-v1',PLAY);
const SND_STYLE='cafe';
