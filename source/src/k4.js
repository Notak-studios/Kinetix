/* =====================================================================
   Kinetix 4: server Home page, role options, chat in voice channels,
   message edit/delete and the Message Logger mod
   ===================================================================== */

/* ---------- permissions (display only; the database enforces them) ---------- */
function myPerms(sid=S.sel.s){
 const s=S.servers.find(x=>x.id===sid);if(!s||!S.me)return new Set();
 if(s.owner_id===S.me.id)return new Set(['*']);
 const mine=(R.mr[sid]||{})[S.me.id]||[],p=new Set();
 (R.roles[sid]||[]).forEach(r=>{if(r.is_default||mine.includes(r.id))(r.permissions||[]).forEach(x=>p.add(x))});
 if(p.has('administrator'))p.add('*');
 return p;
}
const kxCan=(perm,sid)=>{const p=myPerms(sid);return p.has('*')||p.has(perm)};
function ssCanTab(k,s){
 if(s.owner_id===S.me.id)return true;
 const c=x=>kxCan(x,s.id);
 return ({overview:c('manage_server'),channels:c('manage_channels'),roles:c('manage_roles'),members:c('manage_roles')||c('kick_members')||c('manage_nicknames'),invites:c('create_invites')||c('manage_server'),danger:false})[k]||false;
}

/* ---------- role looks: gradient names, icons, role mentions ---------- */
const okColor=c=>/^#[0-9a-f]{6}$/i.test(c||'')&&!NOCOL.includes(String(c).toLowerCase());
const colorRole=uid=>userRoles(uid).find(r=>okColor(r.color))||null;
function roleNameStyle(r){if(!r||!okColor(r.color))return '';return r.color2&&okColor(r.color2)?`background:linear-gradient(90deg,${r.color},${r.color2});-webkit-background-clip:text;background-clip:text;color:transparent`:`color:${r.color}`}
function nameStyle(uid,fb){if(S.home)return fb?`color:${esc(fb)}`:'';const r=colorRole(uid);return r?roleNameStyle(r):(fb&&/^#[0-9a-f]{3,8}$/i.test(fb)?`color:${fb}`:'')}
function roleIcon(uid){if(S.home)return '';const r=userRoles(uid).find(x=>x.icon);return r?`<span class="ricon" title="${esc(r.name)}">${esc(r.icon)}</span>`:''}
const reEsc=t=>t.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
function mentionRoles(){if(S.home||!S.sel.s)return [];return (R.roles[S.sel.s]||[]).filter(r=>!r.is_default&&r.mentionable!==false&&r.name).sort((a,b)=>b.name.length-a.name.length)}
function roleMentions(h,rk){
 const rs=mentionRoles();if(!rs.length)return h;
 return segs(h,x=>{rs.forEach(r=>{x=x.replace(new RegExp('@'+reEsc(esc(r.name))+'(?![\\w])','gi'),()=>'\u0002'+(rk.push(`<span class="mention role" style="--rc:${okColor(r.color)?r.color:'#ff5103'}">@${r.icon?esc(r.icon)+' ':''}${esc(r.name)}</span>`)-1)+'\u0002')});return x});
}
function mentionsMyRole(t){
 if(!t||S.home||!S.me)return false;
 const mine=userRoles(S.me.id).filter(r=>r.mentionable!==false);
 return mine.some(r=>new RegExp('@'+reEsc(r.name)+'(?![\\w])','i').test(t));
}

/* ---------- server Home page ---------- */
const HOME={act:{},actAt:{},seen:new Set()};
function openServer(sid,joined){
 const s=S.servers.find(x=>x.id===sid);if(!s)return;
 const last=S.lastCh&&S.lastCh[sid];
 if(!joined&&last&&(S.chans[sid]||[]).some(c=>c.id===last))return openChan(sid,last);
 if(s.home_enabled!==false)return openSHome(sid);
 return openChan(sid,first(sid));
}
function openSHome(sid){loadActivity(sid);return openChan(sid,null,true)}
async function loadActivity(sid,force){
 if(!force&&HOME.actAt[sid]&&Date.now()-HOME.actAt[sid]<30000)return;
 HOME.actAt[sid]=Date.now();
 const {data,error}=await sb.rpc('channel_activity',{p_sid:sid});if(error)return;
 const m={};(data||[]).forEach(r=>{m[r.channel_id]=r.last_at});HOME.act[sid]=m;
 if(S.shome&&S.sel.s===sid)renderMsgs(true);
}
function homeRoute(){
 const on=!!(S.shome&&!S.home&&curSrv()&&curSrv().home_enabled!==false);
 document.querySelector('.main').classList.toggle('shmode',on);
 let el=$('shome');
 if(!el){if(!on)return false;el=document.createElement('div');el.id='shome';el.className='shome';$('msgs').parentNode.insertBefore(el,$('msgs'));el.addEventListener('click',homeClick)}
 el.hidden=!on;if(!on)return false;
 const s=curSrv();$('chn').textContent='🏠 Home';$('cht').textContent=s.name;$('inp').disabled=true;
 renderSHome(s,el);return true;
}
const agoShort=t=>{const s=(Date.now()-new Date(t))/1000;return s<300?'now':s<3600?Math.floor(s/60)+'m ago':s<86400?Math.floor(s/3600)+'h ago':Math.floor(s/86400)+'d ago'};
const initials=n=>esc((n||'?').split(/\s+/).map(w=>w[0]).join('').slice(0,2).toUpperCase());
function renderSHome(s,el){
 const anim=!HOME.seen.has(s.id);HOME.seen.add(s.id);
 const keep=el.scrollTop,chs=S.chans[s.id]||[],act=HOME.act[s.id]||{};
 const members=S.members.length,online=S.members.filter(m=>liveStatus(m.user_id)!=='offline').length;
 const bn=s.banner_url?cssUrl(s.banner_url):'';
 const rules=s.rules_channel&&chs.find(c=>c.id===s.rules_channel),hello=chs.find(c=>c.id===s.hello_channel)||chs.find(c=>c.kind!=='voice');
 const vcs=chs.filter(c=>c.kind==='voice'),live=vcs.filter(c=>(OCC[c.id]||[]).length);
 const txt=chs.filter(c=>c.kind!=='voice'&&c.id!==s.rules_channel);
 const picks=(R.roles[s.id]||[]).filter(r=>r.self_assign&&!r.is_default).sort((a,b)=>b.position-a.position),mine=(R.mr[s.id]||{})[S.me.id]||[];
 const mng=SSTABS.some(([k])=>ssCanTab(k,s)&&k!=='invites');
 el.innerHTML=`<div class="shw ${anim?'anim':''}" style="--sac:${esc(s.accent_color||'#ff5103')};--sbc:${esc(s.banner_color||s.accent_color||'#ff5103')}">
 <div class="shban ${bn?'img':''}" ${bn?`style="background-image:${esc(bn)}"`:''}></div>
 <div class="shhead">
  <div class="shicon" ${s.icon_url?`style="background-image:${esc(cssUrl(s.icon_url))}"`:''}>${s.icon_url?'':initials(s.name)}</div>
  <h1>${esc(s.name)}</h1>
  ${s.description?`<p class="shdesc">${esc(s.description)}</p>`:''}
  <div class="shstats"><span><b>${members.toLocaleString()}</b> member${members===1?'':'s'}</span><span><i class="dotg"></i><b>${online.toLocaleString()}</b> online</span>${live.length?`<span><i class="dotv"></i><b>${live.reduce((a,c)=>a+(OCC[c.id]||[]).length,0)}</b> in voice</span>`:''}</div>
  ${s.welcome_text?`<div class="shwel">${fmt(s.welcome_text)}</div>`:''}
  <div class="shbtns">${rules?`<button class="btn p" data-hgo="${rules.id}" type="button">📖 Read the rules</button>`:''}${hello?`<button class="btn ${rules?'g bd':'p'}" data-hhi="${hello.id}" type="button">👋 Say hi</button>`:''}<button class="btn g bd" data-hinv="1" type="button">🔗 Invite people</button>${mng?`<button class="btn g" data-hedit="1" type="button">✏️ Edit Home</button>`:''}</div>
 </div>
 ${s.about?`<section class="shcard"><h4>About</h4><div class="shabout">${fmt(s.about)}</div></section>`:''}
 ${vcs.length?`<section class="shcard" id="shlive"><h4>${live.length?'<i class="dotg pulse"></i>Live now':'Voice channels'}</h4>${live.length?`<div class="shgrid two">${live.map(c=>{const occ=OCC[c.id]||[];return `<button class="shch live" data-hvc="${c.id}" type="button"><span class="shci">🔊</span><span class="shct"><b>${esc(c.name)}</b><small class="ok">${occ.length} in voice${occ.some(o=>o.sharing)?' · <span class="livep">LIVE</span>':''}</small></span><span class="shav">${occ.slice(0,4).map(o=>av(P[o.uid]||{},'s')).join('')}${occ.length>4?`<span class="shmore">+${occ.length-4}</span>`:''}</span></button>`}).join('')}</div>`:`<p class="mute small" style="margin:0 0 10px">Nobody is in voice right now. Jump in and others will see you here.</p><div class="shgrid">${vcs.slice(0,6).map(c=>`<button class="shch" data-hvc="${c.id}" type="button"><span class="shci">🔊</span><span class="shct"><b>${esc(c.name)}</b><small>${c.chat_enabled?'Voice + chat':'Voice'}</small></span><span class="sharr">›</span></button>`).join('')}</div>`}</section>`:''}
 ${picks.length?`<section class="shcard"><h4>Pick your roles</h4><p class="mute small" style="margin:0 0 10px">Tap a role to add it to your profile in this server. Tap again to remove it.</p><div class="shroles">${picks.map(r=>`<button type="button" class="shrole ${mine.includes(r.id)?'on':''}" data-hrole="${r.id}" style="--rc:${okColor(r.color)?r.color:'#99a3c7'}"><span class="rdot" style="${r.color2&&okColor(r.color)?`background:linear-gradient(90deg,${r.color},${r.color2})`:''}"></span>${r.icon?esc(r.icon)+' ':''}${esc(r.name)}${mine.includes(r.id)?' ✓':''}</button>`).join('')}</div></section>`:''}
 ${txt.length?`<section class="shcard"><h4>Channels</h4><div class="shgrid">${txt.slice(0,9).map(c=>{const t=act[c.id],u=S.unread[c.id]||0,fresh=t&&Date.now()-new Date(t)<300000;return `<button class="shch" data-hgo="${c.id}" type="button"><span class="shci">${c.kind==='announcement'?'📢':'#'}</span><span class="shct"><b>${esc(c.name)}</b><small class="${fresh?'ok':''}">${t?(fresh?'Active now':'Active '+agoShort(t)):(c.topic?esc(c.topic):'No messages yet')}</small></span>${u?`<span class="n">${u}</span>`:'<span class="sharr">›</span>'}</button>`}).join('')}</div></section>`:''}
 </div>`;
 el.scrollTop=keep;
}
async function homeClick(e){
 const b=e.target.closest('button');if(!b)return;const d=b.dataset,sid=S.sel.s;
 if(d.hgo)return openChan(sid,d.hgo);
 if(d.hhi){await openChan(sid,d.hhi);const i=$('inp');if(!i.value)i.value='👋 ';i.focus();i.setSelectionRange(i.value.length,i.value.length);return}
 if(d.hinv)return makeInvite();
 if(d.hedit)return openSS(sid,'overview');
 if(d.hvc){const c=(S.chans[sid]||[]).find(x=>x.id===d.hvc);if(c)openVC(c);return}
 if(d.hrole){
  b.disabled=true;const {data,error}=await sb.rpc('toggle_self_role',{p_role:d.hrole});b.disabled=false;
  if(error)return toast(dbErr(error));
  const r=(R.roles[sid]||[]).find(x=>x.id===d.hrole);toast((data?'You now have ':'Removed ')+(r?r.name:'the role')+(data?'.':' from your roles.'));
  await loadRoles(sid);renderMem();renderMsgs(true);
 }
}
function sideTop(s){
 if(s.home_enabled===false)return '';
 const tip=s.rules_channel&&(S.chans[s.id]||[]).some(c=>c.id===s.rules_channel)&&!localStorage.getItem('kx_rtip_'+s.id);
 return `<button class="ch shbtn ${S.shome?'on':''}" id="shomeBtn" type="button"><span aria-hidden="true">🏠</span>Home</button><button class="shinv" id="invite2" type="button">🔗 Invite people</button>${tip?`<div class="shtip" id="shtip"><button type="button" class="shtipb" data-rtip="1">📖 New here? Read the rules</button><button type="button" class="shtipx" data-rtipx="1" aria-label="Hide this tip">✕</button></div>`:''}`;
}
function sideTopClick(b){
 if(b.id==='shomeBtn'){openSHome(S.sel.s);return true}
 if(b.id==='invite2'){makeInvite();return true}
 const s=curSrv();
 if(b.dataset.rtip&&s){openChan(s.id,s.rules_channel);return true}
 if(b.dataset.rtipx&&s){try{localStorage.setItem('kx_rtip_'+s.id,'1')}catch(e){}renderSide();return true}
 return false;
}
/* keep Home numbers live */
{const a=kxAfterMem;kxAfterMem=function(){a();if(S.shome&&!S.home)homeRoute()}}
{let t=0;const a=kxAfterSide;kxAfterSide=function(){a();if(S.shome&&!S.home){clearTimeout(t);t=setTimeout(homeRoute,120)}}}

/* ---------- chat in voice channels ---------- */
try{S.vchat=localStorage.getItem('kx_vchat')==='1'}catch(e){S.vchat=false}
$('vchatBtn').onclick=()=>{S.vchat=!S.vchat;S.vchatNew=0;try{localStorage.setItem('kx_vchat',S.vchat?'1':'0')}catch(e){}renderMsgs(true);if(S.vchat)setTimeout(()=>{const i=$('inp');if(i&&!i.disabled&&!MOBILE)i.focus()},50)};
function markChatBtn(){const b=$('vchatBtn');if(!b)return;b.dataset.n=S.vchatNew||'';b.classList.toggle('has',!!S.vchatNew)}
{const a=onMsg;onMsg=async function(r){await a(r);if(S.vcv&&!S.vchat&&r.channel_id===S.vcv&&S.me&&r.user_id!==S.me.id){S.vchatNew=(S.vchatNew||0)+1;markChatBtn()}}}

/* ---------- edit and delete messages ---------- */
function msgTools(m){
 if(m.tmp)return '';
 if(m.deleted)return `<button data-mlhide="${m.id}" aria-label="Remove from the message log" title="Remove from the message log">✕</button>`;
 const own=m.user_id===S.me.id;let h='';
 if(own)h+=`<button data-edit="${m.id}" aria-label="Edit message" title="Edit">✏️</button>`;
 if(own||kxCan('manage_messages'))h+=`<button data-del="${m.id}" aria-label="Delete message" title="Delete (hold Shift to skip the question)">🗑️</button>`;
 return h;
}
function msgExtra(m){
 let h='';
 if(m.edited_at&&!m.deleted){
  const hist=mlogOn()&&MLOG.ed[m.id];
  h+=`<div class="edt">${hist?`<button type="button" data-hist="${m.id}" title="Show what it said before">(edited · see ${hist.length===1?'old version':hist.length+' old versions'})</button>`:'(edited)'}</div>`;
  if(hist&&S.histOpen&&S.histOpen.has(m.id))h+=`<div class="mhist">${hist.map(x=>`<div><time>${time(x.t)}</time><div>${fmt(x.c)}</div></div>`).join('')}</div>`;
 }
 if(m.deleted)h+=`<div class="deltag">🗑️ Deleted${m.deleted_at?' at '+time(m.deleted_at):''} · only you can see this (Message Logger)</div>`;
 return h;
}
{const a=msgBody;msgBody=function(m){
 if(S.editing&&S.editing.id===m.id)return `<div class="medit"><textarea id="medi" rows="1" maxlength="4000" aria-label="Edit message">${esc(S.editing.text)}</textarea><div class="mute small">Escape to <button type="button" data-ecancel="1">cancel</button> · Enter to <button type="button" data-esave="1">save</button></div></div>`+attHTML(m);
 return a(m);
}}
{const a=renderMsgs;renderMsgs=function(k){a(k);if(S.editing){const t=$('medi');if(t&&document.activeElement!==t){t.focus();const n=t.value.length;t.setSelectionRange(n,n);t.style.height='auto';t.style.height=Math.min(300,t.scrollHeight)+'px'}}}}
function startEdit(id){
 const m=S.msgs.find(x=>x.id===id);if(!m||m.user_id!==S.me.id||m.tmp||m.deleted)return;
 S.editing={id,text:m.content||''};renderMsgs(true);
 const el=$('msgs').querySelector(`.m[data-mid="${id}"]`);if(el)el.scrollIntoView({block:'nearest'});
}
function cancelEdit(){S.editing=null;renderMsgs(true);const i=$('inp');if(i&&!MOBILE)i.focus()}
async function saveEdit(){
 const ed=S.editing;if(!ed)return;const m=S.msgs.find(x=>x.id===ed.id);
 let t=ed.text.trim();for(const md of activeMods())if(md.send)t=md.send(t);
 if(!m||t===(m.content||'').trim())return cancelEdit();
 if(!t&&!(m.attachments||[]).length){S.editing=null;renderMsgs(true);return delMsg(m.id)}
 const {data,error}=await sb.from('messages').update({content:t}).eq('id',m.id).select('content,edited_at').single();
 if(error)return toast(dbErr(error));
 m.content=data.content;m.edited_at=data.edited_at;cancelEdit();
}
async function delMsg(id,skip){
 const m=S.msgs.find(x=>x.id===id);if(!m)return;
 if(!skip&&!confirm(m.user_id===S.me.id?'Delete this message?':'Delete this message from '+memberName(m.user_id)+'?'))return;
 const {error}=await sb.from('messages').delete().eq('id',id);
 if(error)return toast(dbErr(error));
 S.msgs=S.msgs.filter(x=>x.id!==id);renderMsgs(true);
}
function msgToolClick(e){
 if(S.home)return false;
 const b=e.target.closest('[data-edit],[data-del],[data-hist],[data-mlhide],[data-esave],[data-ecancel]');if(!b)return false;
 const d=b.dataset;
 if(d.edit)startEdit(+d.edit);
 else if(d.del)delMsg(+d.del,e.shiftKey);
 else if(d.hist){S.histOpen=S.histOpen||new Set();const id=+d.hist;S.histOpen.has(id)?S.histOpen.delete(id):S.histOpen.add(id);renderMsgs(true)}
 else if(d.mlhide){const id=+d.mlhide;for(const c in MLOG.del)MLOG.del[c]=MLOG.del[c].filter(x=>x.id!==id);mlogSave();S.msgs=S.msgs.filter(x=>x.id!==id);renderMsgs(true)}
 else if(d.esave)saveEdit();
 else if(d.ecancel)cancelEdit();
 return true;
}
document.addEventListener('input',e=>{if(e.target.id==='medi'&&S.editing){S.editing.text=e.target.value;e.target.style.height='auto';e.target.style.height=Math.min(300,e.target.scrollHeight)+'px'}});
document.addEventListener('keydown',e=>{
 if(e.target.id==='medi'){
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();cancelEdit()}
  else if(e.key==='Enter'&&!e.shiftKey&&!MOBILE){e.preventDefault();saveEdit()}
  return;
 }
 if(e.target.id==='inp'&&e.key==='ArrowUp'&&!e.target.value&&!S.home&&S.sel.c){
  const m=[...S.msgs].reverse().find(x=>x.user_id===S.me.id&&!x.tmp&&!x.deleted);if(m){e.preventDefault();startEdit(m.id)}
 }
},true);
function onMsgEdit(r){
 if(!r||r.channel_id!==S.sel.c)return;
 const m=S.msgs.find(x=>x.id===r.id);if(!m)return;
 if(r.content!==m.content&&mlogOn()&&r.user_id!==S.me.id){(MLOG.ed[r.id]=MLOG.ed[r.id]||[]).push({c:m.content,t:m.edited_at||m.created_at});mlogSave()}
 m.content=r.content;m.edited_at=r.edited_at;m.pinned=r.pinned;renderMsgs(true);
}
function onMsgDelete(o){
 const id=o&&o.id;if(id==null)return;
 const m=S.msgs.find(x=>x.id===+id);if(!m||m.deleted)return;
 if(S.editing&&S.editing.id===m.id)S.editing=null;
 if(mlogOn()&&m.user_id!==S.me.id){
  m.deleted=true;m.deleted_at=new Date().toISOString();
  (MLOG.del[m.channel_id]=MLOG.del[m.channel_id]||[]).push({id:m.id,channel_id:m.channel_id,user_id:m.user_id,content:m.content,attachments:m.attachments||[],created_at:m.created_at,edited_at:m.edited_at||null,deleted_at:m.deleted_at,reactions:[]});
  mlogSave();
 }else S.msgs=S.msgs.filter(x=>x.id!==m.id);
 renderMsgs(true);
}

/* ---------- Message Logger mod ---------- */
const MLK='kx_mlog';let MLOG={del:{},ed:{}};
try{const o=JSON.parse(localStorage.getItem(MLK)||'{}');MLOG.del=o.del||{};MLOG.ed=o.ed||{}}catch(e){}
const mlogOn=()=>kxOn('msglogger');
function mlogSave(){
 const all=[];for(const c in MLOG.del)MLOG.del[c].forEach(m=>all.push(m.id));
 if(all.length>300){all.sort((a,b)=>a-b);const drop=new Set(all.slice(0,all.length-300));for(const c in MLOG.del){MLOG.del[c]=MLOG.del[c].filter(m=>!drop.has(m.id));if(!MLOG.del[c].length)delete MLOG.del[c]}}
 const ek=Object.keys(MLOG.ed);if(ek.length>300)ek.sort((a,b)=>a-b).slice(0,ek.length-300).forEach(k=>delete MLOG.ed[k]);
 try{localStorage.setItem(MLK,JSON.stringify(MLOG))}catch(e){}
}
function mlogMerge(cid,list){
 if(!mlogOn())return list;
 const lo=list.length?list[0].id:-Infinity,d=(MLOG.del[cid]||[]).filter(m=>m.id>=lo&&!list.some(x=>x.id===m.id));
 return d.length?list.concat(d.map(m=>Object.assign({},m,{deleted:true}))).sort((a,b)=>a.id-b.id):list;
}
MODS.push({id:'msglogger',name:'Message Logger',cat:'Utility',def:false,desc:'Keeps messages that other people delete (shown in red) and the old text of edited messages (click “edited”). Saved only on this device, up to 300 messages. Type /clearlog to empty it.'});
{const a=kxCommand;kxCommand=function(t){
 const c=String(t||'').trim().toLowerCase();
 if(c==='/clearlog'){MLOG={del:{},ed:{}};mlogSave();S.msgs=S.msgs.filter(m=>!m.deleted);renderMsgs(true);toast('Message log cleared.');return true}
 return a(t);
}}

/* ---------- server settings: roles ---------- */
const RPERMS=[
 {k:'administrator',l:'Administrator',d:'Every permission. Only give this to people you really trust.',big:1,nodef:1},
 {k:'manage_server',l:'Manage server',d:'Change the server name, icon, banner and Home page.',big:1,nodef:1},
 {k:'manage_roles',l:'Manage roles',d:'Create and edit roles and give them to members.',big:1,nodef:1},
 {k:'manage_channels',l:'Manage channels',d:'Create, edit, reorder and delete channels and categories.',nodef:1},
 {k:'manage_messages',l:'Manage messages',d:'Delete other people’s messages.',nodef:1},
 {k:'kick_members',l:'Kick members',d:'Remove people from the server. They can come back with an invite.',nodef:1},
 {k:'manage_nicknames',l:'Manage nicknames',d:'Change other members’ nicknames.',nodef:1},
 {k:'create_invites',l:'Create invites',d:'Make invite codes for this server.'},
 {k:'send_messages',l:'Send messages',d:'Write in text channels and voice channel chats.'},
 {k:'add_reactions',l:'Add reactions',d:'React to messages with emoji.'},
 {k:'change_nickname',l:'Change own nickname',d:'Set their own nickname in this server.'}
];
const RISKY=new Set(RPERMS.filter(p=>p.nodef).map(p=>p.k));
const ROLEICONS=['⭐','🔥','🛡️','🎮','🎨','🎵','👑','💎','🤖','🐱','🌟','🏆','❤️','👻'];
ssRoles=async function(el){
 const sid=SS.sid;await loadRoles(sid);
 const all=(R.roles[sid]||[]),rs=all.filter(r=>!r.is_default).sort((a,b)=>b.position-a.position),ev=all.find(r=>r.is_default);
 if(!SS.role||!all.some(r=>r.id===SS.role))SS.role=(rs[0]||ev||{}).id||null;
 el.innerHTML=`<h2>Roles</h2><p class="mute">Roles color names, group the member list and decide what people can do. Higher roles show first. Give roles to people in the Members tab, automatically when they join, or let members pick them on the Home page.</p><div class="rled"><div class="rlist" id="rlist"></div><div class="rpane" id="rpane"></div></div>`;
 drawRoleList();drawRolePane();
};
function drawRoleList(){
 const sid=SS.sid,el=$('rlist');if(!el)return;
 const all=(R.roles[sid]||[]),rs=all.filter(r=>!r.is_default).sort((a,b)=>b.position-a.position),ev=all.find(r=>r.is_default),mr=R.mr[sid]||{},cnt=id=>Object.values(mr).filter(a=>a.includes(id)).length;
 el.innerHTML=`<button class="btn p" data-a="newrole" type="button">+ Create role</button>`+rs.map((r,i)=>`<div class="rli ${r.id===SS.role?'on':''}" data-rsel="${r.id}" tabindex="0" role="button"><span class="rdot" style="background:${okColor(r.color)?(r.color2&&okColor(r.color2)?`linear-gradient(135deg,${r.color},${r.color2})`:r.color):'#99a3c7'}"></span><span class="rlin">${r.icon?esc(r.icon)+' ':''}${esc(r.name)}</span><span class="rtags">${r.auto_assign?'<i title="Given automatically">⚡</i>':''}${r.self_assign?'<i title="Members can pick it">👆</i>':''}</span><small>${cnt(r.id)}</small><span class="ssmv"><button data-rm="${r.id}" data-d="-1" ${i?'':'disabled'} aria-label="Move up">▲</button><button data-rm="${r.id}" data-d="1" ${i<rs.length-1?'':'disabled'} aria-label="Move down">▼</button></span></div>`).join('')+(ev?`<div class="rli ev ${ev.id===SS.role?'on':''}" data-rsel="${ev.id}" tabindex="0" role="button"><span class="rdot"></span><span class="rlin">@everyone</span><small>all</small></div>`:'');
}
function drawRolePane(){
 const sid=SS.sid,p=$('rpane');if(!p)return;
 const r=(R.roles[sid]||[]).find(x=>x.id===SS.role);
 if(!r){p.innerHTML='<p class="mute">Create a role to get started.</p>';return}
 const def=r.is_default,perms=new Set(r.permissions||[]),risky=[...perms].some(x=>RISKY.has(x));
 const tog=(k,l,d,dis)=>`<label class="rtog ${dis?'dis':''}"><span><b>${l}</b>${d?`<small>${d}</small>`:''}</span><input type="checkbox" class="rsw" data-rf="${k}" ${r[k]?'checked':''} ${dis?'disabled':''}></label>`;
 p.innerHTML=(def?`<h3 class="rph">@everyone</h3><p class="mute small">These permissions apply to every member of the server, on top of their other roles.</p>`:`
 <div class="rprev"><span class="mute small">Preview</span><div class="rprevm">${av(S.me,'s')}<span class="rprevn" id="rprevn" style="${roleNameStyle(r)}">${esc(memberName(S.me.id))}</span><span class="ricon" id="rprevi">${esc(r.icon||'')}</span></div></div>
 <label for="rnm">Role name</label><input id="rnm" class="asr" data-rname="1" value="${esc(r.name)}" maxlength="32">
 <div class="two"><div><label>Color</label><div class="rcols"><input type="color" class="ssclr sm" data-rcol="color" value="${okColor(r.color)?r.color:'#99a3c7'}" aria-label="Role color"><input type="color" class="ssclr sm" data-rcol="color2" value="${okColor(r.color2)?r.color2:'#ffb800'}" ${r.color2?'':'disabled'} aria-label="Second gradient color"><label class="chk2 sm"><input type="checkbox" data-rgrad="1" ${r.color2?'checked':''}><span>Gradient</span></label></div></div>
 <div><label for="ric">Icon <span class="mute" style="font-weight:400">(emoji next to names)</span></label><div class="rcols"><input id="ric" class="asr ricin" data-ricon="1" value="${esc(r.icon||'')}" maxlength="8" placeholder="none"></div><div class="ricq">${ROLEICONS.map(x=>`<button type="button" data-rq="${x}" aria-label="Use ${x}">${x}</button>`).join('')}<button type="button" data-rq="" class="rqx">none</button></div></div></div>
 <h3 class="rph">Display</h3>${tog('hoist','Show separately in the member list','People with this role get their own group, like “Moderators — 3”.')}${tog('mentionable','Anyone can @mention this role','Typing @'+esc(r.name)+' highlights the message for everyone with this role.')}
 <h3 class="rph">Joining</h3>${tog('auto_assign','Give automatically to new members','Everyone who joins the server gets this role right away.',risky)}${r.auto_assign?`<button class="btn g bd rgall" data-rgall="${r.id}" type="button">Give to everyone who is already here</button>`:''}${tog('self_assign','Members can pick this role themselves','Shown on the server Home page under “Pick your roles”.',risky)}${risky?'<p class="mute small rnote">Roles with moderator permissions can’t be given automatically or picked by members.</p>':''}`)+
 `<h3 class="rph">Permissions</h3>`+RPERMS.filter(x=>!def||!x.nodef).map(x=>`<label class="rtog ${x.big?'big':''}"><span><b>${x.l}</b><small>${x.d}</small></span><input type="checkbox" class="rsw" data-rp="${x.k}" ${perms.has(x.k)?'checked':''} ${!def&&(r.auto_assign||r.self_assign)&&RISKY.has(x.k)?'disabled title="Turn off automatic and pick-yourself first"':''}></label>`).join('')+
 (def?'':`<div class="rdz"><button class="dng ssdel" data-rd="${r.id}" type="button">Delete role</button></div>`);
}
async function roleUpd(patch,el,full){
 const sid=SS.sid,id=SS.role;if(el)el.classList.add('saving');
 const {error}=await sb.from('roles').update(patch).eq('id',id);
 if(el)el.classList.remove('saving');
 if(error){toast(dbErr(error));await loadRoles(sid);drawRolePane();return false}
 await loadRoles(sid);if(S.sel.s===sid){renderMem();renderMsgs(true)}
 drawRoleList();if(full)drawRolePane();else rolePreview();
 if(el){el.classList.add('saved');setTimeout(()=>el.classList.remove('saved'),900)}
 return true;
}
function rolePreview(){const r=(R.roles[SS.sid]||[]).find(x=>x.id===SS.role),n=$('rprevn'),i=$('rprevi');if(!r||!n)return;n.setAttribute('style',roleNameStyle(r));i.textContent=r.icon||''}
document.addEventListener('click',async e=>{
 if(!e.target.closest('#ss'))return;
 const sel=e.target.closest('[data-rsel]');
 if(sel&&!e.target.closest('button')){SS.role=sel.dataset.rsel;drawRoleList();drawRolePane();return}
 const q=e.target.closest('[data-rq]');
 if(q){const v=q.dataset.rq;$('ric').value=v;return roleUpd({icon:v},$('ric'))}
 const ga=e.target.closest('[data-rgall]');
 if(ga){ga.disabled=true;const {data,error}=await sb.rpc('give_role_to_all',{p_role:ga.dataset.rgall});ga.disabled=false;if(error)return toast(dbErr(error));await loadRoles(SS.sid);drawRoleList();if(S.sel.s===SS.sid){renderMem();renderMsgs(true)}return toast(data?'Given to '+data+' member'+(data===1?'':'s')+'.':'Everyone already has it.')}
});
document.addEventListener('keydown',e=>{const sel=e.target.closest&&e.target.closest('#ss [data-rsel]');if(sel&&(e.key==='Enter'||e.key===' ')&&e.target===sel){e.preventDefault();SS.role=sel.dataset.rsel;drawRoleList();drawRolePane()}});
document.addEventListener('change',async e=>{
 const t=e.target;if(!t.closest||!t.closest('#rpane'))return;
 const r=(R.roles[SS.sid]||[]).find(x=>x.id===SS.role);if(!r)return;const d=t.dataset;
 if(d.rname)return roleUpd({name:t.value.trim().slice(0,32)||'role'},t);
 if(d.ricon)return roleUpd({icon:[...t.value.trim()].slice(0,4).join('')},t);
 if(d.rcol)return roleUpd({[d.rcol]:t.value},t);
 if(d.rgrad){const on=t.checked;const c2=document.querySelector('#rpane [data-rcol="color2"]');c2.disabled=!on;return roleUpd({color2:on?c2.value:null},t)}
 if(d.rf){if(t.checked&&(d.rf==='auto_assign'||d.rf==='self_assign')&&(r.permissions||[]).some(x=>RISKY.has(x))){t.checked=false;return toast('Remove the moderator permissions from this role first.')}return roleUpd({[d.rf]:t.checked},t,true)}
 if(d.rp){
  const set=new Set(r.permissions||[]);t.checked?set.add(d.rp):set.delete(d.rp);
  if(t.checked&&d.rp==='administrator'&&!confirm('Administrator gives every permission in this server. Continue?')){t.checked=false;return}
  return roleUpd({permissions:[...set]},t,true);
 }
});
/* role chips in the Members tab show icons */
{const a=drawSSMembers;drawSSMembers=function(){a();const sid=SS.sid;document.querySelectorAll('#ssml [data-gr]').forEach(b=>{const r=(R.roles[sid]||[]).find(x=>x.id===b.dataset.gr);if(r&&r.icon&&!b.dataset.ic){b.dataset.ic=1;b.insertAdjacentText('afterbegin',r.icon+' ')}})}}
