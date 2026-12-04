/* =================== Kinetix mobile: drawers, swipes, long-press, back button =================== */
(function(){
 const B=document.body,main=document.querySelector('.main');
 $('callBtn').insertAdjacentHTML('afterend','<button class="ico" id="memBtn" aria-label="Show members" title="Members">👥</button>');
 $('memBtn').onclick=()=>{B.classList.remove('nav');B.classList.toggle('memopen')};
 const closeDrawers=()=>{B.classList.remove('nav','memopen')};
 main.addEventListener('click',e=>{if(B.classList.contains('nav')||B.classList.contains('memopen')){if(!e.target.closest('#menu')){e.preventDefault();e.stopPropagation();closeDrawers()}}},true);
 $('menu').onclick=()=>{B.classList.remove('memopen');B.classList.toggle('nav')};
 /* switching server or opening Home keeps the drawer open so you can pick a channel */
 $('rail').addEventListener('click',e=>{if(e.target.closest('.srv[data-s],#homeBtn'))setTimeout(()=>B.classList.add('nav'),0)},true);
 $('mem').addEventListener('click',()=>setTimeout(()=>B.classList.remove('memopen'),150));
 /* swipe with the chat following your finger */
 const NAVW=()=>Math.min(innerWidth*.88,400),MEMW=()=>Math.min(innerWidth*.8,320);
 let sx=0,sy=0,dir=null,base=0,dx=0,track=false;
 document.addEventListener('touchstart',e=>{
  if(e.touches.length!==1||document.querySelector('dialog[open]')||!$('adm').hidden||$('app').hidden)return;
  if($('ss')&&!$('ss').hidden)return;
  const t=e.touches[0];sx=t.clientX;sy=t.clientY;dir=null;dx=0;track=true;
  base=B.classList.contains('nav')?NAVW():B.classList.contains('memopen')?-MEMW():0;
 },{passive:true});
 document.addEventListener('touchmove',e=>{
  if(!track)return;const t=e.touches[0],mx=t.clientX-sx,my=t.clientY-sy;
  if(dir===null){if(Math.abs(mx)<10&&Math.abs(my)<10)return;dir=Math.abs(mx)>Math.abs(my)*1.3?'h':'v';if(dir==='h'){if(e.target.closest('pre,.tw,#rxm,.msqr')){track=false;return}B.classList.add('dragging')}}
  if(dir!=='h')return;
  dx=mx;let x=base+dx;const canMem=!S.home&&!!curSrv();
  x=Math.max(canMem?-MEMW():0,Math.min(NAVW(),x));
  main.style.transform=`translateX(${x}px)`;
  if(x<0&&!B.classList.contains('memopen'))$('mem').style.visibility='visible';
 },{passive:true});
 document.addEventListener('touchend',()=>{
  if(!track)return;track=false;
  if(dir==='h'){
   const x=base+dx;main.style.transform='';$('mem').style.visibility='';B.classList.remove('dragging');
   const canMem=!S.home&&!!curSrv();
   B.classList.remove('nav','memopen');
   if(x>NAVW()*.4)B.classList.add('nav');else if(canMem&&x<-MEMW()*.4)B.classList.add('memopen');
  }
  dir=null;
 },{passive:true});
 /* long-press a message for reactions, copy, quote and report */
 let lpT=null,lpEl=null,sheetMsg=null;
 const cancelLP=()=>{clearTimeout(lpT);if(lpEl)lpEl.classList.remove('press');lpEl=null};
 $('msgs').addEventListener('touchstart',e=>{const el=e.target.closest('.m');if(!el||el.classList.contains('tmp')||e.target.closest('a,button,.spoil'))return;cancelLP();lpEl=el;lpT=setTimeout(()=>{el.classList.add('press');openSheet(el)},420)},{passive:true});
 $('msgs').addEventListener('touchmove',cancelLP,{passive:true});
 $('msgs').addEventListener('touchend',cancelLP,{passive:true});
 $('msgs').addEventListener('contextmenu',e=>{if(e.target.closest('.m')){e.preventDefault()}});
 function sheetEl(){
  let s=$('msheet');if(s)return s;
  s=document.createElement('div');s.id='msheet';s.hidden=true;
  s.innerHTML='<div class="msc" role="dialog" aria-label="Message actions"></div>';
  document.body.appendChild(s);
  s.addEventListener('click',async e=>{
   if(e.target===s)return closeSheet();
   const b=e.target.closest('button');if(!b||!sheetMsg)return;
   const m=sheetMsg,a=b.dataset.ms;
   if(b.dataset.e){closeSheet();return toggleRx(m.id,b.dataset.e)}
   closeSheet();
   if(a==='react'){const el=$('msgs').querySelector(`.m[data-mid="${m.id}"]`);if(el)openRx(el,m.id)}
   else if(a==='copy'){try{await navigator.clipboard.writeText(m.content);toast('Copied.')}catch(err){}}
   else if(a==='quote'){const p=P[m.user_id]||{},i=$('inp');i.value=String(m.content).split('\n').map(l=>'> '+l).join('\n')+'\n@'+(p.username||'')+' ';growInp();i.focus()}
   else if(a==='report')openReport(m.user_id,m.id,m.content);
  });
  return s;
 }
 function openSheet(el){
  const list=S.home?S.dmMsgs:S.msgs,m=list.find(x=>String(x.id)===el.dataset.mid);if(!m||m.tmp)return;
  sheetMsg=m;if(navigator.vibrate)navigator.vibrate(12);
  const s=sheetEl(),dm=S.home,mine=m.user_id===S.me.id;
  s.querySelector('.msc').innerHTML=`<div class="mspv">${esc(nm(P[m.user_id]))}: ${esc(m.content)}</div>`+(dm?'':`<div class="msqr">${QRE.concat(['👀']).map((e,i)=>`<button data-e="${e}" style="--i:${i}" aria-label="React ${e}">${e}</button>`).join('')}</div><button data-ms="react">😀 More reactions</button>`)+`<button data-ms="copy">📋 Copy text</button><button data-ms="quote">“ Quote</button>`+(mine||dm?'':'<button data-ms="report" class="dng">⚑ Report message</button>');
  s.hidden=false;requestAnimationFrame(()=>s.classList.add('show'));
 }
 function closeSheet(){const s=$('msheet');if(!s)return;s.classList.remove('show');setTimeout(()=>{s.hidden=true;document.querySelectorAll('.m.press').forEach(x=>x.classList.remove('press'))},300)}
 /* Android back button: close the top layer instead of leaving the app */
 const closeTop=()=>{
  for(const id of ['lbx','pal','inbox']){const x=$(id);if(x&&!x.hidden){x.hidden=true;return true}}
  const sw=$('setw');if(sw&&!sw.hidden&&!document.querySelector('dialog[open]')){closeSettings();return true}
  const d=[...document.querySelectorAll('dialog[open]')].pop();if(d){d.close();return true}
  const sh=$('msheet');if(sh&&!sh.hidden){closeSheet();return true}
  if(!$('rxm').hidden){closeRx();return true}
  const pal=$('pal');if(pal&&!pal.hidden){pal.hidden=true;return true}
  const ss=$('ss');if(ss&&!ss.hidden){closeSS();return true}
  if(!$('adm').hidden){$('adm').hidden=true;return true}
  if(B.classList.contains('nav')||B.classList.contains('memopen')){closeDrawers();return true}
  if(S.home&&S.dmSel){S.dmSel=null;renderAll();return true}
  if(S.me&&!$('app').hidden){B.classList.add('nav');return true}
  return false;
 };
 const arm=()=>{if(!history.state||!history.state.kx)history.pushState({kx:1},'')};
 arm();document.addEventListener('click',arm,true);
 addEventListener('popstate',()=>{if(closeTop())arm()});
})();
