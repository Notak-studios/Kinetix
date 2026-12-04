/* =====================================================================
   Kinetix 2 additions: server roles, server customization, Kinetix Mods
   ===================================================================== */
const R={roles:{},mr:{}};
const dbErr=e=>{const m=(e&&e.message)||String(e||'');
 if(/column|relation|does not exist|schema cache|Could not find/i.test(m))return 'This needs the Kinetix 2 database update. Run kinetix-update.sql in Supabase first.';
 if(/row-level|policy|permission denied/i.test(m))return 'You do not have permission to do that.';
 return m||'Something went wrong.'};
async function loadRoles(sid){
 if(!sid)return;
 const [a,b]=await Promise.all([
  sb.from('roles').select('*').eq('server_id',sid).order('position',{ascending:false}),
  sb.from('member_roles').select('user_id,role_id').eq('server_id',sid)]);
 R.roles[sid]=a.error?[]:(a.data||[]);
 const m={};if(!b.error)(b.data||[]).forEach(x=>(m[x.user_id]=m[x.user_id]||[]).push(x.role_id));R.mr[sid]=m;
}
function userRoles(uid,sid=S.sel.s){const ids=(R.mr[sid]||{})[uid]||[];return (R.roles[sid]||[]).filter(r=>!r.is_default&&ids.includes(r.id)).sort((a,b)=>b.position-a.position)}
const NOCOL=['#99a3c7','#000000',''];
const topRole=uid=>userRoles(uid)[0]||null;
const nameColor=uid=>{const r=userRoles(uid).find(r=>r.color&&!NOCOL.includes(String(r.color).toLowerCase()));return r?r.color:null};
const memberName=uid=>{const mb=S.members.find(x=>x.user_id===uid);return (mb&&mb.nickname)||nm(P[uid])};
function sideAnim(){}
/* entrance animations play once per element: only things that are new on screen get the .new class */
const SEEN={rail:new Set(),side:new Set(),sideKey:null,mem:new Set(),memKey:null,fr:new Set(),vc:null};
function markNew(els,set,keyFn){let i=0;els.forEach(el=>{const k=keyFn(el);if(!k||set.has(k))return;set.add(k);el.classList.add('new');el.style.setProperty('--n',Math.min(i++,12))})}
function kxAfterSide(){
 const key=S.home?'home':(S.sel.s||'none');
 if(SEEN.sideKey!==key){SEEN.sideKey=key;SEEN.side=new Set()}
 markNew([...$('side').querySelectorAll('.chs>*')],SEEN.side,e=>e.dataset.c||e.dataset.vc||e.dataset.dm||e.id||((e.querySelector('[data-k]')||{dataset:{}}).dataset.k)||(e.className+'|'+e.textContent.slice(0,40)));
 const vb=$('side').querySelector('.vcbar'),rk=VC.room?VC.room.id:null;
 if(vb&&rk&&SEEN.vc!==rk){SEEN.vc=rk;vb.classList.add('new')}
 if(!rk)SEEN.vc=null;
}
function kxAfterMem(){
 const key=S.sel.s;if(SEEN.memKey!==key){SEEN.memKey=key;SEEN.mem=new Set()}
 markNew([...$('mem').querySelectorAll('.mm')],SEEN.mem,e=>e.dataset.u);
}
function kxAfterFr(){markNew([...$('msgs').querySelectorAll('.fr')],SEEN.fr,e=>{const u=e.querySelector('[data-u]');return u&&u.dataset.u+'|'+(e.querySelector('[data-fa]')?'in':e.querySelector('[data-fm]')?'fr':'out')})}
function onServerUpdate(r){
 if(!r)return;const s=S.servers.find(x=>x.id===r.id);if(!s)return;
 Object.assign(s,r);renderRail();if(!S.home&&S.sel.s===r.id){renderSide();renderMsgs(true)}
}

/* ---------- server header + menu ---------- */
function srvHeader(s){
 const bn=s.banner_url?cssUrl(s.banner_url):(s.banner_color||'');
 return `<div class="sh ${bn?'has':''}" ${bn?`style="--sbn:${esc(bn)}"`:''}>${bn?'<div class="shb"></div>':''}<button class="shn" id="srvMenu" aria-haspopup="menu" title="${esc(s.description||s.name)}"><span class="shname">${esc(s.name)}</span><span class="chev" aria-hidden="true">▾</span></button><button class="ico" id="invite" title="Invite people" aria-label="Invite people">↗</button></div>`;
}
function openSrvMenu(btn){
 const s=curSrv();if(!s)return;const own=s.owner_id===S.me.id,mngS=SSTABS.some(([k])=>ssCanTab(k,s)&&k!=='invites'),mngC=own||kxCan('manage_channels');
 let m=$('smenu');if(!m){m=document.createElement('div');m.id='smenu';m.setAttribute('role','menu');document.body.appendChild(m)}
 if(!m.hidden&&m.dataset.s===s.id){m.hidden=true;btn.classList.remove('open');return}
 m.dataset.s=s.id;
 m.innerHTML=(s.description?`<p class="smd">${esc(s.description)}</p>`:'')+
  `<button data-sm="invite"><span>Invite people</span><i>↗</i></button>`+
  (mngS?`<button data-sm="settings"><span>Server settings</span><i>⚙</i></button>`:'')+(mngC?`<button data-sm="chan"><span>Create channel</span><i>#</i></button><button data-sm="cat"><span>Create category</span><i>▤</i></button>`:'')+
  `<button data-sm="copy"><span>Copy server ID</span><i>⧉</i></button>`+
  (own?'':`<div class="smsep"></div><button data-sm="leave" class="dng"><span>Leave server</span><i>↩</i></button>`);
 const r=btn.getBoundingClientRect();m.style.left=(r.left+8)+'px';m.style.top=(r.bottom+6)+'px';m.style.width=Math.max(200,r.width-16)+'px';
 m.hidden=false;btn.classList.add('open');
}
document.addEventListener('mousedown',e=>{const m=$('smenu');if(m&&!m.hidden&&!e.target.closest('#smenu')&&!e.target.closest('#srvMenu')){m.hidden=true;const b=$('srvMenu');if(b)b.classList.remove('open')}});
document.addEventListener('click',async e=>{
 const b=e.target.closest('#smenu [data-sm]');if(!b)return;
 $('smenu').hidden=true;const sb2=$('srvMenu');if(sb2)sb2.classList.remove('open');
 const a=b.dataset.sm,s=curSrv();if(!s)return;
 if(a==='invite')makeInvite();
 else if(a==='settings')openSS(s.id);
 else if(a==='chan'){pendCat=null;pendKind='text';ask('Create a channel','Channel name',createChannel)}
 else if(a==='cat')ask('Create a category','Category name',createCategory);
 else if(a==='copy'){try{await navigator.clipboard.writeText(s.id);toast('Server ID copied.')}catch(err){prompt('Server ID',s.id)}}
 else if(a==='leave'){
  if(!confirm('Leave '+s.name+'? You can only come back with a new invite.'))return;
  const {error}=await sb.from('server_members').delete().eq('server_id',s.id).eq('user_id',S.me.id);
  if(error)return toast(dbErr(error));
  await loadServers();const f=S.servers[0];if(f)openChan(f.id,first(f.id));else{S.sel={s:null,c:null};renderAll()}
  toast('You left '+s.name+'.');
 }
});

/* ---------- server settings ---------- */
const SS={sid:null,tab:'overview',dirty:null,pend:{}};
const SSTABS=[['overview','Overview'],['channels','Channels'],['roles','Roles'],['members','Members'],['invites','Invites'],['danger','Delete server']];
function ssEl(){
 let el=$('ss');if(el)return el;
 el=document.createElement('div');el.id='ss';el.hidden=true;
 el.innerHTML=`<div class="ssw"><nav id="ssnav" aria-label="Server settings"></nav><main id="ssc"></main><button id="ssx" class="ssx" type="button" aria-label="Close settings">✕<small>ESC</small></button></div><div id="ssbar" class="ssbar"><span>Careful, you have unsaved changes!</span><button class="btn g" id="ssrs" type="button">Reset</button><button class="btn p" id="sssv" type="button">Save changes</button></div>`;
 document.body.appendChild(el);
 el.addEventListener('click',ssClick);el.addEventListener('change',ssChange);el.addEventListener('input',ssInput);
 return el;
}
function openSS(sid,tab){
 const s=S.servers.find(x=>x.id===sid);if(!s)return;
 const tabs=SSTABS.filter(([k])=>ssCanTab(k,s));
 if(!tabs.length)return toast('You do not have permission to change server settings.');
 if(!tab||!tabs.some(t=>t[0]===tab))tab=tabs[0][0];
 ssEl();SS.sid=sid;SS.dirty=null;SS.pend={};
 $('ssnav').innerHTML=`<div class="ssh">${esc(s.name)}</div>`+tabs.map(([k,l])=>`<button data-st="${k}" class="${k==='danger'?'dng':''}">${l}</button>`).join('');
 $('ss').hidden=false;document.body.classList.add('ssopen');ssTab(tab||'overview');
}
function closeSS(){if(SS.dirty&&!confirm('You have unsaved changes. Close anyway?'))return;$('ss').hidden=true;document.body.classList.remove('ssopen');$('ssbar').classList.remove('show');SS.dirty=null}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('ss')&&!$('ss').hidden&&!document.querySelector('dialog[open]'))closeSS()});
const ssSrv=()=>S.servers.find(x=>x.id===SS.sid);
async function ssTab(t){
 if(SS.dirty&&t!==SS.tab){$('ssbar').classList.remove('show');$('ssbar').classList.add('shake');setTimeout(()=>$('ssbar').classList.remove('shake'),500);$('ssbar').classList.add('show');return}
 SS.tab=t;[...$('ssnav').querySelectorAll('[data-st]')].forEach(b=>b.classList.toggle('on',b.dataset.st===t));
 const el=$('ssc');el.classList.remove('in');void el.offsetWidth;el.classList.add('in');
 el.innerHTML='<p class="mute">Loading…</p>';
 try{await ({overview:ssOverview,channels:ssChannels,roles:ssRoles,members:ssMembers,invites:ssInvites,danger:ssDanger})[t](el)}
 catch(e){el.innerHTML=`<p class="aerr2">${esc(dbErr(e))}</p>`}
 setTimeout(()=>{if(SS.tab===t)el.classList.remove('in')},800);
}
/* overview */
function ssOverview(el){
 const s=ssSrv();SS.dirty=null;SS.pend={};
 el.innerHTML=`<h2>Server overview</h2>
 <div class="sso"><div class="ssf">
  <div class="ssrow"><button type="button" class="ssicon" id="ssi" aria-label="Change server icon"></button><div><b>Server icon</b><p class="mute small">At least 512×512 works best.</p><div class="row" style="justify-content:flex-start"><button class="btn g bd" data-a="icon" type="button">Upload icon</button><button class="btn g" data-a="noicon" type="button">Remove</button></div></div></div>
  <label for="ssn">Server name</label><input id="ssn" class="asr" maxlength="48" data-f="name">
  <label for="ssd">Description <span class="mute" style="font-weight:400">(shown in the server menu)</span></label><textarea id="ssd" class="asr" maxlength="200" data-f="description" placeholder="What is this server about?"></textarea>
  <label for="sswm">Welcome message <span class="mute" style="font-weight:400">(shown at the top of every channel)</span></label><textarea id="sswm" class="asr" maxlength="400" data-f="welcome_text" placeholder="Welcome! Read #rules first."></textarea>
  <label>Banner</label><div class="row" style="justify-content:flex-start;margin-bottom:12px"><button class="btn g bd" data-a="banner" type="button">Upload banner</button><button class="btn g" data-a="nobanner" type="button">Remove banner image</button></div>
  <div class="two"><div><label for="ssbc">Banner color</label><input type="color" id="ssbc" data-f="banner_color" class="ssclr"></div><div><label for="ssac">Accent color</label><input type="color" id="ssac" data-f="accent_color" class="ssclr"></div></div>
  <h3 class="ssh3">Home page</h3>
  <label class="chk2"><input type="checkbox" id="sshome" data-f="home_enabled"><span>Show a Home page with shortcuts at the top of the channel list</span></label>
  <label for="ssab">About <span class="mute" style="font-weight:400">(shown on the Home page)</span></label><textarea id="ssab" class="asr" maxlength="1000" data-f="about" placeholder="Tell new members what this server is about."></textarea>
  <div class="two"><div><label for="ssrc">Rules channel</label><select id="ssrc" class="asr" data-f="rules_channel"></select></div><div><label for="sshc">“Say hi” channel</label><select id="sshc" class="asr" data-f="hello_channel"></select></div></div>
  <label class="chk2"><input type="checkbox" id="sspub" data-f="is_public"><span>Public server (staff can feature it; members still join with an invite)</span></label>
 </div><div><label>Preview</label><div class="sspv" id="sspv"></div></div></div>
 <input type="file" id="ssfi" accept="image/*" hidden><input type="file" id="ssfb" accept="image/*" hidden>`;
 $('ssn').value=s.name||'';$('ssd').value=s.description||'';$("sswm").value=s.welcome_text||'';
 const tch=(S.chans[s.id]||[]).filter(c=>c.kind!=='voice'),chOpt=v=>'<option value="">None</option>'+tch.map(c=>`<option value="${c.id}" ${v===c.id?'selected':''}># ${esc(c.name)}</option>`).join('');
 $('ssrc').innerHTML=chOpt(s.rules_channel);$('sshc').innerHTML=chOpt(s.hello_channel).replace('>None<','>First text channel<');$('ssab').value=s.about||'';$('sshome').checked=s.home_enabled!==false;
 $('ssbc').value=s.banner_color||'#ff5103';$('ssac').value=s.accent_color||'#ff5103';$('sspub').checked=!!s.is_public;
 $('ssfi').onchange=e=>ssPick(e,'icon');$('ssfb').onchange=e=>ssPick(e,'banner');
 ssPreview();
}
function ssVals(){
 const s=ssSrv(),v=Object.assign({},s);
 document.querySelectorAll('#ssc [data-f]').forEach(i=>{v[i.dataset.f]=i.type==='checkbox'?i.checked:i.value});
 if(SS.pend.iconUrl!==undefined)v.icon_url=SS.pend.iconUrl;
 if(SS.pend.bannerUrl!==undefined)v.banner_url=SS.pend.bannerUrl;
 return v;
}
function ssPreview(){
 const v=ssVals(),pv=$('sspv');if(!pv)return;
 const bn=v.banner_url?cssUrl(v.banner_url):v.banner_color||'#ff5103';
 const ic=v.icon_url?`style="background:${esc(cssUrl(v.icon_url))}"`:'';
 $('ssi').style.background=v.icon_url?cssUrl(v.icon_url):'';$('ssi').textContent=v.icon_url?'':(v.name||'?').split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase();
 pv.innerHTML=`<div class="sspb" style="background:${esc(bn)}"></div><div class="sspi" ${ic}>${v.icon_url?'':esc((v.name||'?').split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase())}</div><div class="sspt"><b>${esc(v.name||'Server')}</b>${v.is_public?'<span class="chip role">Public</span>':''}<p>${esc(v.description||'No description yet.')}</p><div class="sspa" style="background:${esc(v.accent_color||'#ff5103')}"></div><span class="mute small">${(S.members.length&&S.sel.s===v.id)?S.members.length+' members':''}</span></div>`;
}
async function ssPick(e,k){
 const f=e.target.files[0];e.target.value='';if(!f)return;
 if(!f.type.startsWith('image/'))return toast('That file is not an image.');
 if(f.size>25*1048576)return toast('That image is over 25 MB.');
 try{const out=await prepImg(f,k==='icon'?'av':'bn');SS.pend[k]=out;SS.pend[k+'Url']=URL.createObjectURL(out);ssDirty();ssPreview()}
 catch(err){toast(err.message||'Could not read that image.')}
}
function ssDirty(){if(SS.tab!=='overview')return;SS.dirty=true;$('ssbar').classList.add('show')}
function ssInput(e){if(e.target.closest('#ssc [data-f]')){ssDirty();ssPreview()}}
async function ssSaveOverview(){
 const s=ssSrv(),v=ssVals(),btn=$('sssv');
 const up={name:v.name.trim().slice(0,48)||s.name,description:v.description.trim(),welcome_text:v.welcome_text.trim(),banner_color:v.banner_color,accent_color:v.accent_color,is_public:!!v.is_public,about:String(v.about||'').trim().slice(0,1000),rules_channel:v.rules_channel||null,hello_channel:v.hello_channel||null,home_enabled:!!v.home_enabled};
 btn.disabled=true;btn.textContent='Saving…';
 try{
  if(SS.pend.icon)up.icon_url=await upload('avatars',SS.pend.icon);else if(SS.pend.iconUrl===null)up.icon_url=null;
  if(SS.pend.banner)up.banner_url=await upload('banners',SS.pend.banner);else if(SS.pend.bannerUrl===null)up.banner_url=null;
  const {data,error}=await sb.from('servers').update(up).eq('id',s.id).select().single();
  if(error)throw error;
  if('icon_url' in up&&s.icon_url&&s.icon_url!==data.icon_url)dropOld('avatars',s.icon_url);
  if('banner_url' in up&&s.banner_url&&s.banner_url!==data.banner_url)dropOld('banners',s.banner_url);
  Object.assign(s,data);SS.dirty=null;SS.pend={};$('ssbar').classList.remove('show');
  $('ssnav').querySelector('.ssh').textContent=s.name;renderRail();if(S.sel.s===s.id){renderSide();renderMsgs(true)}
  toast('Server saved.');ssOverview($('ssc'));
 }catch(e){toast(dbErr(e))}
 finally{btn.disabled=false;btn.textContent='Save changes'}
}
/* channels */
async function ssChannels(el){
 await loadServers();
 const sid=SS.sid,chs=S.chans[sid]||[],cats=(S.cats[sid]||[]).slice().sort((a,b)=>a.position-b.position);
 const opt=c=>`<option value="">No category</option>`+cats.map(k=>`<option value="${k.id}" ${c.category_id===k.id?'selected':''}>${esc(k.name)}</option>`).join('');
 const row=(c,i,n)=>`<div class="ssi" style="--i:${i}"><span class="ssk">${c.kind==='voice'?'🔊':c.kind==='announcement'?'📢':'#'}</span><input class="asr" value="${esc(c.name)}" data-cn="${c.id}" maxlength="32" aria-label="Channel name">${c.kind==='voice'?`<button type="button" class="vchtg ${c.chat_enabled?'on':''}" data-vchat="${c.id}" aria-pressed="${!!c.chat_enabled}" title="Text chat inside this voice channel">\ud83d\udcac Chat ${c.chat_enabled?'on':'off'}</button>`:`<input class="asr" value="${esc(c.topic||'')}" data-ct="${c.id}" maxlength="200" placeholder="Topic" aria-label="Channel topic">`}<select class="asr" data-cc="${c.id}" aria-label="Category">${opt(c)}</select><span class="ssmv"><button data-mv="${c.id}" data-d="-1" ${i?'':'disabled'} aria-label="Move up">▲</button><button data-mv="${c.id}" data-d="1" ${i<n-1?'':'disabled'} aria-label="Move down">▼</button></span><button class="dng ssdel" data-dc="${c.id}" aria-label="Delete channel">🗑</button></div>`;
 const group=(title,list,cat)=>`<div class="ssg"><div class="ssgh">${cat?`<input class="asr ssgn" value="${esc(cat.name)}" data-kn="${cat.id}" maxlength="32" aria-label="Category name"><span class="ssmv"><button data-km="${cat.id}" data-d="-1" aria-label="Move category up">▲</button><button data-km="${cat.id}" data-d="1" aria-label="Move category down">▼</button></span><button class="dng ssdel" data-dk="${cat.id}" aria-label="Delete category">🗑</button>`:`<b>${title}</b>`}</div>${list.map((c,i)=>row(c,i,list.length)).join('')||'<p class="mute small" style="margin:6px 0 0">No channels here.</p>'}</div>`;
 const loose=chs.filter(c=>!cats.some(k=>k.id===c.category_id));
 el.innerHTML=`<h2>Channels</h2><p class="mute">Changes save as soon as you leave a field. Use the arrows to reorder.</p><div class="row" style="justify-content:flex-start;margin-bottom:14px"><button class="btn p" data-a="newch" type="button">+ Text channel</button><button class="btn g bd" data-a="newvc" type="button">+ Voice channel</button><button class="btn g bd" data-a="newcat" type="button">+ Category</button></div>`+
  group('Without category',loose,null)+cats.map(k=>group('',chs.filter(c=>c.category_id===k.id),k)).join('');
}
async function reorder(table,list,id,d){
 const i=list.findIndex(x=>x.id===id),j=i+d;if(i<0||j<0||j>=list.length)return;
 const a=[...list];[a[i],a[j]]=[a[j],a[i]];
 const ups=a.map((x,k)=>({x,k})).filter(({x,k})=>x.position!==k);
 const rs=await Promise.all(ups.map(({x,k})=>sb.from(table).update({position:k}).eq('id',x.id)));
 const er=rs.find(r=>r.error);if(er)throw er.error;
}
/* roles */
async function ssRoles(el){
 const sid=SS.sid;await Promise.all([loadRoles(sid),S.sel.s===sid?Promise.resolve():Promise.resolve()]);
 const rs=(R.roles[sid]||[]).filter(r=>!r.is_default),mr=R.mr[sid]||{},cnt=id=>Object.values(mr).filter(a=>a.includes(id)).length;
 el.innerHTML=`<h2>Roles</h2><p class="mute">Roles color names in chat and group the member list. Give roles to people in the Members tab. Higher roles show first.</p><button class="btn p" data-a="newrole" type="button" style="margin-bottom:14px">+ Create role</button>`+
 (rs.map((r,i)=>`<div class="ssi role" style="--i:${i}"><input type="color" class="ssclr sm" value="${esc(/^#[0-9a-f]{6}$/i.test(r.color||'')?r.color:'#99a3c7')}" data-rc="${r.id}" aria-label="Role color"><input class="asr" value="${esc(r.name)}" data-rn="${r.id}" maxlength="32" aria-label="Role name"><span class="mute small" style="white-space:nowrap">${cnt(r.id)} member${cnt(r.id)===1?'':'s'}</span><span class="ssmv"><button data-rm="${r.id}" data-d="-1" ${i?'':'disabled'} aria-label="Move up">▲</button><button data-rm="${r.id}" data-d="1" ${i<rs.length-1?'':'disabled'} aria-label="Move down">▼</button></span><button class="dng ssdel" data-rd="${r.id}" aria-label="Delete role">🗑</button></div>`).join('')||'<p class="mute">No roles yet.</p>');
}
/* members */
async function ssMembers(el){
 const sid=SS.sid;
 const [{data,error}]=await Promise.all([sb.from('server_members').select('user_id,nickname').eq('server_id',sid),loadRoles(sid)]);
 if(error)throw error;
 SS.mem=data||[];await ensureP(SS.mem.map(m=>m.user_id));
 el.innerHTML=`<h2>Members</h2><input id="ssmq" class="asr" placeholder="Search members" autocomplete="off"><div id="ssml"></div>`;
 drawSSMembers();
}
function drawSSMembers(){
 const sid=SS.sid,s=ssSrv(),q=(($('ssmq')||{}).value||'').toLowerCase(),rs=(R.roles[sid]||[]).filter(r=>!r.is_default),mr=R.mr[sid]||{};
 const list=SS.mem.filter(m=>{const p=P[m.user_id]||{};return !q||(nm(p)+' '+(p.username||'')+' '+(m.nickname||'')).toLowerCase().includes(q)});
 $('ssml').innerHTML=list.map((m,i)=>{const p=P[m.user_id]||{},mine=mr[m.user_id]||[],isOwner=m.user_id===s.owner_id;
  return `<div class="ssi smem" style="--i:${Math.min(i,20)}"><div class="ssmh">${av(p,'s')}<div style="min-width:0"><b>${esc(nm(p))}</b>${isOwner?' <span title="Owner">👑</span>':''}<div class="mute small">@${esc(p.username||'')}</div></div></div><input class="asr" value="${esc(m.nickname||'')}" data-nk="${m.user_id}" maxlength="32" placeholder="Nickname" aria-label="Nickname"><div class="ssroles">${rs.map(r=>`<button class="rchip ${mine.includes(r.id)?'on':''}" data-gr="${r.id}" data-u="${m.user_id}" style="--rc:${esc(/^#[0-9a-f]{6}$/i.test(r.color||'')?r.color:'#99a3c7')}">${esc(r.name)}</button>`).join('')||'<span class="mute small">No roles</span>'}</div>${isOwner||m.user_id===S.me.id?'':`<button class="dng ssdel" data-kick="${m.user_id}" title="Kick" aria-label="Kick ${esc(nm(p))}">Kick</button>`}</div>`}).join('')||'<p class="mute">No members found.</p>';
}
/* invites */
async function ssInvites(el){
 const {data,error}=await sb.from('invites').select('*').eq('server_id',SS.sid).order('created_at',{ascending:false});
 if(error)throw error;
 await ensureP((data||[]).map(i=>i.created_by));
 el.innerHTML=`<h2>Invites</h2><button class="btn p" data-a="newinv" type="button" style="margin-bottom:14px">+ Create invite</button>`+((data||[]).map((v,i)=>`<div class="ssi" style="--i:${i}"><code class="invc">${esc(v.code)}</code><span class="mute small" style="flex:1">by @${esc((P[v.created_by]||{}).username||'?')}${v.created_at?' · '+fdate(v.created_at):''}${v.uses!=null?' · '+v.uses+' uses':''}</span><button class="btn g bd" data-cp="${esc(v.code)}" type="button">Copy</button><button class="dng ssdel" data-ri="${esc(v.code)}" aria-label="Revoke invite">Revoke</button></div>`).join('')||'<p class="mute">No invites yet.</p>');
}
/* danger */
function ssDanger(el){
 const s=ssSrv();
 el.innerHTML=`<h2>Delete server</h2><div class="dz"><p>Deleting <b>${esc(s.name)}</b> removes all of its channels, messages, roles and invites for everyone. This cannot be undone.</p><label for="ssdn">Type the server name to confirm</label><input id="ssdn" class="asr" autocomplete="off"><button class="btn dbtn" data-a="delsrv" type="button">Delete server</button></div>`;
}
async function ssChange(e){
 const t=e.target,d=t.dataset,sid=SS.sid;
 let q=null,msg='Saved.';
 if(d.cn)q=sb.from('channels').update({name:t.value.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,32)||'channel'}).eq('id',d.cn);
 else if(d.ct)q=sb.from('channels').update({topic:t.value.trim().slice(0,200)}).eq('id',d.ct);
 else if(d.cc)q=sb.from('channels').update({category_id:t.value||null}).eq('id',d.cc);
 else if(d.kn)q=sb.from('categories').update({name:t.value.trim().slice(0,32)||'category'}).eq('id',d.kn);
 else if(d.rn)q=sb.from('roles').update({name:t.value.trim().slice(0,32)||'role'}).eq('id',d.rn);
 else if(d.rc)q=sb.from('roles').update({color:t.value}).eq('id',d.rc);
 else if(d.nk)q=sb.from('server_members').update({nickname:t.value.trim().slice(0,32)||null}).eq('server_id',sid).eq('user_id',d.nk);
 else if(t.id==='ssmq')return;
 if(!q)return;
 t.classList.add('saving');
 const {error}=await q;t.classList.remove('saving');
 if(error)return toast(dbErr(error));
 t.classList.add('saved');setTimeout(()=>t.classList.remove('saved'),900);
 if(d.cn||d.ct||d.cc||d.kn){await loadServers();if(S.sel.s===sid)renderSide();if(d.cc)ssChannels($('ssc'))}
 if(d.rn||d.rc){await loadRoles(sid);if(S.sel.s===sid){renderMem();renderMsgs(true)}}
 if(d.nk){const m=SS.mem.find(x=>x.user_id===d.nk);if(m)m.nickname=t.value.trim()||null;if(S.sel.s===sid)loadMembers()}
 toast(msg);
}
async function ssClick(e){
 if(e.target.id==='ssx')return closeSS();
 const nb=e.target.closest('#ssnav [data-st]');if(nb)return ssTab(nb.dataset.st);
 if(e.target.id==='ssrs'){SS.dirty=null;$('ssbar').classList.remove('show');return ssOverview($('ssc'))}
 if(e.target.id==='sssv')return ssSaveOverview();
 if(e.target.id==='ssi')return $('ssfi').click();
 const b=e.target.closest('button');if(!b||!b.closest('#ssc'))return;
 const d=b.dataset,sid=SS.sid;
 try{
  if(d.a==='icon')return $('ssfi').click();
  if(d.a==='banner')return $('ssfb').click();
  if(d.a==='noicon'){SS.pend.icon=null;SS.pend.iconUrl=null;ssDirty();return ssPreview()}
  if(d.a==='nobanner'){SS.pend.banner=null;SS.pend.bannerUrl=null;ssDirty();return ssPreview()}
  if(d.a==='newch'||d.a==='newvc'){const n=prompt(d.a==='newvc'?'Voice channel name':'Channel name');if(!n)return;const {error}=await sb.from('channels').insert({server_id:sid,name:n.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,32)||'new-channel',kind:d.a==='newvc'?'voice':'text',chat_enabled:d.a==='newvc',position:(S.chans[sid]||[]).length});if(error)throw error;await loadServers();if(S.sel.s===sid)renderSide();return ssChannels($('ssc'))}
  if(d.a==='newcat'){const n=prompt('Category name');if(!n)return;const cats=S.cats[sid]||[];const {error}=await sb.from('categories').insert({server_id:sid,name:n.slice(0,32),position:cats.length?Math.max(...cats.map(k=>k.position))+1:0});if(error)throw error;await loadServers();if(S.sel.s===sid)renderSide();return ssChannels($('ssc'))}
  if(d.vchat){const c=(S.chans[sid]||[]).find(x=>x.id===d.vchat);const {error}=await sb.from('channels').update({chat_enabled:!c.chat_enabled}).eq('id',c.id);if(error)throw error;await loadServers();if(S.sel.s===sid){renderSide();renderMsgs(true)}toast(c.chat_enabled?'Chat turned off for this voice channel.':'Chat turned on for this voice channel.');return ssChannels($('ssc'))}
  if(d.mv){const c=(S.chans[sid]||[]).find(x=>x.id===d.mv),cats=S.cats[sid]||[];const grp=(S.chans[sid]||[]).filter(x=>cats.some(k=>k.id===c.category_id)?x.category_id===c.category_id:!cats.some(k=>k.id===x.category_id));await reorder('channels',grp,d.mv,+d.d);await loadServers();if(S.sel.s===sid)renderSide();return ssChannels($('ssc'))}
  if(d.km){const cats=(S.cats[sid]||[]).slice().sort((a,b)=>a.position-b.position);await reorder('categories',cats,d.km,+d.d);await loadServers();if(S.sel.s===sid)renderSide();return ssChannels($('ssc'))}
  if(d.dc){const c=(S.chans[sid]||[]).find(x=>x.id===d.dc);if(!confirm('Delete #'+c.name+' and all of its messages?'))return;const {error}=await sb.from('channels').delete().eq('id',d.dc);if(error)throw error;await loadServers();if(S.sel.c===d.dc)openChan(sid,first(sid));else if(S.sel.s===sid)renderSide();toast('Channel deleted.');return ssChannels($('ssc'))}
  if(d.dk){if(!confirm('Delete this category? Its channels are kept and moved out of it.'))return;await sb.from('channels').update({category_id:null}).eq('category_id',d.dk);const {error}=await sb.from('categories').delete().eq('id',d.dk);if(error)throw error;await loadServers();if(S.sel.s===sid)renderSide();return ssChannels($('ssc'))}
  if(d.a==='newrole'){const rs=(R.roles[sid]||[]).filter(r=>!r.is_default);const {error}=await sb.from('roles').insert({server_id:sid,name:'new role',color:'#ff5103',position:rs.length?Math.max(...rs.map(r=>r.position||0))+1:1,permissions:[]});if(error)throw error;return ssRoles($('ssc'))}
  if(d.rm){const rs=(R.roles[sid]||[]).filter(r=>!r.is_default).sort((a,b)=>b.position-a.position);const i=rs.findIndex(r=>r.id===d.rm),j=i+(+d.d);if(j<0||j>=rs.length)return;[rs[i],rs[j]]=[rs[j],rs[i]];const n=rs.length;const res=await Promise.all(rs.map((r,k)=>r.position===n-k?null:sb.from('roles').update({position:n-k}).eq('id',r.id)).filter(Boolean));const er=res.find(r=>r.error);if(er)throw er.error;await ssRoles($('ssc'));if(S.sel.s===sid)renderMem();return}
  if(d.rd){if(!confirm('Delete this role? Members keep their other roles.'))return;const {error}=await sb.from('roles').delete().eq('id',d.rd);if(error)throw error;await ssRoles($('ssc'));if(S.sel.s===sid){renderMem();renderMsgs(true)}return}
  if(d.gr){const has=((R.mr[sid]||{})[d.u]||[]).includes(d.gr);const {error}=has?await sb.from('member_roles').delete().match({role_id:d.gr,user_id:d.u}):await sb.from('member_roles').insert({server_id:sid,role_id:d.gr,user_id:d.u});if(error)throw error;b.classList.toggle('on',!has);b.classList.add('pop');await loadRoles(sid);if(S.sel.s===sid){renderMem();renderMsgs(true)}return}
  if(d.kick){const p=P[d.kick]||{};if(!confirm('Kick @'+(p.username||'this member')+' from the server? They can come back with an invite.'))return;const {error}=await sb.from('server_members').delete().eq('server_id',sid).eq('user_id',d.kick);if(error)throw error;SS.mem=SS.mem.filter(m=>m.user_id!==d.kick);drawSSMembers();if(S.sel.s===sid)loadMembers();return toast('Member kicked.')}
  if(d.a==='newinv'){const {data,error}=await sb.from('invites').insert({server_id:sid,created_by:S.me.id}).select().single();if(error)throw error;try{await navigator.clipboard.writeText(data.code);toast('Invite '+data.code+' created and copied.')}catch(err){toast('Invite '+data.code+' created.')}return ssInvites($('ssc'))}
  if(d.cp){try{await navigator.clipboard.writeText(d.cp);toast('Copied.')}catch(err){prompt('Invite code',d.cp)}return}
  if(d.ri){if(!confirm('Revoke invite '+d.ri+'? It stops working right away.'))return;const {error}=await sb.from('invites').delete().eq('server_id',sid).eq('code',d.ri);if(error)throw error;return ssInvites($('ssc'))}
  if(d.a==='delsrv'){const s=ssSrv();if($('ssdn').value!==s.name)return toast('Type the exact server name to confirm.');const {error}=await sb.from('servers').delete().eq('id',sid);if(error)throw error;SS.dirty=null;closeSS();await loadServers();const f=S.servers[0];if(f)openChan(f.id,first(f.id));else{S.sel={s:null,c:null};renderAll()}return toast('Server deleted.')}
 }catch(err){toast(dbErr(err))}
}
document.addEventListener('input',e=>{if(e.target.id==='ssmq')drawSSMembers()});

/* =====================================================================
   Kinetix Mods: client-side plugins, like Vencord. They only change
   your own Kinetix, never what other people see.
   ===================================================================== */
const MODK='kx_mods',QCSSK='kx_qcss';
let MODST={};try{MODST=JSON.parse(localStorage.getItem(MODK)||'{}')}catch(e){}
const segs=(h,fn)=>{let d=0;return h.split(/(<[^>]+>)/).map(p=>{if(p[0]==='<'){if(/^<(a|code|pre)\b/i.test(p))d++;else if(/^<\/(a|code|pre)>/i.test(p))d=Math.max(0,d-1);return p}return d?p:fn(p)}).join('')};
const SHORT={smile:'😄',joy:'😂',sob:'😭',heart:'❤️',fire:'🔥',thumbsup:'👍','+1':'👍',thumbsdown:'👎',eyes:'👀',skull:'💀',tada:'🎉',party:'🥳',wave:'👋',clap:'👏',pray:'🙏',sunglasses:'😎',thinking:'🤔',cry:'😢',angry:'😡',star:'⭐',sparkles:'✨',rocket:'🚀',100:'💯',check:'✅',x:'❌',ok:'👌',muscle:'💪',poop:'💩',ghost:'👻',crown:'👑',game:'🎮',music:'🎵',pizza:'🍕',cat:'🐱',dog:'🐶',moon:'🌙',sun:'☀️',rainbow:'🌈',zap:'⚡',wink:'😉',heart_eyes:'😍',shrug:'🤷',facepalm:'🤦',nerd:'🤓',clown:'🤡',salute:'🫡'};
const MODS=[
 {id:'markdown',name:'Markdown',cat:'Chat',def:true,desc:'**bold**, *italic*, __underline__, ~~strike~~, > quotes, `code` and ```code blocks``` with a copy button.',
  fmt:h=>{const keep=[],k=x=>'\u0001'+(keep.push(x)-1)+'\u0001';
   h=h.replace(/```(?:[a-z0-9+#-]{1,12}\n)?([\s\S]+?)```/gi,(_,c)=>k(`<pre class="cb"><button class="cpy" data-copy type="button">Copy</button><code>${c.replace(/^\n/,'')}</code></pre>`));
   h=h.replace(/`([^`\n]+)`/g,(_,c)=>k(`<code class="ic">${c}</code>`));
   h=h.replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/__(.+?)__/g,'<u>$1</u>').replace(/~~(.+?)~~/g,'<s>$1</s>').replace(/(^|[^*\w])\*(?!\s)([^*\n]+?)\*(?!\w)/g,'$1<i>$2</i>').replace(/(^|\n)&gt; ?([^\n]*)\n?/g,'$1<span class="bq">$2</span>');
   return h.replace(/\u0001(\d+)\u0001/g,(_,i)=>keep[+i])}},
 {id:'spoilers',name:'Spoilers',cat:'Chat',def:true,desc:'Hide text with ||double bars||. Click to reveal it.',fmt:h=>segs(h,x=>x.replace(/\|\|(.+?)\|\|/g,'<span class="spoil" tabindex="0" role="button" aria-label="Spoiler, click to reveal">$1</span>'))},
 {id:'links',name:'Clickable links',cat:'Chat',def:true,desc:'Turns web addresses in messages into links that open in a new tab.',fmt:h=>segs(h,x=>x.replace(/\bhttps?:\/\/[^\s<]+[^\s<.,:;!?)\]]/g,u=>`<a href="${u}" target="_blank" rel="noopener noreferrer nofollow">${u}</a>`))},
 {id:'images',name:'Image previews',cat:'Chat',def:false,desc:'Shows a preview under links to images (png, jpg, gif, webp). Images load from the linked site.',post:h=>h.replace(/<a href="([^"]+\.(?:png|jpe?g|gif|webp)(?:\?[^"]*)?)"[^>]*>[^<]*<\/a>/gi,(a,u)=>a+`<a href="${u}" target="_blank" rel="noopener noreferrer nofollow" class="embw"><img class="emb" src="${u}" loading="lazy" alt="Image preview" referrerpolicy="no-referrer"></a>`)},
 {id:'bigemoji',name:'Big emoji',cat:'Chat',def:true,desc:'Messages with only a few emoji are shown large.',post:(h,t)=>{const s=t.trim();return (s&&s.length<=40&&/^(?:\p{Extended_Pictographic}|\p{Emoji_Component}|‍|️|\s)+$/u.test(s)&&/\p{Extended_Pictographic}/u.test(s))?`<span class="bigem">${h}</span>`:h}},
 {id:'shortcodes',name:'Emoji shortcodes',cat:'Chat',def:true,desc:'Type :fire:, :skull:, :tada: and more; they turn into emoji when you send.',send:t=>t.replace(/:([a-z0-9_+]+):/gi,(m,k)=>SHORT[k.toLowerCase()]||m)},
 {id:'quote',name:'Double-click to quote',cat:'Chat',def:false,desc:'Double-click a message to quote it in your reply.'},
 {id:'charcount',name:'Character counter',cat:'Chat',def:false,desc:'Shows how many characters you have typed out of 4000.'},
 {id:'confetti',name:'Confetti',cat:'Fun',def:false,desc:'Sending a message with 🎉 or "gg" shoots confetti across your screen.'},
 {id:'typesound',name:'Keyboard sounds',cat:'Fun',def:false,desc:'Soft click sounds while you type.'},
 {id:'rainbow',name:'Rainbow mentions',cat:'Fun',def:false,desc:'@mentions shimmer in rainbow colors.',css:true},
 {id:'lava',name:'Lava lamp',cat:'Look',def:false,desc:'Slowly moving colors behind the chat.',css:true},
 {id:'hideav',name:'Hide avatars',cat:'Look',def:false,desc:'Hides profile pictures in chat for a cleaner look.',css:true},
 {id:'focus',name:'Focus mode',cat:'Look',def:false,desc:'Hides the member list and dims everything except the chat.',css:true},
 {id:'nightshift',name:'Night shift',cat:'Look',def:false,desc:'Warmer colors that are easier on your eyes at night.',css:true},
 {id:'clock24',name:'24-hour clock',cat:'Utility',def:false,desc:'Shows times as 21:30 instead of 9:30 PM.'},
 {id:'titlecount',name:'Unread count in tab',cat:'Utility',def:false,desc:'Shows your unread count in the browser tab title, like (3) Kinetix.'},
 {id:'notify',name:'Desktop notifications',cat:'Utility',def:false,desc:'Pops up a notification for direct messages and @mentions while Kinetix is in the background. Do not disturb turns them off.',
  start:()=>{if('Notification' in window&&Notification.permission==='default')Notification.requestPermission()}}
];
function kxOn(id){const m=MODS.find(x=>x.id===id);if(!m)return false;return id in MODST?!!MODST[id]:!!m.def}
const activeMods=()=>MODS.filter(m=>kxOn(m.id));
function kxFmt(t){
 let h=esc(String(t==null?'':t).replace(/\u0001/g,''));
 const am=activeMods();
 for(const m of am)if(m.fmt)h=m.fmt(h,t);
 const rk=[];h=roleMentions(h,rk);
 h=segs(h,x=>x.replace(/@(\w+)/g,'<span class="mention">$&</span>'));
 h=h.replace(/\u0002(\d+)\u0002/g,(_,i)=>rk[+i]);
 for(const m of am)if(m.post)h=m.post(h,t);
 return h;
}
function kxSend(t){t=eggSend(t);for(const m of activeMods())if(m.send)t=m.send(t);return t}
function kxSent(t){if(kxOn('confetti')&&/🎉|\bgg\b/i.test(t))confetti()}
async function kxIncoming(r,kind){
 try{
  if(!kxOn('notify')||!S.me||r.user_id===S.me.id||dnd()||!('Notification' in window)||Notification.permission!=='granted')return;
  const here=kind==='dm'?(S.home&&S.dmSel===r.conversation_id):(r.channel_id===S.sel.c);
  if(here&&!document.hidden)return;
  if(kind==='msg'){
   const re=new RegExp('@'+S.me.username.replace(/\W/g,'\\$&')+'\\b','i');if(!re.test(r.content))return;
   if(!Object.values(S.chans).some(cs=>cs.some(c=>c.id===r.channel_id)))return;
  }
  await ensureP([r.user_id]);const p=P[r.user_id]||{};
  const n=new Notification((kind==='dm'?'':'Mention from ')+nm(p),{body:String(r.content).slice(0,140),icon:p.avatar_url||undefined,tag:'kx-'+r.id});
  n.onclick=()=>{window.focus();if(kind==='dm')openDM(r.conversation_id);else{const sid=Object.keys(S.chans).find(k=>S.chans[k].some(c=>c.id===r.channel_id));if(sid)openChan(sid,r.channel_id)}n.close()};
 }catch(e){}
}
function kxAfterRail(){
 markNew([...$('rail').querySelectorAll('.srv')],SEEN.rail,e=>e.dataset.s||e.id);
 if(!kxOn('titlecount')){if(document.title!=='Kinetix')document.title='Kinetix';return}
 const n=Object.values(S.unread||{}).reduce((a,b)=>a+(b||0),0)+(S.dmUnread||0)+((S.fr&&S.fr.inc.length)||0);
 document.title=(n?'('+n+') ':'')+'Kinetix';
}
function applyMods(){
 MODS.forEach(m=>{if(m.css)document.body.classList.toggle('mod-'+m.id,kxOn(m.id))});
 let st=$('kxqcss');if(!st){st=document.createElement('style');st.id='kxqcss';document.head.appendChild(st)}
 try{st.textContent=localStorage.getItem(QCSSK)||''}catch(e){}
 const cc=$('ccount');if(cc)cc.hidden=!kxOn('charcount')||!$('inp').value;
}
function setMod(id,on){
 const m=MODS.find(x=>x.id===id);if(!m)return;
 MODST[id]=on;try{localStorage.setItem(MODK,JSON.stringify(MODST))}catch(e){}
 if(on&&m.start)m.start();if(!on&&m.stop)m.stop();
 applyMods();if(S.me){renderMsgs(true);renderRail()}
}
/* mod behaviours */
$('inp').addEventListener('input',()=>{const cc=$('ccount'),n=$('inp').value.length;if(!cc)return;cc.hidden=!kxOn('charcount')||!n;cc.textContent=n+'/4000';cc.classList.toggle('over',n>4000)});
let kbCtx=null;
$('inp').addEventListener('keydown',e=>{
 if(!kxOn('typesound')||e.key.length>1&&e.key!=='Backspace'&&e.key!=='Enter')return;
 try{kbCtx=kbCtx||new (window.AudioContext||window.webkitAudioContext)();const c=kbCtx,o=c.createOscillator(),g=c.createGain(),t=c.currentTime;o.type='square';o.frequency.value=e.key==='Enter'?220:1800+Math.random()*600;g.gain.setValueAtTime(.025,t);g.gain.exponentialRampToValueAtTime(.0001,t+.04);o.connect(g);g.connect(c.destination);o.start(t);o.stop(t+.05)}catch(err){}
});
$('msgs').addEventListener('dblclick',e=>{
 if(!kxOn('quote'))return;const el=e.target.closest('.m');if(!el)return;
 const list=S.home?S.dmMsgs:S.msgs,m=list.find(x=>String(x.id)===el.dataset.mid);if(!m)return;
 const p=P[m.user_id]||{},q=String(m.content).split('\n').map(l=>'> '+l).join('\n');
 const i=$('inp');i.value=q+'\n@'+(p.username||'')+' '+i.value;window.getSelection&&window.getSelection().removeAllRanges();i.focus();growInp();
});
document.addEventListener('click',async e=>{
 const sp=e.target.closest('.spoil');if(sp){sp.classList.add('show');return}
 const cp=e.target.closest('[data-copy]');if(cp){const c=cp.parentElement.querySelector('code');try{await navigator.clipboard.writeText(c.textContent);cp.textContent='Copied!';setTimeout(()=>cp.textContent='Copy',1200)}catch(err){}}
});
function confetti(){
 if(prefs.rm||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const cv=document.createElement('canvas');cv.className='confetti';document.body.appendChild(cv);
 const W=cv.width=innerWidth,H=cv.height=innerHeight,ctx=cv.getContext('2d'),cols=['#ff5103','#ffb800','#3ccf7a','#3d63ff','#d6409f','#22d3ee'];
 const ps=Array.from({length:140},()=>({x:W/2+(Math.random()-.5)*200,y:H*.75,vx:(Math.random()-.5)*16,vy:-Math.random()*18-8,r:Math.random()*6+4,c:cols[Math.random()*cols.length|0],a:Math.random()*6,va:(Math.random()-.5)*.3}));
 let f=0;(function tick(){ctx.clearRect(0,0,W,H);ps.forEach(p=>{p.vy+=.45;p.vx*=.99;p.x+=p.vx;p.y+=p.vy;p.a+=p.va;ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.a);ctx.fillStyle=p.c;ctx.fillRect(-p.r/2,-p.r/4,p.r,p.r/2);ctx.restore()});if(++f<150)requestAnimationFrame(tick);else cv.remove()})();
}
/* mods dialog */
function modsEl(){
 let d=$('mdlg');if(d)return d;
 d=document.createElement('div');d.id='mdlg';
 d.innerHTML=`<div class="mdh"><div><h3>🧩 Kinetix Mods</h3><p class="mute small" style="margin:0">Plugins that change how Kinetix looks and works for you. Nobody else sees your mods.</p></div><button class="ico" id="mdx" aria-label="Close">✕</button></div>
 <div class="mdt"><input id="mdq" class="asr" placeholder="Search mods" autocomplete="off"><div class="seg" id="mdc"></div></div>
 <div class="mdg" id="mdg"></div>
 <details class="qcss"><summary><b>QuickCSS</b> <span class="mute small">Write your own CSS to restyle Kinetix. Applies instantly.</span></summary><textarea id="mdcss" class="asr mono" spellcheck="false" placeholder=".m .tx { font-size: 16px; }"></textarea><div class="row"><button class="btn g" id="mdcr" type="button">Clear</button></div></details>
 <p class="mute small" style="margin:12px 0 0">Mods are built in and checked by the Kinetix team. Never paste code someone sends you into your browser to "unlock" things; that is how accounts get stolen.</p>`;
 d.addEventListener('click',e=>{
  if(e.target.id==='mdx')return closeSettings();
  const t=e.target.closest('[data-mod]');if(t){const on=!kxOn(t.dataset.mod);setMod(t.dataset.mod,on);t.setAttribute('aria-checked',on);t.closest('.mdcard').classList.toggle('on',on);return}
  const c=e.target.closest('[data-mc]');if(c){MDV.cat=c.dataset.mc;drawMods()}
  if(e.target.id==='mdcr'){$('mdcss').value='';try{localStorage.removeItem(QCSSK)}catch(err){}applyMods()}
 });
 d.querySelector('#mdq').addEventListener('input',e=>{MDV.q=e.target.value.toLowerCase();drawMods()});
 d.querySelector('#mdcss').addEventListener('input',debounce(e=>{try{localStorage.setItem(QCSSK,e.target.value)}catch(err){}applyMods()},250));
 return d;
}
const MDV={cat:'All',q:''};
function drawMods(){
 const cats=['All',...new Set(MODS.map(m=>m.cat))];
 $('mdc').innerHTML=cats.map(c=>`<button type="button" data-mc="${c}" class="${MDV.cat===c?'on':''}">${c}</button>`).join('');
 const list=MODS.filter(m=>(MDV.cat==='All'||m.cat===MDV.cat)&&(!MDV.q||(m.name+' '+m.desc).toLowerCase().includes(MDV.q)));
 $('mdg').innerHTML=list.map((m,i)=>{const on=kxOn(m.id);return `<div class="mdcard ${on?'on':''}" style="--i:${i}"><div class="mdct"><b>${esc(m.name)}</b><button type="button" class="sw2" role="switch" aria-checked="${on}" data-mod="${m.id}" aria-label="${esc(m.name)}"><i></i></button></div><p>${esc(m.desc)}</p><span class="mdcat">${m.cat}</span></div>`}).join('')||'<p class="mute">No mods match your search.</p>';
}
function openMods(){openSettings('mods')}
function showModsPane(host){const d=modsEl();if(d.parentNode!==host)host.appendChild(d);d.classList.add('in');setTimeout(()=>d.classList.remove('in'),900);drawMods();try{$('mdcss').value=localStorage.getItem(QCSSK)||''}catch(e){}}
applyMods();
MODS.forEach(m=>{if(kxOn(m.id)&&m.start&&m.id!=='notify')m.start()});

/* ---------- small UI extras ---------- */
$('sendBtn').onclick=()=>{sendText();$('inp').focus()};
$('adlg').querySelector('.row').insertAdjacentHTML('afterbegin','<button class="btn g" id="sopm" type="button" style="margin-right:auto">🧩 Kinetix Mods</button>');
$('sopm').onclick=()=>{$('adlg').close();openMods()};
