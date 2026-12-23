/* UX / accessibility layer: preferences panel, network status, landmarks, keyboard support */
(function(){
'use strict';
const KEY='tj_ux',D={text:'normal',contrast:'auto',palette:'default'};
const root=document.documentElement;
let P=Object.assign({},D);
try{P=Object.assign(P,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){}
const store=()=>{try{localStorage.setItem(KEY,JSON.stringify(P))}catch(e){}};
function apply(){
 root.dataset.uxText=P.text;root.dataset.uxContrast=P.contrast;root.dataset.uxPalette=P.palette;
}
apply();

function ready(fn){document.readyState==='loading'?document.addEventListener('DOMContentLoaded',fn):fn()}
ready(function(){
 // Landmarks + skip link
 const main=document.querySelector('.main');
 if(main){main.id=main.id||'uxMain';main.setAttribute('role','main');main.tabIndex=-1;
  const a=document.createElement('a');a.className='ux-skip';a.href='#'+main.id;a.textContent='Skip to main content';
  a.addEventListener('click',e=>{e.preventDefault();main.focus()});document.body.prepend(a)}
 const side=document.getElementById('sidebar');if(side&&!side.getAttribute('aria-label'))side.setAttribute('aria-label','Primary navigation');
 const toast=document.getElementById('toast');if(toast){toast.setAttribute('role','status');toast.setAttribute('aria-live','polite')}

 // Name icon-only buttons from their title so screen readers announce them
 const label=()=>document.querySelectorAll('button:not([aria-label])').forEach(b=>{
  if(!b.textContent.trim()&&b.title)b.setAttribute('aria-label',b.title)});
 const ids={btnSide:'Toggle sidebar',pBell:'Notifications',pTheme:'Switch light or dark theme',pFire:'Win streak'};
 Object.keys(ids).forEach(i=>{const e=document.getElementById(i);if(e&&!e.getAttribute('aria-label'))e.setAttribute('aria-label',ids[i])});
 label();new MutationObserver(label).observe(document.body,{childList:true,subtree:true});

 // role="button" elements must work with Enter / Space
 document.addEventListener('keydown',e=>{
  const t=e.target;if(t&&t.getAttribute&&t.getAttribute('role')==='button'&&(e.key==='Enter'||e.key===' ')){e.preventDefault();t.click()}});
 document.querySelectorAll('[role="button"]:not([tabindex])').forEach(e=>e.tabIndex=0);

 // Online / offline status
 const net=document.createElement('div');net.id='uxNet';net.setAttribute('role','status');net.setAttribute('aria-live','polite');document.body.appendChild(net);
 let hide;
 function showNet(on){
  clearTimeout(hide);net.classList.toggle('back',on);
  net.innerHTML='<i></i><span>'+(on?'Back online. Weather and calendar can update again.':'You are offline. Your journal still works and is saved on this PC; weather and Google Calendar need the internet.')+'</span>';
  net.classList.add('show');if(on)hide=setTimeout(()=>net.classList.remove('show'),3500)}
 addEventListener('offline',()=>showNet(false));addEventListener('online',()=>showNet(true));
 if(!navigator.onLine)showNet(false);

 // Display & accessibility panel
 const bar=document.querySelector('.top-right');
 if(bar){
  const btn=document.createElement('button');btn.className='icon-btn';btn.id='uxBtn';btn.setAttribute('aria-label','Display and accessibility options');btn.setAttribute('aria-haspopup','dialog');btn.setAttribute('aria-expanded','false');btn.title='Display & accessibility';
  btn.innerHTML='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="5" r="2"/><path d="M5 8l7 2 7-2M12 10v5M9 21l3-6 3 6"/></svg>';
  const theme=document.getElementById('pTheme');bar.insertBefore(btn,theme||null);
  const panel=document.createElement('div');panel.id='uxPanel';panel.setAttribute('role','dialog');panel.setAttribute('aria-label','Display and accessibility');
  const seg=(k,opts)=>'<div class="ux-seg" data-k="'+k+'">'+opts.map(o=>'<button type="button" data-v="'+o[0]+'" aria-pressed="false">'+o[1]+'</button>').join('')+'</div>';
  panel.innerHTML='<h3>Display &amp; accessibility</h3><p class="sub">Saved on this device.</p>'
   +'<fieldset><legend>Text size</legend>'+seg('text',[['normal','Normal'],['large','Large'],['xlarge','Extra large']])+'</fieldset>'
   +'<fieldset><legend>Contrast</legend>'+seg('contrast',[['auto','Auto'],['high','High contrast']])+'</fieldset>'
   +'<fieldset><legend>Profit / loss colours</legend>'+seg('palette',[['default','Green / red'],['cb','Colour-blind safe']])+'</fieldset>'
   +'<div class="ux-row"><span>Auto-sync MetaTrader 5 every 90 s</span><button type="button" class="ux-reset" id="uxAuto" aria-pressed="true"></button></div>'
   +'<div class="ux-row"><span>Light / dark theme</span><button type="button" class="ux-reset" id="uxTheme">Switch</button></div>'
   +'<button type="button" class="ux-reset" id="uxReset">Reset to defaults</button>';
  document.body.appendChild(panel);
  const autoBtn=()=>{const b=panel.querySelector('#uxAuto');if(b&&window.uxAutoSync){const on=window.uxAutoSync.enabled();b.textContent=on?'On':'Off';b.setAttribute('aria-pressed',String(on))}};
  const sync=()=>{autoBtn();panel.querySelectorAll('.ux-seg').forEach(g=>g.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(P[g.dataset.k]===b.dataset.v))))};
  const open=v=>{panel.classList.toggle('open',v);btn.setAttribute('aria-expanded',String(v));if(v){sync();(panel.querySelector('button[aria-pressed="true"]')||panel.querySelector('button')).focus()}else btn.focus()};
  btn.addEventListener('click',()=>open(!panel.classList.contains('open')));
  panel.addEventListener('click',e=>{
   const b=e.target.closest('.ux-seg button');
   if(b){P[b.parentNode.dataset.k]=b.dataset.v;store();apply();sync()}
   if(e.target.id==='uxReset'){P=Object.assign({},D);store();apply();sync()}
   if(e.target.id==='uxAuto'&&window.uxAutoSync){window.uxAutoSync.set(!window.uxAutoSync.enabled());autoBtn()}
   if(e.target.id==='uxTheme'&&theme)theme.click()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&panel.classList.contains('open'))open(false)});
  document.addEventListener('click',e=>{if(panel.classList.contains('open')&&!panel.contains(e.target)&&!btn.contains(e.target))panel.classList.remove('open'),btn.setAttribute('aria-expanded','false')});
 }
});
})();

/* ---- Heatmap: square boxes that fill the card width exactly ---- */
(function(){
'use strict';
const GAP=3;
function fit(){
 const w=document.querySelector('.hm-wrap');if(!w)return;
 // give every month block a basis that cancels its inner gaps, so all cells get the same width
 w.querySelectorAll('.hm-blk').forEach(b=>{
  const bc=b.querySelector('.hm-bcols'),n=bc?bc.children.length:0;if(!n)return;
  const f=n+' 1 '+((n-1)*GAP)+'px';
  if(b.dataset.uxf!==f){b.dataset.uxf=f;b.style.setProperty('flex',f,'important')}});
 // align each month name with the first column that is mostly filled (not the partial lead-in column)
 w.querySelectorAll('.hm-blk').forEach(b=>{
  const m=b.querySelector('.hm-m'),bc=b.querySelector('.hm-bcols');if(!m||!bc)return;
  const cols=[...bc.children],i=cols.findIndex(k=>k.querySelectorAll('.hm-c:not(.nofill)').length>=3);
  const off=i>0?cols[i].getBoundingClientRect().left-bc.getBoundingClientRect().left:0;
  m.style.marginLeft=off.toFixed(1)+'px';m.style.overflow='visible'});
 const c=w.querySelector('.hm-c');if(!c)return;
 const px=c.getBoundingClientRect().width;
 if(px>2&&Math.abs(px-(parseFloat(w.style.getPropertyValue('--hmh'))||0))>.3)w.style.setProperty('--hmh',px.toFixed(2)+'px');
}
function start(){
 const w=document.querySelector('.hm-wrap');if(!w){setTimeout(start,500);return}
 fit();
 if(window.ResizeObserver)new ResizeObserver(fit).observe(w);else addEventListener('resize',fit);
 const hm=document.getElementById('hm');if(hm)new MutationObserver(fit).observe(hm,{childList:true});
 setInterval(fit,1200);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();

/* ---- MT5 auto-sync: refresh the terminal link in the background so the status never goes "Offline" ---- */
(function(){
'use strict';
const EVERY=90*1000,KEY='tj_autosync';   // status turns Offline after 150 s without a sync, so refresh well before that
let busy=false,timer=null;
const enabled=()=>{try{return localStorage.getItem(KEY)!=='off'}catch(e){return true}};
async function run(){
 if(busy||!enabled()||document.hidden)return;
 if(typeof SRV==='undefined'||!SRV.connections||!SRV.connections.some(c=>c.id&&String(c.id).indexOf('mt5-')===0))return;   // nothing paired yet
 busy=true;
 try{
  await fetch('/api/local-mt5/sync',{method:'POST'});
  if(typeof poll==='function')await poll();
  if(typeof renderConn==='function'&&document.getElementById('page-connections')&&document.getElementById('page-connections').classList.contains('active'))renderConn();
 }catch(e){}finally{busy=false}
}
function arm(){clearInterval(timer);if(enabled())timer=setInterval(run,EVERY)}
window.uxAutoSync={enabled,set(on){try{localStorage.setItem(KEY,on?'on':'off')}catch(e){}arm();if(on)run()}};
document.addEventListener('visibilitychange',()=>{if(!document.hidden)run()});
addEventListener('online',run);
arm();setTimeout(run,6000);   // first sync shortly after the app opens
})();

/* ---- Hero: sky colours for dawn / day / dusk / night, live weather and a sun tracker ---- */
(function(){
'use strict';
const KEY='tj_wx',CKEY='tj_wx_cache';
const jget=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}};
const jset=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const WX={0:['Clear sky','☀️','🌙'],1:['Mostly clear','🌤️','🌙'],2:['Partly cloudy','⛅','☁️'],3:['Overcast','☁️','☁️'],45:['Fog','🌫️','🌫️'],48:['Rime fog','🌫️','🌫️'],51:['Light drizzle','🌦️','🌧️'],53:['Drizzle','🌦️','🌧️'],55:['Heavy drizzle','🌧️','🌧️'],61:['Light rain','🌦️','🌧️'],63:['Rain','🌧️','🌧️'],65:['Heavy rain','🌧️','🌧️'],71:['Light snow','🌨️','🌨️'],73:['Snow','❄️','❄️'],75:['Heavy snow','❄️','❄️'],80:['Rain showers','🌦️','🌧️'],81:['Rain showers','🌧️','🌧️'],82:['Violent showers','⛈️','⛈️'],95:['Thunderstorm','⛈️','⛈️'],96:['Thunderstorm, hail','⛈️','⛈️'],99:['Thunderstorm, hail','⛈️','⛈️']};
const wxInfo=(c,day)=>{const r=WX[c]||WX[Object.keys(WX).filter(k=>+k<=c).pop()]||WX[0];return {t:r[0],i:day?r[1]:r[2]}};
const pad=n=>String(n).padStart(2,'0');
const hm=d=>pad(d.getHours())+':'+pad(d.getMinutes());
const esc2=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let data=jget(CKEY),loc=jget(KEY),busy=false;
// the API returns sunrise/sunset as clock time at the chosen city, so convert with its UTC offset
const off=()=>((data&&data.utc_offset_seconds)||0)*1000;
const ep=iso=>Date.parse(iso+(iso.length===16?':00':'')+'Z')-off();
const hmAt=t=>{const d=new Date(t+off());return pad(d.getUTCHours())+':'+pad(d.getUTCMinutes())};

function sky(nowMs){const now=nowMs;
 const d=data&&data.daily;
 if(d&&d.sunrise&&d.sunset){
  const sr=ep(d.sunrise[0]),ss=ep(d.sunset[0]),m=60000;
  if(now<sr-30*m||now>ss+45*m)return 'night';
  if(now<sr+60*m)return 'dawn';
  if(now>ss-60*m)return 'dusk';
  return 'day';
 }
 const h=new Date(now).getHours();return h>=5&&h<7?'dawn':h>=7&&h<17?'day':h>=17&&h<19?'dusk':'night';
}
function paint(){
 const hero=document.getElementById('hero');if(!hero)return;
 const s=sky(Date.now());if(hero.dataset.sky!==s)hero.dataset.sky=s;
}
function card(){
 let box=document.getElementById('uxWx');
 if(!box){
  const left=document.querySelector('#hero .hero-left'),greet=left&&left.querySelector('.hero-greet');
  if(!left||!greet)return null;
  box=document.createElement('div');box.id='uxWx';greet.insertAdjacentElement('afterend',box);
  box.addEventListener('click',onClick);box.addEventListener('submit',onSubmit);
 }
 return box;
}
function render(){
 paint();const box=card();if(!box)return;
 if(!loc){
  box.innerHTML='<div class="wx-empty"><b>Weather &amp; daylight</b><span>Add your city to see live weather and sunrise/sunset. Only the city name you type is sent to open-meteo.com.</span>'
   +'<form class="wx-form"><input id="wxCity" placeholder="City, e.g. Colombo" aria-label="City for weather" autocomplete="off"><button type="submit">Set city</button></form><span class="wx-err" id="wxErr"></span></div>';
  return;
 }
 if(!data||!data.current){box.innerHTML='<div class="wx-empty"><b>'+esc2(loc.name)+'</b><span>Loading weather…</span></div>';return}
 const c=data.current,d=data.daily,now=Date.now(),sr=ep(d.sunrise[0]),ss=ep(d.sunset[0]);
 const w=wxInfo(c.weather_code,c.is_day);
 const span=ss-sr,pct=Math.max(0,Math.min(100,(now-sr)/span*100));
 const up=now<sr?'Sunrise in '+dur(sr-now):now<ss?'Sunset in '+dur(ss-now):'Sun is down · sunrise tomorrow';
 box.innerHTML=
  '<div class="wx-main"><span class="wx-ic" aria-hidden="true">'+w.i+'</span><div><div class="wx-temp">'+Math.round(c.temperature_2m)+'°<small>C</small></div><div class="wx-desc">'+esc2(w.t)+' · '+esc2(loc.name)+'</div></div>'
  +'<button type="button" class="wx-change" data-wx="change" title="Change city" aria-label="Change city">✎</button></div>'
  +'<ul class="wx-facts"><li><small>Feels like</small><b>'+Math.round(c.apparent_temperature)+'°</b></li><li><small>High / Low</small><b>'+Math.round(d.temperature_2m_max[0])+'° / '+Math.round(d.temperature_2m_min[0])+'°</b></li>'
  +'<li><small>Humidity</small><b>'+Math.round(c.relative_humidity_2m)+'%</b></li><li><small>Wind</small><b>'+Math.round(c.wind_speed_10m)+' km/h</b></li>'
  +'<li><small>Rain chance</small><b>'+(d.precipitation_probability_max?Math.round(d.precipitation_probability_max[0]):0)+'%</b></li></ul>'
  +'<div class="wx-sun" role="img" aria-label="'+esc2(up)+'"><span>🌅 '+hmAt(sr)+'</span><div class="wx-track"><i style="left:'+pct+'%"></i></div><span>'+hmAt(ss)+' 🌇</span></div>'
  +'<div class="wx-note">'+esc2(up)+(data._at?' · '+(Date.now()-data._at>3*3600000?'<b>weather may be out of date</b> (last update '+hm(new Date(data._at))+')':'updated '+hm(new Date(data._at))):'')+'</div>';
}
function dur(ms){const m=Math.max(0,Math.round(ms/60000));return Math.floor(m/60)+'h '+pad(m%60)+'m'}
async function load(){
 if(!loc||busy||!navigator.onLine)return;busy=true;
 try{
  const u='https://api.open-meteo.com/v1/forecast?latitude='+loc.lat+'&longitude='+loc.lon
   +'&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,is_day'
   +'&daily=sunrise,sunset,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=1';
  const r=await fetch(u);if(!r.ok)throw 0;data=await r.json();data._at=Date.now();jset(CKEY,data);
 }catch(e){}finally{busy=false;render()}
}
async function geocode(q){
 const r=await fetch('https://geocoding-api.open-meteo.com/v1/search?count=1&language=en&format=json&name='+encodeURIComponent(q));
 const j=await r.json();const g=j.results&&j.results[0];if(!g)throw new Error('City not found');
 return {name:g.name+(g.country_code?', '+g.country_code:''),lat:g.latitude,lon:g.longitude};
}
async function onSubmit(e){
 e.preventDefault();const inp=document.getElementById('wxCity'),err=document.getElementById('wxErr');
 const q=inp&&inp.value.trim();if(!q)return;if(err)err.textContent='Searching…';
 try{loc=await geocode(q);jset(KEY,loc);data=null;render();load()}catch(x){if(err)err.textContent=x.message||'Could not look that up. Check your connection.'}
}
function onClick(e){
 if(e.target.closest('[data-wx="change"]')){loc=null;try{localStorage.removeItem(KEY)}catch(x){}render()}
}
function start(){
 if(!document.getElementById('hero')){setTimeout(start,500);return}
 render();load();
 setInterval(render,60000);setInterval(load,15*60000);
 addEventListener('online',load);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();

/* ---- Hero v3: 24-hour market-session timeline (replaces the four session cards) ---- */
(function(){
'use strict';
const SESS=[
 {id:'SYD',city:'Sydney',tz:'Australia/Sydney',o:7,c:16,col:'#f472b6'},
 {id:'TYO',city:'Tokyo',tz:'Asia/Tokyo',o:9,c:18,col:'#fbbf24'},
 {id:'LDN',city:'London',tz:'Europe/London',o:8,c:17,col:'#60a5fa'},
 {id:'NYC',city:'New York',tz:'America/New_York',o:8,c:17,col:'#34d399'}];
const F={};
function isOpen(s,t){
 const f=F[s.tz]||(F[s.tz]=new Intl.DateTimeFormat('en-US',{timeZone:s.tz,hourCycle:'h23',weekday:'short',hour:'numeric',minute:'numeric'}));
 const o={};for(const x of f.formatToParts(new Date(t)))o[x.type]=x.value;
 const wd=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(o.weekday),min=(+o.hour)*60+(+o.minute);
 return wd>=1&&wd<=5&&min>=s.o*60&&min<s.c*60;
}
const STEP=5*60000;
function fmtDur(ms){const m=Math.max(0,Math.round(ms/60000)),h=Math.floor(m/60);return h?h+'h '+String(m%60).padStart(2,'0')+'m':m+'m'}
function build(){
 const left=document.querySelector('#hero .hero-left');if(!left)return;
 let tl=document.getElementById('uxTl');
 if(!tl){tl=document.createElement('div');tl.id='uxTl';const ov=left.querySelector('.hero-sessions');(ov||left).insertAdjacentElement('beforebegin',tl)}
 const now=Date.now(),d0=new Date();d0.setHours(0,0,0,0);const start=d0.getTime();
 let axis='';for(let h=0;h<=24;h+=3)axis+='<span style="left:'+(h/24*100)+'%">'+String(h%24).padStart(2,'0')+'</span>';
 const p=(now-start)/86400000*100;
 const lanes=SESS.map(s=>{
  // find open stretches today in 5-minute steps
  const segs=[];let from=null;
  for(let t=start;t<=start+86400000;t+=STEP){const o=t<start+86400000&&isOpen(s,t);if(o&&from===null)from=t;if(!o&&from!==null){segs.push([from,t]);from=null}}
  const bars=segs.map(g=>'<i style="left:'+((g[0]-start)/864000)+'%;width:'+((g[1]-g[0])/864000)+'%;background:'+s.col+'"></i>').join('');
  const open=isOpen(s,now);let t=now;
  for(let i=0;i<24*14;i++){t+=STEP;if(isOpen(s,t)!==open)break}
  const txt=open?'Open · closes in '+fmtDur(t-now):'Closed · opens in '+fmtDur(t-now);
  return '<div class="tl-lane'+(open?' on':'')+'"><span class="tl-id" style="--c:'+s.col+'"><b>'+s.id+'</b><small>'+s.city+'</small></span>'
   +'<div class="tl-track">'+bars+'<u style="left:'+p+'%"></u></div><span class="tl-st">'+txt+'</span></div>';
 }).join('');
 const hh=new Date(now);
 tl.innerHTML='<header><b>Market sessions</b><span>Your local time · now '+String(hh.getHours()).padStart(2,'0')+':'+String(hh.getMinutes()).padStart(2,'0')+'</span></header>'
  +'<div class="tl-axis"><span></span><div>'+axis+'</div><span></span></div>'+lanes;
}
function start(){if(!document.getElementById('hero')){setTimeout(start,500);return}build();setInterval(build,30000)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
