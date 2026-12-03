const SB_URL='https://awbtcrcexbeksktrndrx.supabase.co',SB_KEY='sb_publishable_xarEdSvnCeIZHXtQq7V4CA_XwzDL5AM';
const sb=supabase.createClient(SB_URL,SB_KEY);
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const time=ts=>new Date(ts).toLocaleTimeString([],kxOn('clock24')?{hour:'2-digit',minute:'2-digit',hour12:false}:{hour:'numeric',minute:'2-digit'});
const fmt=t=>kxFmt(t);
const STAT={online:['Online','#3ccf7a'],idle:['Away','#f0b132'],dnd:['Do not disturb','#ed4245'],invisible:['Invisible','#8e97c4'],offline:['Offline','#8e97c4']};
const S={me:null,servers:[],chans:{},sel:{s:null,c:null},msgs:[],members:[],unread:{},rt:null};
const P={};
Object.assign(S,{home:false,dms:[],dmSel:null,dmMsgs:[],dmUnread:0,fr:{acc:[],inc:[],out:[]},rendered:new Set(),loading:false,jump:false});
const BUILD=2;
let tmpN=0,PV=null;
try{S.col=JSON.parse(localStorage.getItem("kx_col")||"{}")}catch(e){S.col={}}
const nm=p=>p?(p.display_name||p.username||'Unknown'):'Unknown';
const cssUrl=u=>"url('"+String(u).replace(/['"()\\\s]/g,c=>'%'+c.charCodeAt(0).toString(16).padStart(2,'0'))+"') center/cover no-repeat";
const avBg=p=>p.avatar_url?esc(cssUrl(p.avatar_url)):esc(p.accent_color||'#ff5103');
const av=(p,c='')=>{p=p||{};return `<div class="av ${c} ${p.avatar_shape||''}" style="background:${avBg(p)}" ${p.id?`data-u="${esc(p.id)}"`:''} aria-hidden="true">${p.avatar_url?'':esc(nm(p)[0].toUpperCase())}</div>`};
const curSrv=()=>S.servers.find(s=>s.id===S.sel.s);
const curChan=()=>(S.chans[S.sel.s]||[]).find(c=>c.id===S.sel.c);
const note=t=>{$('typing').textContent=t||''};

/* ---------- device appearance (saved per device) ---------- */
const PK='kx_prefs',DEFP={theme:'system',accent:'',fs:100,density:'cozy',ts:true,mem:true,rm:false};
const SWATCHES=['#ff5103','#e5484d','#d6409f','#7c4dff','#3d63ff','#0d9aa8','#2a9d6f'];
let prefs=Object.assign({},DEFP);
try{Object.assign(prefs,JSON.parse(localStorage.getItem(PK)||'{}'))}catch(e){}
function lum(h){const n=parseInt(h.slice(1),16),f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(n>>16)+.7152*f((n>>8)&255)+.0722*f(n&255)}
function applyPrefs(){
 const r=document.documentElement,b=document.body;
 if(prefs.theme==='system')delete r.dataset.theme;else r.dataset.theme=prefs.theme;
 if(prefs.accent){r.style.setProperty('--acc',prefs.accent);r.style.setProperty('--acc-t',lum(prefs.accent)>.4?'#10142b':'#ffffff')}
 else{r.style.removeProperty('--acc');r.style.removeProperty('--acc-t')}
 r.style.setProperty('--fs',prefs.fs/100);
 b.classList.toggle('compact',prefs.density==='compact');b.classList.toggle('nots',!prefs.ts);
 b.classList.toggle('nomem',!prefs.mem);b.classList.toggle('rm',prefs.rm);
}
const savePrefs=()=>{try{localStorage.setItem(PK,JSON.stringify(prefs))}catch(e){}applyPrefs()};
function syncA(){
 [...$('sth').children].forEach(b=>b.classList.toggle('on',b.dataset.v===prefs.theme));
 [...$('sde').children].forEach(b=>b.classList.toggle('on',b.dataset.v===prefs.density));
 $('ssw').innerHTML=SWATCHES.map(c=>`<button type="button" class="${prefs.accent===c?'on':''}" data-c="${c}" style="background:${c}" aria-label="Accent ${c}"></button>`).join('')+`<button type="button" class="${prefs.accent?'':'on'}" data-c="" style="background:var(--card)" title="Default" aria-label="Default accent">A</button>`;
 $('sac').value=prefs.accent||'#e84a00';
 $('sfs').value=prefs.fs;$('sfv').textContent=prefs.fs+'%';
 $('sts').checked=prefs.ts;$('smb').checked=prefs.mem;$('srm').checked=prefs.rm;
}
function openAppearance(){syncA();$('adlg').showModal()}
$('adlg').addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.closest('#sth'))prefs.theme=b.dataset.v;
 else if(b.closest('#sde'))prefs.density=b.dataset.v;
 else if(b.closest('#ssw'))prefs.accent=b.dataset.c;
 else if(b.id==='sre')prefs=Object.assign({},DEFP);
 else if(b.id==='sdn')return $('adlg').close();
 else return;
 savePrefs();syncA();
});
$('sac').addEventListener('input',e=>{prefs.accent=e.target.value;savePrefs();[...$('ssw').children].forEach(x=>x.classList.remove('on'))});
$('sfs').addEventListener('input',e=>{prefs.fs=+e.target.value;$('sfv').textContent=prefs.fs+'%';savePrefs()});
$('sts').onchange=e=>{prefs.ts=e.target.checked;savePrefs()};
$('smb').onchange=e=>{prefs.mem=e.target.checked;savePrefs()};
$('srm').onchange=e=>{prefs.rm=e.target.checked;savePrefs()};
$('aap').onclick=openAppearance;
applyPrefs();

const BADGES=[
 {k:"newcomer",n:"Newcomer",d:"Joined Kinetix.",s:"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20120%20120%22%20width%3D%22512%22%20height%3D%22512%22%20role%3D%22img%22%20aria-label%3D%22Newcomer%20badge%22%3E%3Cpolygon%20points%3D%2260%2C6%20112%2C44%2092%2C108%2028%2C108%208%2C44%22%20fill%3D%22%2386efac%22%2F%3E%3Cpath%20d%3D%22M60%2096V58%22%20stroke%3D%22%2317161f%22%20stroke-width%3D%226%22%20stroke-linecap%3D%22round%22%2F%3E%3Cpath%20d%3D%22M60%2064C44%2064%2036%2054%2036%2042C50%2042%2060%2050%2060%2064Z%22%20fill%3D%22%2317161f%22%2F%3E%3Cpath%20d%3D%22M60%2056C60%2044%2070%2036%2084%2036C84%2050%2074%2058%2060%2056Z%22%20fill%3D%22%2317161f%22%2F%3E%3C%2Fsvg%3E"},
 {k:"og",n:"OG",d:"One of the first 100 members.",s:"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20120%20120%22%20width%3D%22512%22%20height%3D%22512%22%20role%3D%22img%22%20aria-label%3D%22OG%20badge%22%3E%3Cpolygon%20points%3D%2242%2C6%2078%2C6%20114%2C42%20114%2C78%2078%2C114%2042%2C114%206%2C78%206%2C42%22%20fill%3D%22%23f472b6%22%2F%3E%3Cpolygon%20points%3D%2260%2C28%2068%2C50%2091%2C50%2073%2C63%2080%2C86%2060%2C72%2040%2C86%2047%2C63%2029%2C50%2052%2C50%22%20fill%3D%22%2317161f%22%2F%3E%3C%2Fsvg%3E"},
 {k:"chatterbox",n:"Chatterbox",d:"Sent 50 messages.",s:"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20120%20120%22%20width%3D%22512%22%20height%3D%22512%22%20role%3D%22img%22%20aria-label%3D%22Chatterbox%20badge%22%3E%3Crect%20x%3D%228%22%20y%3D%228%22%20width%3D%22104%22%20height%3D%22104%22%20rx%3D%2230%22%20fill%3D%22%232dd4bf%22%2F%3E%3Crect%20x%3D%2230%22%20y%3D%2232%22%20width%3D%2260%22%20height%3D%2240%22%20rx%3D%2212%22%20fill%3D%22%2317161f%22%2F%3E%3Cpolygon%20points%3D%2244%2C70%2044%2C90%2064%2C70%22%20fill%3D%22%2317161f%22%2F%3E%3Ccircle%20cx%3D%2246%22%20cy%3D%2252%22%20r%3D%224.5%22%20fill%3D%22%232dd4bf%22%2F%3E%3Ccircle%20cx%3D%2260%22%20cy%3D%2252%22%20r%3D%224.5%22%20fill%3D%22%232dd4bf%22%2F%3E%3Ccircle%20cx%3D%2274%22%20cy%3D%2252%22%20r%3D%224.5%22%20fill%3D%22%232dd4bf%22%2F%3E%3C%2Fsvg%3E"},
 {k:"gamer",n:"Gamer",d:"Posted in #gaming in Core.",s:"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20120%20120%22%20width%3D%22512%22%20height%3D%22512%22%20role%3D%22img%22%20aria-label%3D%22Gamer%20badge%22%3E%3Cpolygon%20points%3D%2260%2C6%20106%2C33%20106%2C87%2060%2C114%2014%2C87%2014%2C33%22%20fill%3D%22%23818cf8%22%2F%3E%3Crect%20x%3D%2224%22%20y%3D%2242%22%20width%3D%2272%22%20height%3D%2238%22%20rx%3D%2219%22%20fill%3D%22%2317161f%22%2F%3E%3Crect%20x%3D%2237%22%20y%3D%2257%22%20width%3D%2216%22%20height%3D%226%22%20rx%3D%222%22%20fill%3D%22%23818cf8%22%2F%3E%3Crect%20x%3D%2242%22%20y%3D%2252%22%20width%3D%226%22%20height%3D%2216%22%20rx%3D%222%22%20fill%3D%22%23818cf8%22%2F%3E%3Ccircle%20cx%3D%2274%22%20cy%3D%2256%22%20r%3D%224.5%22%20fill%3D%22%23818cf8%22%2F%3E%3Ccircle%20cx%3D%2283%22%20cy%3D%2265%22%20r%3D%224.5%22%20fill%3D%22%23818cf8%22%2F%3E%3C%2Fsvg%3E"},
 {k:"music-fan",n:"Music Fan",d:"Posted in #music in Core.",s:"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20120%20120%22%20width%3D%22512%22%20height%3D%22512%22%20role%3D%22img%22%20aria-label%3D%22Music%20Fan%20badge%22%3E%3Cpolygon%20points%3D%2260%2C4%20116%2C60%2060%2C116%204%2C60%22%20fill%3D%22%2322d3ee%22%2F%3E%3Cellipse%20cx%3D%2248%22%20cy%3D%2280%22%20rx%3D%2212%22%20ry%3D%229%22%20fill%3D%22%2317161f%22%2F%3E%3Crect%20x%3D%2258%22%20y%3D%2232%22%20width%3D%226%22%20height%3D%2248%22%20fill%3D%22%2317161f%22%2F%3E%3Cpath%20d%3D%22M64%2032L86%2040V54L64%2046Z%22%20fill%3D%22%2317161f%22%2F%3E%3C%2Fsvg%3E"},
 {k:"artist",n:"Artist",d:"Shared work in #art-and-design in Core.",s:"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20120%20120%22%20width%3D%22512%22%20height%3D%22512%22%20role%3D%22img%22%20aria-label%3D%22Artist%20badge%22%3E%3Ccircle%20cx%3D%2260%22%20cy%3D%2260%22%20r%3D%2254%22%20fill%3D%22%23e879f9%22%2F%3E%3Cpath%20d%3D%22M60%2026C76%2048%2084%2058%2084%2072A24%2024%200%200%201%2036%2072C36%2058%2044%2048%2060%2026Z%22%20fill%3D%22%2317161f%22%2F%3E%3Ccircle%20cx%3D%2250%22%20cy%3D%2274%22%20r%3D%226%22%20fill%3D%22%23e879f9%22%2F%3E%3C%2Fsvg%3E"},
 {k:"meme-lord",n:"Meme Lord",d:"Posted in #memes in Core.",s:"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20120%20120%22%20width%3D%22512%22%20height%3D%22512%22%20role%3D%22img%22%20aria-label%3D%22Meme%20Lord%20badge%22%3E%3Crect%20x%3D%228%22%20y%3D%228%22%20width%3D%22104%22%20height%3D%22104%22%20rx%3D%2230%22%20fill%3D%22%23facc15%22%2F%3E%3Ccircle%20cx%3D%2260%22%20cy%3D%2260%22%20r%3D%2232%22%20fill%3D%22%2317161f%22%2F%3E%3Ccircle%20cx%3D%2249%22%20cy%3D%2254%22%20r%3D%224.5%22%20fill%3D%22%23facc15%22%2F%3E%3Ccircle%20cx%3D%2271%22%20cy%3D%2254%22%20r%3D%224.5%22%20fill%3D%22%23facc15%22%2F%3E%3Cpath%20d%3D%22M45%2066Q60%2086%2075%2066%22%20stroke%3D%22%23facc15%22%20stroke-width%3D%224.5%22%20fill%3D%22none%22%20stroke-linecap%3D%22round%22%2F%3E%3C%2Fsvg%3E"},
 {k:"moderator",n:"Moderator",d:"Helps keep the community safe.",s:"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20120%20120%22%20width%3D%22512%22%20height%3D%22512%22%20role%3D%22img%22%20aria-label%3D%22Moderator%20badge%22%3E%3Crect%20x%3D%228%22%20y%3D%228%22%20width%3D%22104%22%20height%3D%22104%22%20rx%3D%2230%22%20fill%3D%22%2334d399%22%2F%3E%3Cpath%20d%3D%22M38%2062L54%2078L84%2044%22%20stroke%3D%22%2317161f%22%20stroke-width%3D%2211%22%20fill%3D%22none%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%2F%3E%3C%2Fsvg%3E"},
 {k:"helper",n:"Helper",d:"Goes out of the way to help others.",s:"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20120%20120%22%20width%3D%22512%22%20height%3D%22512%22%20role%3D%22img%22%20aria-label%3D%22Helper%20badge%22%3E%3Cpath%20d%3D%22M60%206L108%2022V60C108%2088%2086%20106%2060%20114C34%20106%2012%2088%2012%2060V22Z%22%20fill%3D%22%23fb7185%22%2F%3E%3Cpath%20d%3D%22M60%2088C30%2068%2034%2040%2050%2040C56%2040%2060%2044%2060%2048C60%2044%2064%2040%2070%2040C86%2040%2090%2068%2060%2088Z%22%20fill%3D%22%2317161f%22%2F%3E%3C%2Fsvg%3E"},
 {k:"event-host",n:"Event Host",d:"Hosted a community event.",s:"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20120%20120%22%20width%3D%22512%22%20height%3D%22512%22%20role%3D%22img%22%20aria-label%3D%22Event%20Host%20badge%22%3E%3Cpolygon%20points%3D%2260%2C4%20116%2C60%2060%2C116%204%2C60%22%20fill%3D%22%2360a5fa%22%2F%3E%3Crect%20x%3D%2240%22%20y%3D%2240%22%20width%3D%2240%22%20height%3D%2238%22%20rx%3D%226%22%20fill%3D%22%2317161f%22%2F%3E%3Crect%20x%3D%2248%22%20y%3D%2235%22%20width%3D%225%22%20height%3D%2212%22%20rx%3D%222%22%20fill%3D%22%2317161f%22%2F%3E%3Crect%20x%3D%2267%22%20y%3D%2235%22%20width%3D%225%22%20height%3D%2212%22%20rx%3D%222%22%20fill%3D%22%2317161f%22%2F%3E%3Crect%20x%3D%2247%22%20y%3D%2257%22%20width%3D%2210%22%20height%3D%229%22%20rx%3D%222%22%20fill%3D%22%2360a5fa%22%2F%3E%3Crect%20x%3D%2263%22%20y%3D%2257%22%20width%3D%2210%22%20height%3D%229%22%20rx%3D%222%22%20fill%3D%22%2360a5fa%22%2F%3E%3C%2Fsvg%3E"},
 {k:"top-contributor",n:"Top Contributor",d:"Outstanding contributions to the community.",s:"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20120%20120%22%20width%3D%22512%22%20height%3D%22512%22%20role%3D%22img%22%20aria-label%3D%22Top%20Contributor%20badge%22%3E%3Cpath%20d%3D%22M60%206L108%2022V60C108%2088%2086%20106%2060%20114C34%20106%2012%2088%2012%2060V22Z%22%20fill%3D%22%23fcd34d%22%2F%3E%3Cpath%20d%3D%22M40%2030H80V50C80%2062%2070%2068%2060%2068C50%2068%2040%2062%2040%2050Z%22%20fill%3D%22%2317161f%22%2F%3E%3Cpath%20d%3D%22M40%2036H30C30%2052%2036%2056%2042%2056M80%2036H90C90%2052%2084%2056%2078%2056%22%20stroke%3D%22%2317161f%22%20stroke-width%3D%224%22%20fill%3D%22none%22%2F%3E%3Crect%20x%3D%2256%22%20y%3D%2268%22%20width%3D%228%22%20height%3D%2214%22%20fill%3D%22%2317161f%22%2F%3E%3Crect%20x%3D%2244%22%20y%3D%2282%22%20width%3D%2232%22%20height%3D%228%22%20rx%3D%223%22%20fill%3D%22%2317161f%22%2F%3E%3C%2Fsvg%3E"},
 {k:"booster",n:"Booster",d:"Supports Kinetix.",s:"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20120%20120%22%20width%3D%22512%22%20height%3D%22512%22%20role%3D%22img%22%20aria-label%3D%22Booster%20badge%22%3E%3Ccircle%20cx%3D%2260%22%20cy%3D%2260%22%20r%3D%2254%22%20fill%3D%22%2338bdf8%22%2F%3E%3Cpath%20d%3D%22M60%2022C75%2036%2077%2060%2071%2076H49C43%2060%2045%2036%2060%2022Z%22%20fill%3D%22%2317161f%22%2F%3E%3Cpath%20d%3D%22M49%2064L37%2080L51%2076ZM71%2064L83%2080L69%2076Z%22%20fill%3D%22%2317161f%22%2F%3E%3Ccircle%20cx%3D%2260%22%20cy%3D%2248%22%20r%3D%226%22%20fill%3D%22%2338bdf8%22%2F%3E%3Cpath%20d%3D%22M53%2080L60%2098L67%2080Z%22%20fill%3D%22%2317161f%22%2F%3E%3C%2Fsvg%3E"},
 {k:"lore-keeper",n:"Lore Keeper",d:"Keeper of community lore.",s:"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20120%20120%22%20width%3D%22512%22%20height%3D%22512%22%20role%3D%22img%22%20aria-label%3D%22Lore%20Keeper%20badge%22%3E%3Crect%20x%3D%2214%22%20y%3D%2214%22%20width%3D%2292%22%20height%3D%2292%22%20rx%3D%2210%22%20fill%3D%22%23e2e8f0%22%2F%3E%3Crect%20x%3D%2214%22%20y%3D%2214%22%20width%3D%2292%22%20height%3D%2292%22%20rx%3D%2210%22%20fill%3D%22%23e2e8f0%22%20transform%3D%22rotate%2845%2060%2060%29%22%2F%3E%3Cpath%20d%3D%22M60%2040C50%2034%2038%2034%2028%2038V82C38%2078%2050%2078%2060%2084C70%2078%2082%2078%2092%2082V38C82%2034%2070%2034%2060%2040Z%22%20fill%3D%22%2317161f%22%2F%3E%3Cpath%20d%3D%22M60%2042V82%22%20stroke%3D%22%23e2e8f0%22%20stroke-width%3D%223%22%2F%3E%3C%2Fsvg%3E"},
 {k:"streak",n:"Streak",d:"Active several days in a row.",s:"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20120%20120%22%20width%3D%22512%22%20height%3D%22512%22%20role%3D%22img%22%20aria-label%3D%22Streak%20badge%22%3E%3Cpolygon%20points%3D%2242%2C6%2078%2C6%20114%2C42%20114%2C78%2078%2C114%2042%2C114%206%2C78%206%2C42%22%20fill%3D%22%23f87171%22%2F%3E%3Cpolygon%20points%3D%2266%2C22%2040%2C64%2056%2C64%2050%2C98%2082%2C54%2064%2C54%22%20fill%3D%22%2317161f%22%2F%3E%3C%2Fsvg%3E"},
 {k:"night-owl",n:"Night Owl",d:"Chats in the small hours.",s:"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20120%20120%22%20width%3D%22512%22%20height%3D%22512%22%20role%3D%22img%22%20aria-label%3D%22Night%20Owl%20badge%22%3E%3Ccircle%20cx%3D%2260%22%20cy%3D%2260%22%20r%3D%2254%22%20fill%3D%22%238b7cf6%22%2F%3E%3Ccircle%20cx%3D%2258%22%20cy%3D%2262%22%20r%3D%2226%22%20fill%3D%22%2317161f%22%2F%3E%3Ccircle%20cx%3D%2270%22%20cy%3D%2252%22%20r%3D%2222%22%20fill%3D%22%238b7cf6%22%2F%3E%3Cpolygon%20points%3D%2284%2C26%2087%2C34%2095%2C34%2089%2C39%2091%2C47%2084%2C42%2077%2C47%2079%2C39%2073%2C34%2081%2C34%22%20fill%3D%22%2317161f%22%2F%3E%3C%2Fsvg%3E"},
 {k:"early-bird",n:"Early Bird",d:"Up before the sun.",s:"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20120%20120%22%20width%3D%22512%22%20height%3D%22512%22%20role%3D%22img%22%20aria-label%3D%22Early%20Bird%20badge%22%3E%3Ccircle%20cx%3D%2260%22%20cy%3D%2260%22%20r%3D%2254%22%20fill%3D%22%23fb923c%22%2F%3E%3Cpath%20d%3D%22M34%2074A26%2026%200%200%201%2086%2074Z%22%20fill%3D%22%2317161f%22%2F%3E%3Crect%20x%3D%2228%22%20y%3D%2280%22%20width%3D%2264%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22%2317161f%22%2F%3E%3Cg%20stroke%3D%22%2317161f%22%20stroke-width%3D%225%22%20stroke-linecap%3D%22round%22%3E%3Cpath%20d%3D%22M60%2026V37%22%2F%3E%3Cpath%20d%3D%22M33%2040L41%2048%22%2F%3E%3Cpath%20d%3D%22M87%2040L79%2048%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E"},
 {k:"voice-regular",n:"Voice Regular",d:"A regular in voice chats.",s:"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20120%20120%22%20width%3D%22512%22%20height%3D%22512%22%20role%3D%22img%22%20aria-label%3D%22Voice%20Regular%20badge%22%3E%3Ccircle%20cx%3D%2260%22%20cy%3D%2260%22%20r%3D%2254%22%20fill%3D%22%23a3e635%22%2F%3E%3Crect%20x%3D%2230%22%20y%3D%2250%22%20width%3D%229%22%20height%3D%2220%22%20rx%3D%224.5%22%20fill%3D%22%2317161f%22%2F%3E%3Crect%20x%3D%2245%22%20y%3D%2236%22%20width%3D%229%22%20height%3D%2248%22%20rx%3D%224.5%22%20fill%3D%22%2317161f%22%2F%3E%3Crect%20x%3D%2260%22%20y%3D%2226%22%20width%3D%229%22%20height%3D%2268%22%20rx%3D%224.5%22%20fill%3D%22%2317161f%22%2F%3E%3Crect%20x%3D%2275%22%20y%3D%2240%22%20width%3D%229%22%20height%3D%2240%22%20rx%3D%224.5%22%20fill%3D%22%2317161f%22%2F%3E%3C%2Fsvg%3E"},
 {k:"revived",n:"Revived",d:"Came back after a long break.",s:"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20120%20120%22%20width%3D%22512%22%20height%3D%22512%22%20role%3D%22img%22%20aria-label%3D%22Revived%20badge%22%3E%3Cpolygon%20points%3D%2260%2C6%20106%2C33%20106%2C87%2060%2C114%2014%2C87%2014%2C33%22%20fill%3D%22%23f5a524%22%2F%3E%3Cpath%20d%3D%22M60%2028C66%2044%2080%2050%2080%2068A20%2020%200%200%201%2040%2068C40%2058%2046%2054%2050%2046C52%2052%2056%2054%2058%2052C62%2046%2060%2038%2060%2028Z%22%20fill%3D%22%2317161f%22%2F%3E%3C%2Fsvg%3E"}
];
const BD={},PBD={},SR={},ROLEL={owner:'Owner',admin:'Admin',head_mod:'Head Mod',mod:'Mod'};
async function loadBadges(ids){
 ids=[...new Set(ids)].filter(Boolean);if(!ids.length)return;
 const {data}=await sb.from('user_badges').select('user_id,badge_key,shown').in('user_id',ids);
 ids.forEach(i=>BD[i]={});(data||[]).forEach(r=>{(BD[r.user_id]=BD[r.user_id]||{})[r.badge_key]=r.shown});
 const {data:tg}=await sb.rpc('staff_tags',{p_ids:ids});ids.forEach(i=>{delete SR[i]});(tg||[]).forEach(t=>{SR[t.user_id]=t.role});
}
function shownBadges(uid){
 const m=BD[uid]||{},ed=S.me&&uid===S.me.id&&$('pdlg').open;
 return BADGES.filter(b=>b.k in m&&((ed&&b.k in PBD)?PBD[b.k]:m[b.k]));
}

/* ---------- data ---------- */
async function ensureP(ids){
 const miss=[...new Set(ids)].filter(i=>i&&!P[i]);if(!miss.length)return;
 const {data}=await sb.from('profiles').select('*').in('id',miss);(data||[]).forEach(p=>P[p.id]=p);await loadBadges(miss);
}
async function loadServers(){
 const {data}=await sb.from('server_members').select('servers(*)').eq('user_id',S.me.id);
 S.servers=(data||[]).map(r=>r.servers).filter((s,i,a)=>s&&a.findIndex(x=>x&&x.id===s.id)===i).sort((a,b)=>a.created_at<b.created_at?-1:1);
 const chans={},cats={},ids=S.servers.map(s=>s.id);
 if(ids.length){
  const [{data:cs},{data:ks}]=await Promise.all([
   sb.from('channels').select('*').in('server_id',ids).order('position').order('created_at'),
   sb.from('categories').select('*').in('server_id',ids).order('position')]);
  const seen=new Set();
  (cs||[]).forEach(c=>{if(seen.has(c.id))return;seen.add(c.id);(chans[c.server_id]=chans[c.server_id]||[]).push(c)});
  (ks||[]).forEach(k=>{if(seen.has(k.id))return;seen.add(k.id);(cats[k.server_id]=cats[k.server_id]||[]).push(k)});
 }
 S.chans=chans;S.cats=cats;
}
async function loadMsgs(keep){
 const cid=S.sel.c;if(!cid)return;
 const {data,error}=await sb.from('messages').select('id,channel_id,user_id,content,created_at,reactions(emoji,user_id)').eq('channel_id',cid).order('id',{ascending:false}).limit(100);
 if(error){S.loading=false;renderMsgs(true);return note(error.message)}
 if(S.sel.c!==cid)return;
 S.msgs=(data||[]).reverse();await ensureP(S.msgs.map(m=>m.user_id));S.rendered=new Set(S.msgs.map(m=>m.id));S.loading=false;renderMsgs(keep);
}
async function loadMembers(){
 const sid=S.sel.s;if(!sid)return;
 const [{data},pr]=await Promise.all([sb.from('server_members').select('user_id,nickname').eq('server_id',sid),sb.rpc('has_permission',{sid,perm:'manage_channels'})]);
 S.perm=S.perm||{};const was=S.perm[sid];S.perm[sid]=!pr.error&&pr.data===true;if(was!==S.perm[sid]&&S.sel.s===sid&&!S.home)renderSide();
 S.members=data||[];await Promise.all([ensureP(S.members.map(m=>m.user_id)),loadRoles(sid)]);if(S.sel.s!==sid)return;renderMem();renderMsgs(true);
}
async function openChan(sid,cid){
 S.home=false;S.dmSel=null;document.body.classList.remove('home');
 S.sel={s:sid,c:cid||null};if(cid)S.unread[cid]=0;S.msgs=[];S.members=[];S.loading=!!cid;S.jump=true;
 ensureVcCh(sid);pruneVcChs(sid);
 const chg=S.lastSid!==sid;S.lastSid=sid;
 document.body.classList.remove('nav');renderAll();if(chg)swapAnim();
 const on=$('side').querySelector('.ch.on');if(on)on.scrollIntoView({block:'nearest'});
 await Promise.all([loadMsgs(),loadMembers()]);
}
async function onMsg(r){
 kxIncoming(r,'msg');
 if(r.channel_id===S.sel.c){
  if(S.msgs.some(m=>m.id===r.id))return;
  await ensureP([r.user_id]);if(r.channel_id!==S.sel.c||S.msgs.some(m=>m.id===r.id))return;S.msgs=S.msgs.filter(m=>!(m.tmp&&m.user_id===r.user_id&&m.content===r.content));r.reactions=[];S.msgs.push(r);renderMsgs();
 }else if(r.user_id!==S.me.id&&Object.values(S.chans).some(cs=>cs.some(c=>c.id===r.channel_id))){
  S.unread[r.channel_id]=(S.unread[r.channel_id]||0)+1;renderRail();renderSide();
 }
}
function subscribe(){
 if(S.rt)return;
 S.rt=sb.channel('kx')
  .on('postgres_changes',{event:'INSERT',schema:'public',table:'messages'},p=>onMsg(p.new))
  .on('postgres_changes',{event:'*',schema:'public',table:'reactions'},()=>{if(S.sel.c)loadMsgs(true)})
  .on('postgres_changes',{event:'UPDATE',schema:'public',table:'profiles'},p=>{P[p.new.id]=p.new;if(S.me&&p.new.id===S.me.id)S.me=p.new;renderSide();renderMem();renderMsgs(true)})
  .on('postgres_changes',{event:'INSERT',schema:'public',table:'dm_messages'},p=>onDM(p.new))
  .on('postgres_changes',{event:'INSERT',schema:'public',table:'dm_participants'},()=>{loadDMs().then(()=>{renderRail();if(S.home)renderHomeSide()})})
  .on('postgres_changes',{event:'*',schema:'public',table:'friendships'},p=>{loadFriends();const r=p.new;if(p.eventType==='INSERT'&&r&&r.addressee_id===S.me.id)ensureP([r.requester_id]).then(()=>{if(!dnd())toast('@'+((P[r.requester_id]||{}).username||'someone')+' sent you a friend request')})})
  .on('postgres_changes',{event:'INSERT',schema:'public',table:'app_updates'},()=>checkUpdate())
  .on('postgres_changes',{event:'UPDATE',schema:'public',table:'servers'},p=>onServerUpdate(p.new))
  .subscribe();
}

/* ---------- render ---------- */
function meBar(){
 const m=S.me,st=STAT[effStatus()]||STAT.online,cs=(m.custom_status_emoji||m.custom_status_text)?`${esc(m.custom_status_emoji)} ${esc(m.custom_status_text)}`.trim():st[0];
 return vcBar()+`<div class="me"><div class="avw" id="stBtn" title="Set your status" style="cursor:pointer">${av(m,'s')}<span class="pst" style="background:${st[1]}"></span></div><div class="nm">${esc(nm(m))}<small>${cs}</small></div><button class="ico" id="gear" aria-label="User settings" title="User settings">\u2699</button></div>`;
}
function renderRail(){
 $('rail').innerHTML=`<button class="logo${S.home?' on':''}" id="homeBtn" title="Direct messages and friends" aria-label="Direct messages and friends">K${(S.dmUnread+S.fr.inc.length)?`<span class="dot">${S.dmUnread+S.fr.inc.length}</span>`:''}</button><div class="sep"></div>`+S.servers.map(s=>{
  const u=(S.chans[s.id]||[]).reduce((a,c)=>a+(S.unread[c.id]||0),0);
  return `<button class="srv ${s.id===S.sel.s&&!S.home?'on':''}" data-s="${s.id}" ${s.icon_url?`style="background:url(${esc(JSON.stringify(s.icon_url))}) center/cover no-repeat"`:''} title="${esc(s.name)}" aria-label="${esc(s.name)}">${s.icon_url?'':esc(s.name.split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase())}${u&&s.id!==S.sel.s?`<span class="dot">${u}</span>`:''}</button>`}).join('')+
  `<button class="srv" id="addS" title="Create a server" aria-label="Create a server">+</button><button class="srv" id="joinS" title="Join with an invite code" aria-label="Join a server">\u21b3</button><div style="flex:1"></div>${S.admin?`<button class="srv" id="adminBtn" title="Admin panel" aria-label="Admin panel">\ud83d\udee1</button>`:''}<button class="srv" id="modsBtn" title="Kinetix Mods" aria-label="Kinetix Mods">\ud83e\udde9</button><button class="srv" id="theme" title="Appearance" aria-label="Appearance">\u25d0</button>`;
 kxAfterRail();
}
function renderSide(){
 if(S.home)return renderHomeSide();
 const s=curSrv();
 if(!s){$('side').innerHTML=`<h2>Kinetix</h2><div class="chs"><p style="padding:8px;color:var(--mute)">No servers yet. Create one or join with an invite code.</p></div>${meBar()}`;return}
 const oldSc=$('side').querySelector('.chs'),keepTop=oldSc?oldSc.scrollTop:0;
 const chs=S.chans[s.id]||[],cats=(S.cats&&S.cats[s.id])||[],col=S.col||{};
 const chBtn=c=>{if(c.kind==='voice')return vcBtn(c);const u=S.unread[c.id]||0;return `<button class="ch ${c.id===S.sel.c?'on':''} ${u?'unread':''}" data-c="${c.id}"><span aria-hidden="true">${c.kind==='announcement'?'\ud83d\udce2':'#'}</span>${esc(c.name)}${u?`<span class="n">${u}</span>`:''}</button>`};
 const loose=chs.filter(c=>!cats.some(k=>k.id===c.category_id));
 let list='';
 const canMng=s.owner_id===S.me.id||!!(S.perm&&S.perm[s.id]);
 if(loose.length||!cats.length)list+=`<div class="lbl">Channels${canMng?`<button class="ico sm hov" id="addC" aria-label="Create channel" title="Create channel">+</button>`:''}</div>`+loose.map(chBtn).join('');
 cats.forEach(k=>{
  const items=chs.filter(c=>c.category_id===k.id),closed=!!col[k.id],un=items.reduce((a,c)=>a+(S.unread[c.id]||0),0);
  list+=`<div class="catrow"><button class="cat" data-k="${k.id}" aria-expanded="${!closed}"><span aria-hidden="true">${closed?'\u25b8':'\u25be'}</span> ${esc(k.name)}${closed&&un?`<span class="n">${un}</span>`:''}</button>${canMng?`<button class="ico sm hov" data-addc="${k.id}" aria-label="Create channel in ${esc(k.name)}" title="Create channel">+</button>`:''}</div>`+items.filter(c=>!closed||c.id===S.sel.c).map(chBtn).join('');
 });
 $('side').innerHTML=srvHeader(s)+`<div class="chs">${list}${canMng?'<button class="ch addcat" id="addCat">+ Add category</button>':''}</div>${meBar()}`;
 const nsc=$('side').querySelector('.chs');if(nsc)nsc.scrollTop=keepTop;kxAfterSide();
}
function renderMem(){
 if(S.home||!curSrv()){$('mem').innerHTML='';return}
 const ms=[...S.members],groups=new Map(),off=[];
 const roles=(R.roles[S.sel.s]||[]).filter(r=>!r.is_default).sort((a,b)=>b.position-a.position);
 ms.sort((a,b)=>nm(P[a.user_id]).localeCompare(nm(P[b.user_id])));
 ms.forEach(m=>{
  if(liveStatus(m.user_id)==='offline')return off.push(m);
  const top=topRole(m.user_id),k=top?top.id:'_on';
  if(!groups.has(k))groups.set(k,[]);groups.get(k).push(m);
 });
 const row=(m,i)=>{const p=P[m.user_id]||{},k=liveStatus(m.user_id),st=STAT[k],col=nameColor(m.user_id);
  return `<div class="mm ${k==='offline'?'off':''}" data-u="${esc(m.user_id)}" style="--i:${Math.min(i,20)}"><div class="av s ${p.avatar_shape||''}" style="background:${avBg(p)};position:relative">${p.avatar_url?'':esc(nm(p)[0].toUpperCase())}<span class="st" style="background:${st[1]}"></span></div><span class="mmn" ${col?`style="color:${esc(col)}"`:''}>${esc(m.nickname||nm(p))}</span>${curSrv().owner_id===m.user_id?'<span class="crown" title="Server owner">👑</span>':''}</div>`};
 let h='',i=0;
 roles.forEach(r=>{const g=groups.get(r.id);if(g)h+=`<h3>${esc(r.name)} — ${g.length}</h3>`+g.map(m=>row(m,i++)).join('')});
 const on=groups.get('_on');if(on)h+=`<h3>Online — ${on.length}</h3>`+on.map(m=>row(m,i++)).join('');
 if(off.length)h+=`<h3>Offline — ${off.length}</h3>`+off.map(m=>row(m,i++)).join('');
 $('mem').innerHTML=h;kxAfterMem();
}
function renderMsgs(keep){
 $('callBtn').hidden=!(S.home&&S.dmSel);
 if(S.home){S.dmSel?renderDM(keep):renderHomeMain();return}
 const c=curChan(),el=$('msgs');
 if(!c){
  const has=S.servers.length>0;
  $('chn').textContent='';$('cht').textContent='';$('inp').disabled=true;
  $('inp').placeholder=has?'No channels yet':'Create a server to start chatting';
  el.innerHTML=`<div class="welcome"><h1>${has?'No channels yet':'Welcome to Kinetix'}</h1><p>${has?'Create a channel with the + button.':'Create a server or join one with an invite code.'}</p>${has?'':'<p style="margin-top:14px"><button class="btn p" data-new="1">Create a server</button></p>'}</div>`;return;
 }
 $('inp').disabled=false;$('chn').textContent='# '+c.name;$('cht').textContent=c.topic;$('inp').placeholder='Message #'+c.name;
 if(S.loading&&!S.msgs.length){el.innerHTML=skel();return}
 const near=el.scrollHeight-el.scrollTop-el.clientHeight<160;
 const re=new RegExp('@'+S.me.username.replace(/\W/g,'\\$&')+'\\b','i');
 const sv=curSrv()||{};S.wSeen=S.wSeen||new Set();const wNew=!S.wSeen.has(c.id);let h=`<div class="welcome ${wNew?'anim':''}"><div class="wico">#</div><h1>Welcome to #${esc(c.name)}!</h1><p>This is the start of #${esc(c.name)}. ${esc(c.topic)}</p>${sv.welcome_text?`<div class="wmsg">${fmt(sv.welcome_text)}</div>`:''}</div>`,prev=null;S.rxNext={};
 S.msgs.forEach(m=>{
  const p=P[m.user_id]||{},first=!prev||prev.user_id!==m.user_id||new Date(m.created_at)-new Date(prev.created_at)>300000;prev=m;
  const g={};(m.reactions||[]).forEach(r=>(g[r.emoji]=g[r.emoji]||[]).push(r.user_id));
  const rxe=Object.entries(g).map(([e,u])=>{const k=m.id+'|'+e,bump=S.rxPrev&&k in S.rxPrev&&S.rxPrev[k]!==u.length;S.rxNext[k]=u.length;return `<button class="${u.includes(S.me.id)?'mine':''} ${bump?'bump':''} ${S.rxPrev&&!(k in S.rxPrev)&&S.rendered.has(m.id)?'pop':''}" data-r="${m.id}" data-e="${esc(e)}">${esc(e)} <b>${u.length}</b></button>`}).join('');
  const ment=m.user_id!==S.me.id&&re.test(m.content),fresh=!S.rendered.has(m.id),ncol=nameColor(m.user_id)||p.accent_color||'inherit';
  h+=`<div class="m ${first?'first':''} ${ment?'ment':''} ${fresh?'fresh':''} ${m.tmp?'tmp':''}" data-mid="${m.id}">${first?av(p):`<div class="gut">${time(m.created_at)}</div>`}<div><div>${first?`<span class="h" data-u="${esc(m.user_id)}" style="color:${esc(ncol)}">${esc(memberName(m.user_id))}${SR[m.user_id]?`<span class="stag mini s-${SR[m.user_id]}">${ROLEL[SR[m.user_id]]}</span>`:''}<time>${time(m.created_at)}</time></span>`:''}</div><div class="tx">${fmt(m.content)}</div>${rxe?`<div class="rx">${rxe}</div>`:''}${m.tmp?'':qrRow(m.id)}</div>${m.tmp?'':`<div class="mt"><button data-rxm="${m.id}" aria-label="Add reaction" title="Add reaction">\ud83d\ude00</button>${m.user_id!==S.me.id?`<button data-rep="${m.id}" aria-label="Report message" title="Report message">\u2691</button>`:''}</div>`}</div>`;
 });
 el.innerHTML=h;S.wSeen.add(c.id);S.msgs.forEach(m=>S.rendered.add(m.id));S.rxPrev=S.rxNext;if(hvId){const he=el.querySelector(`.m[data-mid="${hvId}"]`);if(he&&holdId===hvId)he.classList.add('hold','instant')}
 if(S.jump||(!keep&&near))el.scrollTo({top:el.scrollHeight,behavior:S.jump?'auto':'smooth'});
 if(!S.loading)S.jump=false;
}
const renderAll=()=>{renderRail();renderSide();renderMem();renderMsgs()};

/* ---------- actions ---------- */
let cb;
function ask(title,ph,fn,ok='Create',kind=false){cb=fn;$('dt').textContent=title;$('di').placeholder=ph;$('di').value='';$('dok').textContent=ok;$('dkind').hidden=!kind;if(kind)setKind('text');$('dlg').showModal();$('di').focus()}
function setKind(k){pendKind=k;[...$('dkind').children].forEach(b=>b.classList.toggle('on',b.dataset.v===k))}
$('dkind').onclick=e=>{const b=e.target.closest('[data-v]');if(b){setKind(b.dataset.v);$('di').focus()}};
const done=()=>{const v=$('di').value.trim();if(v){$('dlg').close();cb(v)}};
$('dok').onclick=done;$('di').onkeydown=e=>{if(e.key==='Enter')done()};$('dc').onclick=()=>$('dlg').close();
const first=sid=>{const cs=S.chans[sid]||[];const c=cs.find(x=>x.kind!=='voice');return c&&c.id};
let pendCat=null,pendKind='text';
const CS={icon:null,iconUrl:null,tpl:null};
const PERMS=[[0x8n,'administrator'],[0x1n,'create_invites'],[0x2n,'kick_members'],[0x10n,'manage_channels'],[0x20n,'manage_server'],[0x40n,'add_reactions'],[0x800n,'send_messages'],[0x2000n,'manage_messages'],[0x10000000n,'manage_roles']];
function permList(p){try{const b=BigInt(p||0);return PERMS.filter(([m])=>(b&m)===m).map(x=>x[1])}catch(e){return []}}
const tplCode=v=>{const m=v.trim().match(/(?:discord\.new\/|discord(?:app)?\.com\/template\/)?([A-Za-z0-9_-]{6,})\/?(?:\?.*)?$/);return m&&m[1]};
function setIcon(){
 const b=$('csi');
 if(CS.iconUrl){b.style.backgroundImage=`url("${CS.iconUrl}")`;b.classList.add('has');b.textContent=''}
 else{b.style.backgroundImage='';b.classList.remove('has');b.textContent='Upload icon'}
}
function openCreate(){
 Object.assign(CS,{icon:null,iconUrl:null,tpl:null});
 $('csf').value='';$('csn').value='';$('cst').value='';$('css').textContent='';
 $('cso').disabled=false;$('cso').textContent='Create server';setIcon();
 $('csd').showModal();$('csn').focus();
}
$('csi').onclick=()=>$('csf').click();
$('csf').onchange=e=>{
 const f=e.target.files[0];if(!f)return;
 if(!/^image\/(png|jpeg|webp|gif)$/.test(f.type)){e.target.value='';return alert('Use a PNG, JPEG, WebP or GIF image.')}
 if(f.size>5*1048576){e.target.value='';return alert('That image is too large. The maximum is 5 MB.')}
 CS.icon=f;CS.iconUrl=URL.createObjectURL(f);setIcon();
};
$('cst').oninput=()=>{CS.tpl=null;$('css').textContent=''};
async function loadTpl(){
 const code=tplCode($('cst').value),out=$('css');
 if(!code){CS.tpl=null;out.textContent='Paste a Discord template link or code.';return}
 out.textContent='Loading\u2026';$('csl').disabled=true;
 try{
  const r=await fetch('https://discord.com/api/v10/guilds/templates/'+encodeURIComponent(code));
  if(r.status===404)throw new Error('That template was not found. It may have been deleted.');
  if(!r.ok)throw new Error('Discord returned an error ('+r.status+').');
  const j=await r.json(),g=j.serialized_source_guild||{};
  CS.tpl={channels:g.channels||[],roles:(g.roles||[]).filter(x=>x.name!=='@everyone')};
  const ch=CS.tpl.channels,txt=ch.filter(c=>c.type===0||c.type===5||c.type===2||c.type===13).length,cat=ch.filter(c=>c.type===4).length,skip=ch.length-txt-cat;
  out.innerHTML=`Loaded <b>${esc(j.name||'template')}</b>: ${txt} channels, ${cat} categories, ${CS.tpl.roles.length} roles${skip?` (${skip} unsupported channels will be skipped)`:''}.`;
  if(!$('csn').value.trim()&&(j.name||g.name))$('csn').value=(j.name||g.name).slice(0,48);
 }catch(e){CS.tpl=null;out.textContent=e instanceof TypeError?'Could not reach Discord to load that template. Check your connection, or create the server without it.':e.message}
 finally{$('csl').disabled=false}
}
async function importTpl(sid,t){
 const sorted=[...t.channels].sort((a,b)=>(a.position||0)-(b.position||0));
 const cats=sorted.filter(c=>c.type===4),txt=sorted.filter(c=>c.type===0||c.type===5||c.type===2||c.type===13),catId={};
 if(cats.length){
  const rows=cats.map((c,i)=>{const id=crypto.randomUUID();catId[c.id]=id;return {id,server_id:sid,name:String(c.name||'category').slice(0,32),position:i}});
  const {error}=await sb.from('categories').insert(rows);if(error)throw error;
 }
 if(txt.length){
  await sb.from('channels').delete().eq('server_id',sid);
  const used=new Set();
  const rows=txt.map((c,i)=>{
   const base=String(c.name||'channel').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,28)||'channel';
   let n=base,k=2;while(used.has(n))n=base+'-'+k++;used.add(n);
   return {server_id:sid,name:n,topic:String(c.topic||'').slice(0,200),kind:c.type===5?'announcement':(c.type===2||c.type===13)?'voice':'text',position:i,category_id:catId[c.parent_id]||null};
  });
  const {error}=await sb.from('channels').insert(rows);if(error)throw error;
 }
 const roles=[...t.roles].sort((a,b)=>(b.position||0)-(a.position||0));
 if(roles.length){
  const rows=roles.map((r,i)=>({server_id:sid,name:String(r.name||'role').slice(0,32),color:'#'+(r.color||0x99a3c7).toString(16).padStart(6,'0'),position:roles.length-i,permissions:permList(r.permissions)}));
  const {error}=await sb.from('roles').insert(rows);if(error)throw error;
 }
}
async function submitCreate(){
 const name=$('csn').value.trim().slice(0,48);
 if(!name)return $('csn').focus();
 $('cso').disabled=true;$('cso').textContent='Creating\u2026';
 let sid=null,warn='';
 try{
  if(!CS.tpl&&$('cst').value.trim()){await loadTpl();if(!CS.tpl)throw new Error('Fix or clear the template before creating the server.')}
  const icon_url=CS.icon?await upload('avatars',CS.icon):null;
  const {data,error}=await sb.from('servers').insert({name,owner_id:S.me.id,icon_url}).select().single();
  if(error)throw error;
  sid=data.id;
  if(CS.tpl){try{await importTpl(sid,CS.tpl)}catch(e){warn='Your server was created, but importing the template failed: '+e.message}}
 }catch(e){alert(e.message||'Could not create the server.')}
 finally{$('cso').disabled=false;$('cso').textContent='Create server'}
 if(!sid)return;
 $('csd').close();
 await loadServers();openChan(sid,first(sid));
 if(warn)alert(warn);
}
$('csl').onclick=loadTpl;$('cso').onclick=submitCreate;$('csx').onclick=()=>$('csd').close();
$('csn').onkeydown=e=>{if(e.key==='Enter')submitCreate()};
async function joinServer(code){
 const {data,error}=await sb.rpc('join_server',{p_code:code});
 if(error)return note(error.message);
 await loadServers();openChan(data,first(data));
}
async function createChannel(v){
 const name=v.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,32)||'new-channel';
 const {data,error}=await sb.from('channels').insert({server_id:S.sel.s,name,category_id:pendCat||null,kind:pendKind||'text'}).select().single();
 if(error)return note(error.message);
 await loadServers();if(data.kind==='voice')renderAll();else openChan(S.sel.s,data.id);
}
async function createCategory(v){
 const cats=(S.cats&&S.cats[S.sel.s])||[];
 const {error}=await sb.from('categories').insert({server_id:S.sel.s,name:v.slice(0,32),position:cats.length?Math.max(...cats.map(k=>k.position))+1:0});
 if(error)return note(error.message);
 await loadServers();renderAll();
}
async function makeInvite(){
 const {data,error}=await sb.from('invites').insert({server_id:S.sel.s,created_by:S.me.id}).select().single();
 if(error)return note(error.message);
 prompt('Share this invite code. Others join with the \u21b3 button.',data.code);
}
$('rail').onclick=e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.id==='homeBtn')openHome();
 else if(b.dataset.s)openChan(b.dataset.s,first(b.dataset.s));
 else if(b.id==='addS')openCreate();
 else if(b.id==='joinS')ask('Join a server','Invite code',joinServer,'Join');
 else if(b.id==='adminBtn')openAdmin();
 else if(b.id==='theme')openAppearance();
 else if(b.id==='modsBtn')openMods();
};
$('side').onclick=e=>{
 if(e.target.closest('#stBtn'))return openStatusMenu();
 const vu=e.target.closest('.vcp [data-u]');if(vu)return showCard(vu.dataset.u);
 const b=e.target.closest('button');if(!b)return;
 if(b.id==='vcm')return toggleMute();if(b.id==='vcd')return toggleDeaf();if(b.id==='vcl')return leaveCall();
 if(b.dataset.vc){const c=(S.chans[S.sel.s]||[]).find(x=>x.id===b.dataset.vc);if(c)joinVC(c);return}
 if(S.home){if(b.dataset.dm)openDM(b.dataset.dm);else if(b.id==='frTab'){S.dmSel=null;renderAll();swapAnim()}else if(b.id==='gear')openProfile();return}
 if(b.dataset.c)openChan(S.sel.s,b.dataset.c);
 else if(b.id==='gear')openProfile();
 else if(b.id==='addC'){pendCat=null;ask('Create a channel','Channel name',createChannel,'Create',true)}
 else if(b.dataset.addc){pendCat=b.dataset.addc;ask('Create a channel','Channel name',createChannel,'Create',true)}
 else if(b.id==='addCat')ask('Create a category','Category name',createCategory);
 else if(b.dataset.k){S.col=S.col||{};S.col[b.dataset.k]=!S.col[b.dataset.k];try{localStorage.setItem('kx_col',JSON.stringify(S.col))}catch(e){}renderSide()}
 else if(b.id==='invite')makeInvite();
 else if(b.id==='srvMenu')openSrvMenu(b);
};
$('menu').onclick=()=>document.body.classList.toggle('nav');
$('msgs').onclick=e=>{
 if(S.home){
  if(!S.dmSel){
   const b=e.target.closest('button');
   if(b){if(b.id==='fab')return addFriendByName($('fan').value);if(b.dataset.fa)return acceptFriend(b.dataset.fa);if(b.dataset.fx)return removeFriend(b.dataset.fx);if(b.dataset.fm)return openDMWith(b.dataset.fm)}
  }
  const u=e.target.closest('[data-u]');if(u&&u.dataset.u)showCard(u.dataset.u);return;
 }
 if(e.target.closest('[data-new]'))return $('addS').click();
 const rp=e.target.closest('[data-rep]');
 if(rp){const m=S.msgs.find(x=>x.id===+rp.dataset.rep);if(m)openReport(m.user_id,m.id,m.content);return}
 const rx=e.target.closest('[data-rxm]');
 if(rx){const el=rx.closest('.m');if(el)openRx(el,+rx.dataset.rxm);return}
 const uu=e.target.closest('[data-u]');if(uu&&uu.dataset.u)return showCard(uu.dataset.u);
 const b=e.target.closest('[data-r]');if(b)toggleRx(+b.dataset.r,b.dataset.e);
};
$('msgs').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='fan')$('fab').click()});
async function toggleRx(id,em){
 const m=S.msgs.find(x=>x.id===id);if(!m)return;
 const mine=(m.reactions||[]).some(r=>r.emoji===em&&r.user_id===S.me.id);
 m.reactions=mine?m.reactions.filter(r=>!(r.emoji===em&&r.user_id===S.me.id)):[...(m.reactions||[]),{emoji:em,user_id:S.me.id}];
 renderMsgs(true);
 const {error}=await (mine?sb.from('reactions').delete().match({message_id:id,user_id:S.me.id,emoji:em}):sb.from('reactions').insert({message_id:id,user_id:S.me.id,emoji:em}));
 if(error){note(error.message);loadMsgs(true)}
}
const QRE=['\ud83d\udc4d','\u2764\ufe0f','\ud83d\ude02','\ud83d\udd25','\ud83d\ude2e'];
const RXE=['\ud83d\udc4d','\ud83d\udc4e','\u2764\ufe0f','\ud83d\ude02','\ud83e\udd23','\ud83d\ude0d','\ud83e\udd73','\ud83c\udf89','\ud83d\ude2e','\ud83d\ude22','\ud83d\ude2d','\ud83d\ude21','\ud83d\udd25','\ud83d\udc40','\ud83d\udcaf','\u2705','\u274c','\ud83d\ude4f','\ud83d\udc4f','\ud83e\udd14','\ud83d\ude0e','\ud83d\udc80','\u2728','\ud83c\udfae'];
let rxMsg=null,hvT=null,hvId=null;
function closeRx(){$('rxm').hidden=true;rxMsg=null}
function openRx(el,id){
 rxMsg=id;const r=el.getBoundingClientRect(),m=$('rxm');
 m.innerHTML=RXE.map(e=>`<button data-e="${e}" aria-label="React ${e}">${e}</button>`).join('');
 m.hidden=false;const w=m.offsetWidth,h=m.offsetHeight;
 m.style.left=Math.max(8,Math.min(innerWidth-w-8,r.left+70))+'px';
 m.style.top=Math.max(8,r.top-h-6)+'px';
}
$('rxm').onclick=e=>{const b=e.target.closest('[data-e]');if(!b||rxMsg==null)return;const id=rxMsg;closeRx();toggleRx(id,b.dataset.e)};
document.addEventListener('mousedown',e=>{if(!$('rxm').hidden&&!e.target.closest('#rxm'))closeRx()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeRx()});
$('msgs').addEventListener('scroll',closeRx,{passive:true});
const HOLD_MS=2500;
const qrRow=id=>`<div class="qr" aria-hidden="true"><div>${QRE.map((e,i)=>`<button data-r="${id}" data-e="${e}" style="--i:${i}" tabindex="-1" aria-label="React ${e}">${e}</button>`).join('')}<button class="qplus" data-rxm="${id}" style="--i:${QRE.length}" tabindex="-1" aria-label="More reactions">+</button></div></div>`;
let holdId=null;
function unhold(){clearTimeout(hvT);if(holdId){const el=$('msgs').querySelector(`.m[data-mid="${holdId}"]`);if(el)el.classList.remove('hold','instant')}holdId=null}
$('msgs').addEventListener('mouseover',e=>{
 if(typeof MOBILE!=='undefined'&&MOBILE)return;
 const el=e.target.closest('.m'),id=el&&el.dataset.mid||null;
 if(id===hvId)return;
 unhold();hvId=id;
 if(id&&!S.home&&!el.classList.contains('tmp'))hvT=setTimeout(()=>{const cur=$('msgs').querySelector(`.m[data-mid="${id}"]`);if(cur&&hvId===id){holdId=id;cur.classList.add('hold')}},HOLD_MS);
});
$('msgs').addEventListener('mouseleave',()=>{unhold();hvId=null});
$('inp').onkeydown=e=>{
 if(e.key!=='Enter'||e.shiftKey||e.isComposing)return;
 if(MOBILE)return;
 e.preventDefault();sendText();
};
$('inp').addEventListener('input',()=>growInp());
function growInp(){const i=$('inp');i.style.height='auto';i.style.height=Math.min(i.scrollHeight,200)+'px'}
async function sendText(){
 const inp=$('inp'),t=inp.value.trim();if(!t||inp.disabled)return;
 if(S.home){await sendDM(kxSend(t),inp);growInp();return}
 if(!curChan())return;
 inp.value='';growInp();
 const tmp={id:'t'+(++tmpN),channel_id:S.sel.c,user_id:S.me.id,content:kxSend(t).slice(0,4000),created_at:new Date().toISOString(),reactions:[],tmp:true};
 S.msgs.push(tmp);S.jump=true;renderMsgs();kxSent(tmp.content);
 const {data,error}=await sb.from('messages').insert({channel_id:tmp.channel_id,user_id:S.me.id,content:tmp.content}).select('id,channel_id,user_id,content,created_at').single();
 S.msgs=S.msgs.filter(m=>m!==tmp);
 if(error){inp.value=t;growInp();renderMsgs(true);return note(error.message)}
 note('');
 if(!S.msgs.some(m=>m.id===data.id)){data.reactions=[];S.rendered.add(data.id);S.msgs.push(data)}
 renderMsgs(true);
}

/* ---------- profile ---------- */
const readP=()=>({display_name:$('pn').value.trim(),pronouns:$('pp').value.trim(),bio:$('pb').value.trim(),accent_color:$('pa').value,banner_color:$('pbn').value,avatar_shape:$('psh').value,status:$('pstat').value,custom_status_emoji:$('pe').value.trim(),custom_status_text:$('pt').value.trim()});
function cardHTML(p){
 const n=nm(p),lk=(S.me&&p.id===S.me.id&&$('pdlg').open)?(p.status==='invisible'?'offline':p.status):liveStatus(p.id),st=STAT[lk]||STAT.offline;
 const bn=p.banner_url?esc(cssUrl(p.banner_url)):esc(p.banner_color);
 return `<div class="bn" style="background:${bn}"></div><div class="pvb"><div class="avw"><div class="av ${esc(p.avatar_shape)}" style="background:${avBg(p)}">${p.avatar_url?'':esc(n[0].toUpperCase())}</div><span class="pst" style="background:${st[1]}"></span></div><div class="pn">${esc(n)}</div><div class="pu">${esc(p.username)}${p.pronouns?' \u00b7 '+esc(p.pronouns):''}</div>${SR[p.id]?`<div><span class="stag s-${SR[p.id]}">Kinetix ${ROLEL[SR[p.id]]}</span></div>`:''}${shownBadges(p.id).length?`<div class="bdg">${shownBadges(p.id).map(b=>`<img src="${b.s}" alt="${esc(b.n)}" title="${esc(b.n)}: ${esc(b.d)}">`).join('')}</div>`:''}${p.bio?`<p>${esc(p.bio)}</p>`:''}${(p.custom_status_emoji||p.custom_status_text)?`<div class="pcs">${esc(p.custom_status_emoji)} ${esc(p.custom_status_text)}</div>`:''}</div>`;
}
function showCard(id){const p=P[id];if(!p)return;$('ucv').classList.remove('noanim');$('ucv').innerHTML=cardHTML(p);$('ucr').hidden=$('ucm').hidden=$('ucfr').hidden=id===S.me.id;$('ucr').dataset.uid=$('ucm').dataset.uid=$('ucfr').dataset.uid=id;setFriendBtn(id);$('ucard').showModal();loadBadges([id]).then(()=>{if($('ucard').open){$('ucv').classList.add('noanim');$('ucv').innerHTML=cardHTML(P[id])}})}
$('ucx').onclick=()=>$('ucard').close();
$('mem').onclick=e=>{const r=e.target.closest('[data-u]');if(r)showCard(r.dataset.u)};
const pend={};
function resetPend(){Object.assign(pend,{av:null,bn:null,avu:null,bnu:null,rav:false,rbn:false});$('pav').value='';$('pbf').value='';for(const k in PBD)delete PBD[k]}
function prevP(){
 const p=Object.assign({},S.me,readP(),{
  avatar_url:pend.av?pend.avu:pend.rav?null:S.me.avatar_url,
  banner_url:pend.bn?pend.bnu:pend.rbn?null:S.me.banner_url});
 $('pv').innerHTML=cardHTML(p);
}
const perr=t=>{$('perr').textContent=t||''};
async function prepImg(f,k){
 if(f.type==='image/gif'){
  const max=k==='av'?5:8;
  if(f.size>max*1048576)throw new Error('That GIF is too large. Animated GIFs must be under '+max+' MB.');
  return f;
 }
 const url=URL.createObjectURL(f);
 try{
  const img=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=()=>rej(new Error('That image format is not supported. Try a PNG, JPEG or WebP.'));i.src=url});
  const W=k==='av'?512:1500,H=k==='av'?512:500,sc=Math.max(W/img.width,H/img.height),w=img.width*sc,h=img.height*sc;
  const cv=document.createElement('canvas');cv.width=W;cv.height=H;
  cv.getContext('2d').drawImage(img,(W-w)/2,(H-h)/2,w,h);
  let blob=await new Promise(r=>cv.toBlob(r,'image/webp',.9));
  if(!blob||blob.type!=='image/webp')blob=await new Promise(r=>cv.toBlob(r,'image/jpeg',.9));
  if(!blob)throw new Error('Could not process that image.');
  return new File([blob],(k==='av'?'avatar.':'banner.')+(blob.type==='image/webp'?'webp':'jpg'),{type:blob.type});
 }finally{URL.revokeObjectURL(url)}
}
async function pick(e,k){
 const f=e.target.files[0];e.target.value='';if(!f)return;perr('');
 if(!f.type.startsWith('image/'))return perr('That file is not an image. Choose a PNG, JPEG, WebP or GIF.');
 if(f.size>25*1048576)return perr('That image is over 25 MB. Choose a smaller one.');
 try{
  const out=await prepImg(f,k);
  if(pend[k+'u'])URL.revokeObjectURL(pend[k+'u']);
  pend[k]=out;pend[k+'u']=URL.createObjectURL(out);pend[k==='av'?'rav':'rbn']=false;prevP();
 }catch(err){perr(err.message||'Could not read that image.')}
}
$('bav').onclick=()=>$('pav').click();
$('bbf').onclick=()=>$('pbf').click();
$('pv').onclick=e=>{if(e.target.closest('.avw'))$('pav').click();else if(e.target.closest('.bn'))$('pbf').click()};
$('pav').addEventListener('change',e=>pick(e,'av'));
$('pbf').addEventListener('change',e=>pick(e,'bn'));
$('rav').onclick=()=>{pend.av=null;pend.rav=true;$('pav').value='';prevP()};
$('rbf').onclick=()=>{pend.bn=null;pend.rbn=true;$('pbf').value='';prevP()};
async function upload(bucket,file){
 const ext=(file.name.split('.').pop()||'png').toLowerCase().replace(/[^a-z0-9]/g,'')||'png';
 const path=S.me.id+'/'+Date.now()+'.'+ext;
 const {error}=await sb.storage.from(bucket).upload(path,file,{contentType:file.type,cacheControl:'3600'});
 if(error)throw error;
 return sb.storage.from(bucket).getPublicUrl(path).data.publicUrl;
}
function dropOld(bucket,url){
 if(!url)return;const m=url.split('/object/public/'+bucket+'/')[1];
 if(m)sb.storage.from(bucket).remove([decodeURIComponent(m)]);
}
function renderBgrid(){
 const m=BD[S.me.id]||{};
 $('bgrid').innerHTML=BADGES.map(b=>{
  const has=b.k in m,on=has&&((b.k in PBD)?PBD[b.k]:m[b.k]);
  return `<button type="button" data-b="${b.k}" class="${has?(on?'on':'off'):'lock'}" title="${esc(b.n)}: ${esc(b.d)}${has?'':' (not earned yet)'}" aria-label="${esc(b.n)}${has?(on?', shown':', hidden'):', not earned yet'}"><img src="${b.s}" alt=""></button>`}).join('');
 const n=Object.keys(m).length;
 $('bgh').textContent=n?'You have earned '+n+' of '+BADGES.length+' badges. Click one to show or hide it on your profile. Greyed badges are not earned yet; hover to see how.':'You have not earned any badges yet. Hover a badge to see how to get it.';
}
$('bgrid').onclick=e=>{
 const b=e.target.closest('[data-b]');if(!b)return;
 const m=BD[S.me.id]||{},k=b.dataset.b;if(!(k in m))return;
 PBD[k]=!((k in PBD)?PBD[k]:m[k]);renderBgrid();prevP();
};
function openProfile(){
 const m=S.me;resetPend();perr('');
 $('pn').value=m.display_name||'';$('pp').value=m.pronouns||'';$('pb').value=m.bio||'';$('pa').value=m.accent_color;$('pbn').value=m.banner_color;$('psh').value=m.avatar_shape;$('pstat').value=m.status==='offline'?'online':m.status;$('pe').value=m.custom_status_emoji||'';$('pt').value=m.custom_status_text||'';
 renderBgrid();prevP();$('pdlg').showModal();
 loadBadges([S.me.id]).then(()=>{if($('pdlg').open){renderBgrid();prevP()}});
}
$('pdlg').addEventListener('input',prevP);$('pdlg').addEventListener('change',prevP);
$('pc').onclick=()=>$('pdlg').close();
$('psv').onclick=async()=>{
 const v=readP(),old=S.me;perr('');$('psv').disabled=true;$('psv').textContent='Saving\u2026';
 try{
  if(pend.av)v.avatar_url=await upload('avatars',pend.av);else if(pend.rav)v.avatar_url=null;
  if(pend.bn)v.banner_url=await upload('banners',pend.bn);else if(pend.rbn)v.banner_url=null;
  const {data,error}=await sb.from('profiles').update(v).eq('id',S.me.id).select().single();
  if(error)throw error;
  if('avatar_url' in v&&old.avatar_url!==data.avatar_url)dropOld('avatars',old.avatar_url);
  if('banner_url' in v&&old.banner_url!==data.banner_url)dropOld('banners',old.banner_url);
  const mine=BD[S.me.id]||{},chg=Object.entries(PBD).filter(([k,v])=>mine[k]!==v);
  if(chg.length){
   const rs=await Promise.all(chg.map(([k,v])=>sb.from('user_badges').update({shown:v}).eq('user_id',S.me.id).eq('badge_key',k)));
   const er=rs.find(r=>r.error);if(er)throw er.error;
   chg.forEach(([k,v])=>{mine[k]=v});
  }
  S.me=data;P[data.id]=data;$('pdlg').close();renderAll();trackPresence();
 }catch(e){perr(e.message||'Could not save your profile.')}
 finally{$('psv').disabled=false;$('psv').textContent='Save profile'}
};
$('plo').onclick=async()=>{$('pdlg').close();await sb.auth.signOut()};

/* ---------- auth ---------- */
let mode='login';
function setMode(m){
 mode=m;
 $('tl').classList.toggle('on',m==='login');$('ts').classList.toggle('on',m==='signup');
 $('fe').hidden=false;$('au').hidden=$('aul').hidden=m==='login';
 $('aul').textContent='Username';
 $('asubmit').textContent=m==='login'?'Log in':'Create account';
 $('asub').textContent=m==='login'?'Welcome back.':'Create your account.';
 $('ap').autocomplete=m==='login'?'current-password':'new-password';
 $('aerr').textContent='';$('aerr').style.color='';
}
/* Free leaked-password check (same list Supabase Pro uses: HaveIBeenPwned).
   Only the first 5 characters of the password's SHA-1 hash leave the device, never the password itself. */
async function pwnedCount(pw){
 try{
  const buf=await crypto.subtle.digest('SHA-1',new TextEncoder().encode(pw));
  const hex=[...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,'0')).join('').toUpperCase();
  const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),5000);
  const r=await fetch('https://api.pwnedpasswords.com/range/'+hex.slice(0,5),{headers:{'Add-Padding':'true'},signal:ctl.signal});
  clearTimeout(t);if(!r.ok)return 0;
  const line=(await r.text()).split('\n').find(l=>l.startsWith(hex.slice(5)+':'));
  return line?parseInt(line.split(':')[1],10)||0:0;
 }catch(e){return 0}
}
async function submitAuth(){
 const err=(t,ok)=>{$('aerr').textContent=t;$('aerr').style.color=ok?'var(--acc)':''};
 const email=$('ae').value.trim(),pw=$('ap').value;
 if(!email||!pw)return err('Enter your email and password.');
 $('asubmit').disabled=true;
 try{
  if(mode==='signup'){
   const username=$('au').value.trim().toLowerCase();
   if(!/^[a-z0-9_.]{2,32}$/.test(username))return err('Username must be 2\u201332 characters: letters, numbers, _ or .');
   if(pw.length<8)return err('Password must be at least 8 characters.');
   if(!/[a-z]/i.test(pw)||!/\d/.test(pw))return err('Use at least one letter and one number in your password.');
   if(pw.toLowerCase().includes(username))return err('Your password cannot contain your username.');
   err('Checking your password\u2026',true);
   const leaks=await pwnedCount(pw);
   if(leaks>0)return err('This password has shown up in '+leaks.toLocaleString()+' data leaks, so hackers try it first. Pick a different one.');
   err('');
   const {data,error}=await sb.auth.signUp({email,password:pw,options:{data:{username}}});
   if(error)return err(error.message);
   if(!data.session){setMode('login');return err('Check your email to confirm your account, then log in.',true)}
  }else{
   const {error}=await sb.auth.signInWithPassword({email,password:pw});
   if(error)return err(error.message);
  }
 }catch(e){err('Something went wrong. Try again.')}
 finally{$('asubmit').disabled=false}
}
$('tl').onclick=()=>setMode('login');
$('ts').onclick=()=>setMode('signup');
$('asubmit').onclick=submitAuth;
$('auth').addEventListener('keydown',e=>{if(e.key==='Enter')submitAuth()});

let starting=false;
async function start(user){
 if(starting||(S.me&&S.me.id===user.id))return;starting=true;
 try{await start2(user)}finally{starting=false}
}
async function start2(user){
 const {data}=await sb.from('profiles').select('*').eq('id',user.id).single();
 if(!data){await sb.auth.signOut();return}
 S.me=data;P[data.id]=data;
 await loadBadges([data.id]);
 {const {data:lv}=await sb.rpc('staff_level');S.level=lv||0;S.admin=S.level>=1}
 await loadServers();
 $('ap').value='';$('auth').hidden=true;$('app').hidden=false;
 subscribe();
 startPresence();startInbox();pollReview();checkUpdate();loadFriends();loadDMs().then(()=>renderRail());
 if(!S.revTimer)S.revTimer=setInterval(()=>{pollReview();checkUpdate()},20000);
 const s=S.servers[0];
 if(s)openChan(s.id,first(s.id));else renderAll();
}
function stop(){
 if(S.rt){sb.removeChannel(S.rt);S.rt=null}
 if(S.revTimer){clearInterval(S.revTimer);S.revTimer=null}
 Object.assign(S,{me:null,admin:false,level:0,servers:[],chans:{},sel:{s:null,c:null},msgs:[],members:[],unread:{}});vcTeardown();stopPresence();$('adm').hidden=true;SCR.review=SCR.ban=null;renderScreens();document.body.classList.remove('home');Object.assign(S,{home:false,dms:[],dmSel:null,dmMsgs:[],dmUnread:0,fr:{acc:[],inc:[],out:[]}});
 $('app').hidden=true;$('auth').hidden=false;setMode('login');
}
/* ---------- home: friends and direct messages ---------- */
function swapAnim(){const el=$('msgs');el.classList.remove('swap');void el.offsetWidth;el.classList.add('swap')}
function skel(){return Array.from({length:7},(_,i)=>`<div class="sk"><i class="skav"></i><div><i class="skl" style="width:${90+(i*37)%120}px"></i><i class="skl" style="width:${180+(i*53)%260}px"></i></div></div>`).join('')}
const frState=id=>S.fr.acc.includes(id)?'friends':S.fr.inc.includes(id)?'incoming':S.fr.out.includes(id)?'outgoing':'none';
async function loadFriends(){
 if(!S.me)return;
 const {data}=await sb.from('friendships').select('requester_id,addressee_id,status');
 const acc=[],inc=[],out=[];
 (data||[]).forEach(f=>{const o=f.requester_id===S.me.id?f.addressee_id:f.requester_id;if(f.status==='accepted')acc.push(o);else if(f.addressee_id===S.me.id)inc.push(o);else out.push(o)});
 S.fr={acc,inc,out};await ensureP([...acc,...inc,...out]);
 renderRail();if(S.home){renderHomeSide();if(!S.dmSel)renderHomeMain()}
}
async function addFriend(id){
 const st=frState(id);
 try{
  if(st==='incoming')return acceptFriend(id);
  if(st!=='none')return;
  const {error}=await sb.from('friendships').insert({requester_id:S.me.id,addressee_id:id,status:'pending'});
  if(error)throw error;toast('Friend request sent.');
 }catch(e){toast(/row-level|policy/i.test(e.message)?'That person is not accepting friend requests.':e.message)}
 await loadFriends();
}
async function acceptFriend(id){const {error}=await sb.from('friendships').update({status:'accepted'}).eq('requester_id',id).eq('addressee_id',S.me.id);if(error)toast(error.message);else toast('You are now friends.');await loadFriends()}
async function removeFriend(id){await sb.from('friendships').delete().or(`and(requester_id.eq.${S.me.id},addressee_id.eq.${id}),and(requester_id.eq.${id},addressee_id.eq.${S.me.id})`);await loadFriends()}
async function addFriendByName(name){
 name=String(name||'').trim().toLowerCase().replace(/^@/,'');if(!name)return;
 const {data}=await sb.from('profiles').select('id').eq('username',name).maybeSingle();
 if(!data)return toast('No user named @'+name+' was found.');
 if(data.id===S.me.id)return toast('That is you.');
 await ensureP([data.id]);await addFriend(data.id);
}
function setFriendBtn(id){
 const b=$('ucfr'),st=frState(id);
 b.textContent={friends:'Friends \u2713',incoming:'Accept request',outgoing:'Request sent',none:'Add friend'}[st];
 b.disabled=st==='friends'||st==='outgoing';
}
$('ucfr').onclick=async()=>{const id=$('ucfr').dataset.uid;await addFriend(id);setFriendBtn(id)};
$('ucm').onclick=()=>{const id=$('ucm').dataset.uid;$('ucard').close();openDMWith(id)};
async function loadDMs(){
 if(!S.me)return;
 const {data:mine}=await sb.from('dm_participants').select('conversation_id,last_read_message_id').eq('user_id',S.me.id);
 const ids=(mine||[]).map(x=>x.conversation_id);
 if(!ids.length){S.dms=[];S.dmUnread=0;return}
 const [{data:parts},{data:msgs}]=await Promise.all([
  sb.from('dm_participants').select('conversation_id,user_id').in('conversation_id',ids),
  sb.from('dm_messages').select('id,conversation_id,user_id,content,created_at').in('conversation_id',ids).order('id',{ascending:false}).limit(300)]);
 const lr=Object.fromEntries((mine||[]).map(x=>[x.conversation_id,x.last_read_message_id])),last={},unread={},other={};
 (msgs||[]).forEach(m=>{if(!last[m.conversation_id])last[m.conversation_id]=m;if(m.user_id!==S.me.id&&m.id>lr[m.conversation_id])unread[m.conversation_id]=(unread[m.conversation_id]||0)+1});
 (parts||[]).forEach(q=>{if(q.user_id!==S.me.id)other[q.conversation_id]=q.user_id});
 await ensureP(Object.values(other));
 S.dms=ids.filter(id=>other[id]).map(id=>({id,other:other[id],last:last[id]||null,unread:unread[id]||0}));
 sortDMs();S.dmUnread=S.dms.reduce((a,d)=>a+d.unread,0);
}
const sortDMs=()=>S.dms.sort((a,b)=>(a.last?-new Date(a.last.created_at):0)-(b.last?-new Date(b.last.created_at):0));
async function openHome(){
 S.home=true;S.dmSel=null;document.body.classList.add('home');document.body.classList.remove('nav');
 renderAll();swapAnim();
 await Promise.all([loadDMs(),loadFriends()]);
 if(S.home){renderRail();renderHomeSide();if(!S.dmSel)renderHomeMain()}
}
async function openDM(cid){
 S.home=true;S.dmSel=cid;S.dmMsgs=[];S.loading=true;S.jump=true;
 document.body.classList.add('home');document.body.classList.remove('nav');
 renderAll();swapAnim();
 const {data}=await sb.from('dm_messages').select('id,conversation_id,user_id,content,created_at').eq('conversation_id',cid).order('id',{ascending:false}).limit(100);
 if(S.dmSel!==cid)return;
 S.dmMsgs=(data||[]).reverse();S.rendered=new Set(S.dmMsgs.map(m=>m.id));S.loading=false;
 renderMsgs();markDMRead(cid);
}
async function openDMWith(uid){
 try{const cid=await rpc('start_dm',{p_other:uid});await loadDMs();await openDM(cid)}
 catch(e){toast(e.message)}
}
function markDMRead(cid){
 const d=S.dms.find(x=>x.id===cid);if(!d)return;
 const lastId=S.dmMsgs.length?S.dmMsgs[S.dmMsgs.length-1].id:0;
 d.unread=0;S.dmUnread=S.dms.reduce((a,x)=>a+x.unread,0);renderRail();if(S.home)renderHomeSide();
 if(lastId)sb.from('dm_participants').update({last_read_message_id:lastId}).eq('conversation_id',cid).eq('user_id',S.me.id).then(()=>{});
}
async function onDM(r){
 kxIncoming(r,'dm');
 if(S.home&&S.dmSel===r.conversation_id){
  S.dmMsgs=S.dmMsgs.filter(m=>!(m.tmp&&m.user_id===r.user_id&&m.content===r.content));
  if(S.dmMsgs.some(m=>m.id===r.id))return;
  S.dmMsgs.push(r);const d=S.dms.find(x=>x.id===r.conversation_id);if(d){d.last=r;sortDMs()}
  renderMsgs();markDMRead(r.conversation_id);return;
 }
 let d=S.dms.find(x=>x.id===r.conversation_id);
 if(!d){await loadDMs();d=S.dms.find(x=>x.id===r.conversation_id)}
 else{d.last=r;if(r.user_id!==S.me.id){d.unread++;S.dmUnread=S.dms.reduce((a,x)=>a+x.unread,0)}sortDMs()}
 if(d&&r.user_id!==S.me.id&&!dnd())toast('New message from @'+((P[d.other]||{}).username||'someone'));
 renderRail();if(S.home)renderHomeSide();
}
async function sendDM(t,inp){
 if(!S.dmSel)return;
 inp.value='';
 const tmp={id:'t'+(++tmpN),conversation_id:S.dmSel,user_id:S.me.id,content:t.slice(0,4000),created_at:new Date().toISOString(),tmp:true};
 S.dmMsgs.push(tmp);S.jump=true;renderMsgs();
 const {data,error}=await sb.from('dm_messages').insert({conversation_id:tmp.conversation_id,user_id:S.me.id,content:tmp.content}).select('id,conversation_id,user_id,content,created_at').single();
 S.dmMsgs=S.dmMsgs.filter(m=>m!==tmp);
 if(error){inp.value=t;renderMsgs(true);return toast(error.message)}
 if(!S.dmMsgs.some(m=>m.id===data.id)){S.rendered.add(data.id);S.dmMsgs.push(data)}
 const d=S.dms.find(x=>x.id===tmp.conversation_id);if(d){d.last=data;sortDMs()}
 renderMsgs(true);markDMRead(tmp.conversation_id);
}
function renderHomeSide(){
 const oc=$('side').querySelector('.chs'),keepTop=oc?oc.scrollTop:0;
 const n=S.fr.inc.length;
 $('side').innerHTML=`<h2>Direct messages</h2><div class="chs"><button class="ch ${!S.dmSel?'on':''}" id="frTab"><span aria-hidden="true">\ud83d\udc65</span>Friends${n?`<span class="n">${n}</span>`:''}</button><div class="lbl">Messages</div>`+(S.dms.map(d=>{const q=P[d.other]||{};return `<button class="ch dmrow ${d.id===S.dmSel?'on':''} ${d.unread?'unread':''}" data-dm="${d.id}"><span class="avw">${av(q,'s')}<span class="pst" style="background:${STAT[liveStatus(d.other)][1]}"></span></span><span class="dmn">${esc(nm(q))}</span>${d.unread?`<span class="n">${d.unread}</span>`:''}</button>`}).join('')||'<p class="mute" style="padding:6px 10px;font-size:13px">No conversations yet. Add a friend, or open someone\u2019s profile and press Message.</p>')+`</div>${meBar()}`;
 const nc=$('side').querySelector('.chs');if(nc)nc.scrollTop=keepTop;kxAfterSide();
}
function renderHomeMain(){
 const el=$('msgs');$('inp').disabled=true;$('inp').placeholder='';$('chn').textContent='Friends';$('cht').textContent='';
 const row=(id,btns)=>{const q=P[id]||{};return `<div class="fr"><div class="frl" data-u="${id}"><span class="avw">${av(q,'s')}<span class="pst" style="background:${STAT[liveStatus(id)][1]}"></span></span><div><b>${esc(nm(q))}</b><div class="mute small">@${esc(q.username||'')} \u00b7 ${STAT[liveStatus(id)][0]}</div></div></div><div class="frb">${btns}</div></div>`};
 el.innerHTML=`<div class="fp"><h2>Friends</h2><div class="arow"><input id="fan" class="asr" placeholder="Add a friend by username" autocomplete="off" maxlength="32"><button class="btn p" id="fab" style="white-space:nowrap">Add friend</button></div>`+
  (S.fr.inc.length?`<h3>Requests (${S.fr.inc.length})</h3>`+S.fr.inc.map(id=>row(id,`<button class="btn p" data-fa="${id}">Accept</button><button class="btn g" data-fx="${id}">Decline</button>`)).join(''):'')+
  (S.fr.out.length?`<h3>Sent (${S.fr.out.length})</h3>`+S.fr.out.map(id=>row(id,`<button class="btn g" data-fx="${id}">Cancel</button>`)).join(''):'')+
  `<h3>All friends (${S.fr.acc.length})</h3>`+([...S.fr.acc].sort((a,b)=>(liveStatus(a)==='offline')-(liveStatus(b)==='offline')).map(id=>row(id,`<button class="btn p" data-fm="${id}">Message</button><button class="btn g" data-fx="${id}">Remove</button>`)).join('')||'<p class="mute">No friends yet. Add someone by username above, or open a profile and press Add friend.</p>')+`</div>`;
 kxAfterFr();
}
function renderDM(keep){
 const d=S.dms.find(x=>x.id===S.dmSel),el=$('msgs'),q=d?(P[d.other]||{}):{};
 $('inp').disabled=false;$('chn').textContent='@ '+(q.username||'');{const stl=d?STAT[liveStatus(d.other)][0]:'';$('cht').textContent=nm(q)+(stl?' \u00b7 '+stl:'')}$('inp').placeholder='Message @'+(q.username||'');
 if(S.loading&&!S.dmMsgs.length){el.innerHTML=skel();return}
 const near=el.scrollHeight-el.scrollTop-el.clientHeight<160;
 let h=`<div class="welcome"><div style="margin-bottom:10px">${av(q)}</div><h1>${esc(nm(q))}</h1><p>This is the start of your conversation with @${esc(q.username||'')}.</p></div>`,prev=null;
 S.dmMsgs.forEach(m=>{
  const u=P[m.user_id]||{},first=!prev||prev.user_id!==m.user_id||new Date(m.created_at)-new Date(prev.created_at)>300000;prev=m;
  h+=`<div class="m ${first?'first':''} ${S.rendered.has(m.id)?'':'fresh'} ${m.tmp?'tmp':''}">${first?av(u):`<div class="gut">${time(m.created_at)}</div>`}<div><div>${first?`<span class="h" data-u="${esc(m.user_id)}" style="color:${esc(u.accent_color||'inherit')}">${esc(nm(u))}<time>${time(m.created_at)}</time></span>`:''}</div><div class="tx">${fmt(m.content)}</div></div></div>`;
 });
 el.innerHTML=h;S.dmMsgs.forEach(m=>S.rendered.add(m.id));
 if(S.jump||(!keep&&near))el.scrollTo({top:el.scrollHeight,behavior:S.jump?'auto':'smooth'});
 if(!S.loading)S.jump=false;
}

/* ---------- reports, blocked screen ---------- */
const REASONS=[['spam','Spam'],['harassment','Harassment or bullying'],['hate','Hate speech'],['sexual','Sexual content'],['violence','Violence or threats'],['self_harm','Self-harm'],['scam','Scam or fraud'],['impersonation','Impersonation'],['other','Something else']];
const RL=Object.fromEntries(REASONS);
async function rpc(fn,args){const {data,error}=await sb.rpc(fn,args||{});if(error)throw error;return data}
const fdate=t=>t?new Date(t).toLocaleDateString([],{year:'numeric',month:'short',day:'numeric'}):'Never';
const fdt=t=>new Date(t).toLocaleString([],{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
const debounce=(f,ms)=>{let t;return(...a)=>{clearTimeout(t);t=setTimeout(()=>f(...a),ms)}};
function toast(t){const e=$('toast');e.textContent=t;e.classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('show'),3500)}
let rpt=null;
function openReport(target,msgId,preview){
 rpt={target,msgId};
 $('rht').textContent=msgId?'Report message':'Report user';
 $('rpr').innerHTML=REASONS.map(([k,l])=>`<option value="${k}">${l}</option>`).join('');
 $('rpt').value='';$('rpm').textContent='';
 $('rpq').innerHTML=preview?`<div class="rq">${esc(preview)}</div>`:`<p class="mute">You are reporting @${esc((P[target]||{}).username||'this user')}.</p>`;
 $('rdlg').showModal();
}
$('rpc').onclick=()=>$('rdlg').close();
$('rps').onclick=async()=>{
 if(!rpt)return;$('rps').disabled=true;$('rpm').textContent='';
 try{
  await rpc('submit_report',{p_target:rpt.target,p_message:rpt.msgId||null,p_reason:$('rpr').value,p_details:$('rpt').value.trim()});
  $('rdlg').close();toast('Thanks. Your report was sent to the Kinetix team.');
 }catch(e){$('rpm').textContent=e.message}
 finally{$('rps').disabled=false}
};
$('ucr').onclick=()=>{const id=$('ucr').dataset.uid;$('ucard').close();openReport(id,null,'')};
const SCR={review:null,ban:null,kick:null};
function repHTML(r){return (r&&r.length)?'<h3 style="margin:0 0 8px;font-size:14px">Report details</h3>'+r.map(x=>`<div class="rrep"><b>${esc(RL[x.reason]||x.reason)}</b>${x.where?` <span class="mute">in ${esc(x.where)}</span>`:''}${x.message?`<div class="rq">${esc(x.message)}</div>`:''}${x.details?`<p>${esc(x.details)}</p>`:''}<span class="mute small">${fdt(x.at)}</span></div>`).join(''):''}
function renderScreens(){
 const rv=PV?(PV.kind==='review'?PV.data:null):SCR.review,bn=PV?(PV.kind==='ban'?PV.data:null):SCR.ban,kk=PV?(PV.kind==='kick'?PV.data:null):SCR.kick;
 if(!PV&&(rv||bn||kk)){document.querySelectorAll('dialog[open]').forEach(d=>d.close());$('adm').hidden=true;closeRx()}
 $('revr').innerHTML=rv?repHTML(rv.reports):'';$('rev').hidden=!rv;
 $('banr').textContent=bn?(bn.ban_reason?'Reason: '+bn.ban_reason:'No reason was given.'):'';$('ban').hidden=!bn;
 $('kickn').innerHTML=kk?`<div class="rrep"><b>${esc(kk.title||'Update')}</b>${kk.notes?`<p>${esc(kk.notes)}</p>`:''}</div>`:'';$('kick').hidden=!kk;
 $('pvx').hidden=!PV;
}
async function pollReview(){
 if(!S.me)return;
 try{const r=await rpc('my_review');SCR.ban=r.banned?r:null;SCR.review=(!r.banned&&r.under_review)?r:null;renderScreens()}catch(e){}
}
function previewScreen(kind){
 const data={
  review:{reports:[{reason:'harassment',message:'This is an example of a reported message.',where:'#general in Core',details:'Example details written by the person who reported.',at:new Date().toISOString()}]},
  ban:{ban_reason:'Example reason: repeated rule breaking.'},
  kick:{version:BUILD+1,title:'Example update',notes:'Bug fixes and new features.',force:true}}[kind];
 PV={kind,data};renderScreens();
}
$('pvx').onclick=()=>{PV=null;renderScreens()};
$('revc').onclick=pollReview;$('banc').onclick=pollReview;
$('revo').onclick=()=>sb.auth.signOut();$('bano').onclick=()=>sb.auth.signOut();
$('kickr').onclick=()=>location.reload();$('ubr').onclick=()=>location.reload();$('ubx').onclick=()=>{$('ubar').hidden=true};
async function checkUpdate(){
 try{
  const {data}=await sb.from('app_updates').select('version,title,notes,force').order('version',{ascending:false}).limit(1);
  const u=data&&data[0];if(!u)return;
  if(u.version>BUILD){
   if(u.force){SCR.kick=u;renderScreens()}
   else{$('ubt').textContent='Kinetix v'+u.version+' is available: '+u.title;$('ubar').hidden=false}
  }else{
   $('ubar').hidden=true;if(SCR.kick){SCR.kick=null;renderScreens()}
   try{const seen=+localStorage.getItem('kx_seen')||0;if(seen&&BUILD>seen)toast('Kinetix was updated to v'+BUILD+'.');localStorage.setItem('kx_seen',String(BUILD))}catch(e){}
  }
 }catch(e){}
}

/* ---------- real-time presence: online, away, do not disturb, offline ---------- */
const PRES={};let presCh=null,presReady=false,lastAct=Date.now(),autoAway=false,hiddenAt=0,rsT=null;
const dnd=()=>!!(S.me&&S.me.status==='dnd');
function effStatus(){const m=(S.me&&S.me.status)||'online';return (m==='online'&&autoAway)?'idle':m}
function liveStatus(uid){
 if(S.me&&uid===S.me.id){const e=effStatus();return e==='invisible'?'offline':e}
 const q=PRES[uid];if(!q)return 'offline';
 return q.status==='invisible'?'offline':(STAT[q.status]?q.status:'online');
}
function trackPresence(){if(presCh&&presReady&&S.me)presCh.track({uid:S.me.id,status:effStatus()})}
function startPresence(){
 if(presCh||!S.me)return;
 presCh=sb.channel('pres:all',{config:{private:true,presence:{key:S.me.id}}});
 presCh.on('presence',{event:'sync'},()=>{
  const st=presCh.presenceState();Object.keys(PRES).forEach(k=>delete PRES[k]);
  Object.entries(st).forEach(([uid,arr])=>{const m=arr.find(x=>x.status==='online')||arr[arr.length-1];if(m)PRES[uid]=m});
  refreshStatusUI();
 }).subscribe(x=>{if(x==='SUBSCRIBED'){presReady=true;trackPresence()}});
}
function stopPresence(){if(presCh){sb.removeChannel(presCh);presCh=null;presReady=false}Object.keys(PRES).forEach(k=>delete PRES[k])}
function refreshStatusUI(){
 clearTimeout(rsT);
 rsT=setTimeout(()=>{
  if(!S.me)return;renderMem();
  if(S.home){
   const fan=$('fan'),val=fan?fan.value:'',foc=!!fan&&document.activeElement===fan;
   renderHomeSide();
   if(!S.dmSel){renderHomeMain();const f=$('fan');if(f&&val){f.value=val;if(foc)f.focus()}}
   else{const d=S.dms.find(x=>x.id===S.dmSel);if(d)$('cht').textContent=nm(P[d.other]||{})+' \u00b7 '+STAT[liveStatus(d.other)][0]}
  }
 },120);
}
function bump(){lastAct=Date.now();if(autoAway){autoAway=false;trackPresence();if(S.me)renderSide()}}
['mousemove','keydown','pointerdown','touchstart','wheel'].forEach(ev=>addEventListener(ev,bump,{passive:true}));
document.addEventListener('visibilitychange',()=>{if(document.hidden)hiddenAt=Date.now();else{hiddenAt=0;bump()}});
setInterval(()=>{
 if(!S.me)return;
 const idle=Date.now()-lastAct>300000||(hiddenAt&&Date.now()-hiddenAt>60000);
 if(idle&&!autoAway){autoAway=true;trackPresence();renderSide()}
},15000);
function openStatusMenu(){
 const m=$('stm'),r=$('stBtn').getBoundingClientRect();
 m.innerHTML=[['online','Online'],['idle','Away'],['dnd','Do not disturb'],['invisible','Invisible']].map(([k,l])=>`<button data-st="${k}" class="${S.me.status===k?'on':''}"><span class="sdot" style="background:${STAT[k][1]}"></span>${l}</button>`).join('');
 m.hidden=false;m.style.left=Math.max(8,r.left)+'px';m.style.top=Math.max(8,r.top-m.offsetHeight-8)+'px';
}
$('stm').onclick=async e=>{
 const b=e.target.closest('[data-st]');if(!b)return;$('stm').hidden=true;
 const {data,error}=await sb.from('profiles').update({status:b.dataset.st}).eq('id',S.me.id).select().single();
 if(error)return toast(error.message);
 S.me=data;P[data.id]=data;trackPresence();renderAll();
};
document.addEventListener('mousedown',e=>{if(!$('stm').hidden&&!e.target.closest('#stm')&&!e.target.closest('#stBtn'))$('stm').hidden=true});

/* ---------- voice channels and calls (WebRTC, signalling over private Realtime channels) ---------- */
const ICE={iceServers:[{urls:['stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302']}]};
const VC={room:null,local:null,pcs:{},ice:{},aud:{},an:{},speak:{},seen:new Set(),tick:null,ctx:null,muted:false,deaf:false,wasMuted:false,ringT:null};
const VCH={},VCR={},OCC={},OUT={};let inbox=null,ringI=null,ringCtx=null;
function ensureVcCh(sid){
 if(!sid||!S.me||VCH[sid])return;
 const ch=sb.channel('vcs:'+sid,{config:{private:true,presence:{key:S.me.id}}});
 ch.on('presence',{event:'sync'},()=>syncOcc(sid)).subscribe(st=>{if(st==='SUBSCRIBED'){VCR[sid]=true;if(VC.room&&VC.room.sid===sid)trackVC()}});
 VCH[sid]=ch;
}
function pruneVcChs(keep){
 Object.keys(VCH).forEach(k=>{
  if(k===keep||(VC.room&&VC.room.sid===k))return;
  sb.removeChannel(VCH[k]);delete VCH[k];delete VCR[k];(S.chans[k]||[]).forEach(c=>{delete OCC[c.id]});
 });
}
function syncOcc(sid){
 const ch=VCH[sid];if(!ch)return;
 (S.chans[sid]||[]).forEach(c=>{delete OCC[c.id]});
 Object.entries(ch.presenceState()).forEach(([k,arr])=>arr.forEach(m=>{
  if(!m.room)return;const u=m.uid||k,l=OCC[m.room]=OCC[m.room]||[];
  if(!l.some(x=>x.uid===u))l.push({uid:u,muted:!!m.muted,deaf:!!m.deaf});
 }));
 ensureP(Object.values(OCC).flat().map(m=>m.uid)).then(()=>{if(S.me)renderSide()});
 if(VC.room&&VC.room.sid===sid){
  const here=(OCC[VC.room.id]||[]).map(m=>m.uid);here.forEach(u=>VC.seen.add(u));
  Object.keys(VC.pcs).forEach(u=>{if(VC.seen.has(u)&&!here.includes(u))dropPeer(u)});
 }
}
function trackVC(){
 const r=VC.room;if(!r||r.kind!=='vc')return;
 const ch=VCH[r.sid];if(ch&&VCR[r.sid])ch.track({uid:S.me.id,room:r.id,muted:VC.muted,deaf:VC.deaf});
}
function vcBtn(c){
 const here=VC.room&&VC.room.id===c.id,occ=OCC[c.id]||[];
 return `<button class="ch vc ${here?'on':''}" data-vc="${c.id}" title="Join voice channel"><span aria-hidden="true">\ud83d\udd0a</span>${esc(c.name)}${occ.length?`<span class="n vn">${occ.length}</span>`:''}</button>`+
 (occ.length?`<div class="vcp">${occ.map(m=>{const q=P[m.uid]||{};return `<div class="vcu" data-u="${esc(m.uid)}"><span data-vu="${esc(m.uid)}" class="vav ${VC.speak[m.uid]?'speak':''}">${av(q,'s')}</span><span class="vun">${esc(nm(q))}</span>${m.deaf?'<span title="Deafened">\ud83d\ude49</span>':m.muted?'<span title="Muted">\ud83d\udd07</span>':''}</div>`}).join('')}</div>`:'');
}
function vcBar(){
 const r=VC.room;if(!r)return '';
 const t=r.kind==='vc'?'Voice connected':r.ringing?'Ringing\u2026':'In call',w=r.kind==='vc'?'#'+esc(r.name):(r.ringing?'Calling ':'With ')+esc(r.name);
 return `<div class="vcbar"><div class="vcs"><div class="vct"><span class="vcd"></span>${t}</div><div class="mute small vcw">${w}</div></div><div class="vcb"><button id="vcm" class="${VC.muted?'off':''}" title="${VC.muted?'Unmute':'Mute'}" aria-label="${VC.muted?'Unmute':'Mute'}">${VC.muted?'\ud83d\udd07':'\ud83c\udf99\ufe0f'}</button><button id="vcd" class="${VC.deaf?'off':''}" title="${VC.deaf?'Undeafen':'Deafen'}" aria-label="${VC.deaf?'Undeafen':'Deafen'}">${VC.deaf?'\ud83d\ude49':'\ud83c\udfa7'}</button><button id="vcl" class="leave" title="Leave" aria-label="Leave">Leave</button></div></div>`;
}
function outCh(uid){
 if(!OUT[uid])OUT[uid]=new Promise(res=>{
  const ch=sb.channel('user:'+uid,{config:{private:true}});
  ch.subscribe(st=>{if(st==='SUBSCRIBED')res(ch);else if(st==='CHANNEL_ERROR'||st==='TIMED_OUT')res(null)});
 });
 return OUT[uid];
}
async function sendTo(uid,event,payload){const ch=await outCh(uid);if(!ch){delete OUT[uid];return}return ch.send({type:'broadcast',event,payload})}
function closeOut(){Object.keys(OUT).forEach(k=>{const pr=OUT[k];delete OUT[k];pr.then(ch=>{if(ch)sb.removeChannel(ch)})})}
function startInbox(){
 if(inbox||!S.me)return;
 inbox=sb.channel('user:'+S.me.id,{config:{private:true}});
 inbox.on('broadcast',{event:'sig'},({payload})=>onSig(payload))
  .on('broadcast',{event:'ring'},({payload})=>onRing(payload))
  .on('broadcast',{event:'cancel'},({payload})=>onCancel(payload))
  .on('broadcast',{event:'decline'},({payload})=>onDecline(payload))
  .subscribe();
}
async function startMedia(room){
 if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){toast('Voice needs a secure (https) page and a browser with microphone support.');return false}
 try{VC.local=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false})}
 catch(e){toast('Microphone access was blocked. Allow it in your browser to use voice.');return false}
 Object.assign(VC,{room,pcs:{},ice:{},aud:{},an:{},speak:{},seen:new Set(),muted:false,deaf:false,wasMuted:false});
 watch(S.me.id,VC.local);renderSide();return true;
}
function getPC(uid){
 if(VC.pcs[uid])return VC.pcs[uid];
 const pc=new RTCPeerConnection(ICE);VC.pcs[uid]=pc;
 VC.local.getTracks().forEach(t=>pc.addTrack(t,VC.local));
 pc.onicecandidate=e=>{if(e.candidate&&VC.room)sendTo(uid,'sig',{room:VC.room.id,from:S.me.id,type:'cand',data:e.candidate.toJSON()})};
 pc.ontrack=e=>attachAudio(uid,e.streams[0]);
 pc.onconnectionstatechange=()=>{
  const st=pc.connectionState;
  if(st==='connected'&&VC.room){VC.room.connected=true;VC.room.ringing=false;stopRing();clearTimeout(VC.ringT);renderSide()}
  else if(st==='failed'||st==='closed')dropPeer(uid);
  else if(st==='disconnected')setTimeout(()=>{if(VC.pcs[uid]===pc&&pc.connectionState==='disconnected')dropPeer(uid)},8000);
 };
 return pc;
}
async function makeOffer(uid){
 if(!VC.room)return;
 const pc=getPC(uid);
 try{const off=await pc.createOffer();await pc.setLocalDescription(off);sendTo(uid,'sig',{room:VC.room.id,from:S.me.id,type:'offer',data:pc.localDescription})}catch(e){}
}
async function flushIce(u){const pc=VC.pcs[u],q=VC.ice[u]||[];VC.ice[u]=[];for(const c of q){try{await pc.addIceCandidate(c)}catch(e){}}}
async function onSig(m){
 if(!VC.room||!m||m.room!==VC.room.id)return;
 const from=m.from;
 try{
  if(m.type==='bye'){dropPeer(from);return}
  if(m.type==='offer'){
   if(VC.room.kind==='dm'&&VC.room.ringing){VC.room.ringing=false;stopRing();clearTimeout(VC.ringT)}
   let pc=VC.pcs[from];
   if(pc&&pc.signalingState==='have-local-offer'){if(S.me.id<from)return;await pc.setLocalDescription({type:'rollback'})}
   pc=getPC(from);
   await pc.setRemoteDescription(m.data);await flushIce(from);
   const ans=await pc.createAnswer();await pc.setLocalDescription(ans);
   sendTo(from,'sig',{room:VC.room.id,from:S.me.id,type:'answer',data:pc.localDescription});
  }else if(m.type==='answer'){
   const pc=VC.pcs[from];if(pc&&pc.signalingState==='have-local-offer'){await pc.setRemoteDescription(m.data);await flushIce(from)}
  }else if(m.type==='cand'){
   const pc=VC.pcs[from];
   if(!pc||!pc.remoteDescription){(VC.ice[from]=VC.ice[from]||[]).push(m.data);return}
   try{await pc.addIceCandidate(m.data)}catch(e){}
  }
 }catch(e){}
}
function attachAudio(uid,stream){
 let a=VC.aud[uid];if(!a){a=new Audio();a.autoplay=true;a.playsInline=true;VC.aud[uid]=a}
 a.srcObject=stream;a.muted=VC.deaf;a.play().catch(()=>{});
 watch(uid,stream);
}
function watch(uid,stream){
 try{
  VC.ctx=VC.ctx||new (window.AudioContext||window.webkitAudioContext)();
  if(VC.ctx.state==='suspended')VC.ctx.resume();
  const src=VC.ctx.createMediaStreamSource(stream),an=VC.ctx.createAnalyser();an.fftSize=512;src.connect(an);
  VC.an[uid]={an,buf:new Uint8Array(an.fftSize)};
 }catch(e){}
 if(!VC.tick)VC.tick=setInterval(tickSpeak,120);
}
function tickSpeak(){
 for(const [uid,o] of Object.entries(VC.an)){
  o.an.getByteTimeDomainData(o.buf);let sum=0;for(const v of o.buf){const d=v-128;sum+=d*d}
  const on=Math.sqrt(sum/o.buf.length)>6&&!(uid===S.me.id&&VC.muted);
  if(VC.speak[uid]!==on){VC.speak[uid]=on;document.querySelectorAll(`[data-vu="${uid}"]`).forEach(e=>e.classList.toggle('speak',on))}
 }
}
function dropPeer(uid){
 const pc=VC.pcs[uid];if(pc){pc.onconnectionstatechange=null;try{pc.close()}catch(e){}}
 delete VC.pcs[uid];delete VC.ice[uid];
 if(VC.aud[uid]){VC.aud[uid].srcObject=null;delete VC.aud[uid]}
 delete VC.an[uid];delete VC.speak[uid];
 if(VC.room&&VC.room.kind==='dm'&&VC.room.connected&&!Object.keys(VC.pcs).length){leaveCall();toast('Call ended.')}
 else if(S.me)renderSide();
}
async function joinVC(c){
 if(VC.room&&VC.room.id===c.id)return;
 if((OCC[c.id]||[]).length>=8)return toast('This voice channel is full (8 people).');
 if(VC.room)leaveCall();
 if(!(await startMedia({id:c.id,kind:'vc',sid:c.server_id,name:c.name})))return;
 ensureVcCh(c.server_id);
 (OCC[c.id]||[]).map(m=>m.uid).filter(u=>u!==S.me.id).forEach(u=>{VC.seen.add(u);makeOffer(u)});
 if(VCR[c.server_id])trackVC();
}
function leaveCall(){
 const r=VC.room;if(!r)return;
 r.connected=false;
 const peers=Object.keys(VC.pcs);
 peers.forEach(u=>sendTo(u,'sig',{room:r.id,from:S.me.id,type:'bye'}));
 if(r.kind==='dm'&&r.ringing)sendTo(r.peer,'cancel',{cid:r.id});
 peers.forEach(u=>dropPeer(u));
 if(VC.local)VC.local.getTracks().forEach(t=>t.stop());
 clearInterval(VC.tick);clearTimeout(VC.ringT);stopRing();
 Object.assign(VC,{room:null,local:null,pcs:{},ice:{},aud:{},an:{},speak:{},tick:null,muted:false,deaf:false});
 if(r.kind==='vc'&&VCH[r.sid])VCH[r.sid].untrack();
 setTimeout(closeOut,1500);
 pruneVcChs(S.sel.s);
 if(S.me)renderSide();
}
function applyMute(){if(VC.local)VC.local.getAudioTracks().forEach(t=>{t.enabled=!VC.muted});trackVC();renderSide()}
function toggleMute(){if(!VC.room)return;if(VC.deaf)return toggleDeaf();VC.muted=!VC.muted;applyMute()}
function toggleDeaf(){
 if(!VC.room)return;
 VC.deaf=!VC.deaf;
 if(VC.deaf){VC.wasMuted=VC.muted;VC.muted=true}else VC.muted=VC.wasMuted;
 Object.values(VC.aud).forEach(a=>{a.muted=VC.deaf});applyMute();
}
function vcTeardown(){
 leaveCall();
 Object.keys(VCH).forEach(k=>{sb.removeChannel(VCH[k]);delete VCH[k];delete VCR[k]});
 Object.keys(OCC).forEach(k=>delete OCC[k]);closeOut();
 if(inbox){sb.removeChannel(inbox);inbox=null}
 hideIncoming();
}
/* direct-message calls */
function playRing(kind){
 stopRing();
 try{
  ringCtx=ringCtx||new (window.AudioContext||window.webkitAudioContext)();const c=ringCtx;
  const beep=()=>{if(c.state==='suspended')c.resume();[0,.28].forEach((t,i)=>{const o=c.createOscillator(),g=c.createGain(),at=c.currentTime+t;o.frequency.value=kind==='in'?[660,880][i]:[440,480][i];g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(.12,at+.03);g.gain.exponentialRampToValueAtTime(.0001,at+.22);o.connect(g);g.connect(c.destination);o.start(at);o.stop(at+.25)})};
  beep();ringI=setInterval(beep,2200);
 }catch(e){}
}
function stopRing(){clearInterval(ringI);ringI=null}
async function startCall(){
 const d=S.dms.find(x=>x.id===S.dmSel);if(!d)return;
 if(VC.room)return toast('You are already in a call or a voice channel.');
 if(!(await startMedia({id:d.id,kind:'dm',peer:d.other,name:nm(P[d.other]||{}),ringing:true})))return;
 playRing('out');renderSide();
 sendTo(d.other,'ring',{cid:d.id,from:S.me.id});
 VC.ringT=setTimeout(()=>{if(VC.room&&VC.room.ringing){leaveCall();toast('No answer.')}},45000);
}
$('callBtn').onclick=startCall;
function showIncoming(){const q=P[S.incoming.from]||{};$('inav').innerHTML=av(q);$('inn').textContent=nm(q);$('incall').hidden=false}
function hideIncoming(){S.incoming=null;clearTimeout(S.incT);$('incall').hidden=true;if(!(VC.room&&VC.room.ringing))stopRing()}
function onRing(p){
 if(!p||!S.me||!p.cid||!p.from)return;
 if(VC.room||S.incoming){sendTo(p.from,'decline',{cid:p.cid,busy:true});return}
 S.incoming={cid:p.cid,from:p.from};
 ensureP([p.from]).then(()=>{if(S.incoming)showIncoming()});
 if(!dnd())playRing('in');
 clearTimeout(S.incT);S.incT=setTimeout(()=>{if(S.incoming&&S.incoming.cid===p.cid)hideIncoming()},45000);
}
function onCancel(p){if(S.incoming&&p&&S.incoming.cid===p.cid){const q=P[S.incoming.from]||{};hideIncoming();toast('Missed call from @'+(q.username||'someone'))}}
function onDecline(p){
 if(VC.room&&p&&VC.room.kind==='dm'&&VC.room.id===p.cid&&VC.room.ringing){
  VC.room.ringing=false;const n=VC.room.name;leaveCall();toast(p.busy?n+' is on another call.':n+' declined the call.');
 }
}
$('inacc').onclick=async()=>{
 const inc=S.incoming;if(!inc)return;hideIncoming();
 if(!(await startMedia({id:inc.cid,kind:'dm',peer:inc.from,name:nm(P[inc.from]||{}),ringing:false}))){sendTo(inc.from,'decline',{cid:inc.cid});return}
 VC.seen.add(inc.from);makeOffer(inc.from);
};
$('indec').onclick=()=>{const inc=S.incoming;if(!inc)return;hideIncoming();sendTo(inc.from,'decline',{cid:inc.cid})};

function chanOrder(){
 const chs=S.chans[S.sel.s]||[],cats=(S.cats&&S.cats[S.sel.s])||[];
 return [...chs.filter(c=>!cats.some(k=>k.id===c.category_id)),...cats.flatMap(k=>chs.filter(c=>c.category_id===k.id))].filter(c=>c.kind!=='voice');
}
document.addEventListener('keydown',e=>{
 if(!S.me||!e.altKey||!(e.key==='ArrowUp'||e.key==='ArrowDown'))return;
 e.preventDefault();const d=e.key==='ArrowDown'?1:-1;
 if(e.shiftKey){const i=S.servers.findIndex(x=>x.id===S.sel.s),n=S.servers[i+d];if(n)openChan(n.id,first(n.id))}
 else{const o=chanOrder(),i=o.findIndex(c=>c.id===S.sel.c),n=o[i+d];if(n)openChan(S.sel.s,n.id)}
});
