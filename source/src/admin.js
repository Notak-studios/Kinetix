/* ---------- staff panel v2: every action is still re-checked on the server by role level ---------- */
const AD={tab:'overview',q:'',mq:'',filter:'all',rf:'open',rr:'all',rq:'',lq:'',la:'',sq:'',ss:'created_at',sd:-1,users:[],sel:new Set(),off:0,more:false,d:null,reload:null,timer:null},CORE='00000000-0000-4000-8000-000000000001';
const LVL=['','Mod','Head Mod','Admin','Owner'];
const TABS=[['overview','Overview','📊',1],['users','Users','👥',1],['reports','Reports','🚩',1],['servers','Servers','🏠',1],['messages','Messages','💬',1],['badges','Badges','🏅',3],['announce','Announcement','📢',3],['staff','Staff','🛡️',4],['updates','Updates','🚀',3],['screens','Screens','🖥️',1],['log','Audit log','📜',2]];
function openAdmin(){
 if(!S.admin)return;
 $('admnav').innerHTML=`<div class="admt"><span class="admlogo">K</span><div>Staff panel<small>${LVL[S.level]||'Staff'} · @${esc(S.me.username)}</small></div></div><button class="admk" id="admk" type="button"><span>🔍 Search</span><kbd>Ctrl K</kbd></button>`+TABS.filter(t=>S.level>=t[3]).map(t=>`<button data-t="${t[0]}"><span class="ati" aria-hidden="true">${t[2]}</span><span class="atl">${t[1]}</span><span class="anb" id="anb-${t[0]}"></span></button>`).join('')+`<button id="admx" class="cls">Close panel</button>`;
 $('adm').hidden=false;admTab(AD.tab);admCounts();
}
async function admCounts(){try{const s=await rpc('admin_stats');const b=$('anb-reports');if(b){b.textContent=s.open_reports||'';b.classList.toggle('on',!!s.open_reports)}const u=$('anb-users');if(u){u.textContent=s.under_review||'';u.classList.toggle('on',!!s.under_review)}}catch(e){}}
async function admTab(t){
 if(!TABS.some(x=>x[0]===t&&S.level>=x[3]))t='overview';
 clearInterval(AD.timer);AD.timer=null;AD.tab=t;AD.reload=null;
 [...$('admnav').querySelectorAll('[data-t]')].forEach(b=>b.classList.toggle('on',b.dataset.t===t));
 const el=$('admc');el.onclick=null;el.classList.remove('in');void el.offsetWidth;el.classList.add('in');
 el.innerHTML='<div class="sg">'+'<div class="sc skc"><i class="skl" style="width:60%"></i><i class="skl" style="width:40%"></i></div>'.repeat(6)+'</div>';
 try{await ({overview:aOverview,users:aUsers,reports:aReports,servers:aServers,messages:aMessages,badges:aBadges,announce:aAnnounce,staff:aStaff,updates:aUpdates,screens:aScreens,log:aLog})[t](el)}
 catch(e){el.innerHTML=`<p class="aerr2">${esc(e.message||'Something went wrong.')}</p>`}
 setTimeout(()=>{if(AD.tab===t)el.classList.remove('in')},900);
}
$('admnav').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.id==='admx'){$('adm').hidden=true;clearInterval(AD.timer)}else if(b.id==='admk')openPal();else if(b.dataset.t)admTab(b.dataset.t)};
const chip=(t,c='')=>`<span class="chip ${c}">${t}</span>`;
function bars(a){
 if(!a||!a.length)return '<p class="mute">No data.</p>';
 const mx=Math.max(1,...a.map(x=>x.n));
 return `<div class="bars">${a.map((x,i)=>`<div class="bcol" title="${esc(x.d)}: ${x.n}"><div class="bar" style="height:${Math.max(3,x.n/mx*100)}%;--i:${i}"><span>${x.n}</span></div></div>`).join('')}</div><div class="bl"><span>${esc(String(a[0].d).slice(5))}</span><span>${esc(String(a[a.length-1].d).slice(5))}</span></div>`;
}
function countUp(root){
 root.querySelectorAll('[data-n]').forEach(el=>{
  const to=+el.dataset.n,dec=+(el.dataset.dec||0),suf=el.dataset.suf||'',from=+(el.dataset.from||0);
  if(prefs.rm){el.textContent=to.toFixed(dec)+suf;return}
  const t0=performance.now(),dur=750;
  (function step(t){const k=Math.min(1,(t-t0)/dur),e=1-Math.pow(1-k,3);el.textContent=(from+(to-from)*e).toFixed(dec)+suf;if(k<1)requestAnimationFrame(step)})(t0);
  el.dataset.from=to;
 });
}
function csv(name,rows){
 if(!rows.length)return toast('Nothing to export.');
 const keys=Object.keys(rows[0]),q=v=>{v=v==null?'':typeof v==='object'?JSON.stringify(v):String(v);return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
 const blob=new Blob([[keys.join(','),...rows.map(r=>keys.map(k=>q(r[k])).join(','))].join('\n')],{type:'text/csv'});
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name+'-'+new Date().toISOString().slice(0,10)+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
}
/* overview */
async function aOverview(el){
 const [s,open]=await Promise.all([rpc('admin_stats'),rpc('admin_list_reports',{p_status:'open',p_limit:5}).catch(()=>[])]);
 const card=(k,n,l,ic,go,dec=0,suf='')=>`<button class="sc scb ${go?'go':''}" ${go?`data-go="${go}"`:''} style="--i:${k}"><span class="sci" aria-hidden="true">${ic}</span><b data-n="${n}" data-dec="${dec}" data-suf="${suf}" data-k="${k}">0</b><span>${l}</span></button>`;
 el.innerHTML=`<div class="adh"><h2>Overview</h2><span class="mute small live"><i></i>Live · refreshes every 30 s</span></div>
 <div class="sg" id="ovs">${card(0,s.open_reports,'Open reports','🚩','reports')}${card(1,s.under_review,'Under review','🔎','review')}${card(2,s.users,'Users','👥','users')}${card(3,s.users_7d,'New this week','✨')}${card(4,s.servers,'Servers','🏠','servers')}${card(5,s.channels,'Channels','#')}${card(6,s.messages,'Messages','💬','messages')}${card(7,s.messages_24h,'Messages, last 24h','⚡')}${card(8,s.dms,'Direct messages','✉️')}${card(9,s.banned,'Banned users','🚫','banned')}${card(10,s.staff,'Staff members','🛡️')}${card(11,s.files,'Uploaded files','🖼️')}${card(12,(s.bytes||0)/1048576,'Storage used','💾','',1,' MB')}</div>
 <div class="two2"><div class="sc"><h3>Sign-ups, last 14 days</h3>${bars(s.signups)}</div><div class="sc"><h3>Messages, last 14 days</h3>${bars(s.msgs)}</div></div>
 <div class="sc" style="margin-top:12px"><div class="adh"><h3 style="margin:0">Needs attention</h3><button class="btn g bd" data-go="reports" type="button">All reports →</button></div>${open.length?open.map((r,i)=>`<div class="natt" style="--i:${i}" data-u2="${r.target_user_id}"><span class="chip warn">${esc(RL[r.reason]||r.reason)}</span><span><b>@${esc(r.target)}</b> <span class="mute">reported by ${r.reporter?'@'+esc(r.reporter):'a deleted user'} · ${fdt(r.created_at)}</span></span>${r.message_content?`<span class="natm mute">${esc(r.message_content)}</span>`:''}</div>`).join(''):'<p class="mute" style="margin:8px 0 0">🎉 No open reports. Nice work.</p>'}</div>`;
 countUp(el);
 el.onclick=e=>{
  const g=e.target.closest('[data-go]');if(g){const v=g.dataset.go;if(v==='review'||v==='banned'){AD.filter=v;return admTab('users')}return admTab(v)}
  const u=e.target.closest('[data-u2]');if(u)openUser(u.dataset.u2);
 };
 AD.timer=setInterval(async()=>{
  if($('adm').hidden||AD.tab!=='overview')return clearInterval(AD.timer);
  try{const n=await rpc('admin_stats'),vals=[n.open_reports,n.under_review,n.users,n.users_7d,n.servers,n.channels,n.messages,n.messages_24h,n.dms,n.banned,n.staff,n.files,(n.bytes||0)/1048576];
   el.querySelectorAll('#ovs [data-k]').forEach(b=>{const v=vals[+b.dataset.k];if(+b.dataset.n!==v){b.dataset.n=v;b.closest('.sc').classList.add('flash');setTimeout(()=>b.closest('.sc').classList.remove('flash'),900)}});countUp(el.querySelector('#ovs'));admCounts()}catch(e){}
 },30000);
}
/* users */
async function aUsers(el){
 el.innerHTML=`<div class="adh"><h2>Users</h2><button class="btn g bd" id="aucsv" type="button">Export CSV</button></div><div class="arow"><input id="auq" class="asr" placeholder="Search username or name${S.level>=3?' or email':''}" value="${esc(AD.q)}"><select id="auf" class="asr" style="max-width:190px"><option value="all">All users</option><option value="reported">Reported</option><option value="review">Under review</option><option value="banned">Banned</option><option value="staff">Staff</option></select></div><div class="tw" id="aut"></div><div id="aumore"></div><div class="bulk" id="aub"></div>`;
 $('auf').value=AD.filter;AD.sel.clear();
 const load=async(more)=>{
  AD.q=$('auq').value.trim();AD.filter=$('auf').value;
  if(!more){AD.off=0;AD.sel.clear()}
  try{const rows=await rpc('admin_list_users',{p_q:AD.q,p_limit:100,p_offset:AD.off,p_filter:AD.filter});AD.users=more?AD.users.concat(rows):rows;AD.more=rows.length===100;drawUsers()}
  catch(e){$('aut').innerHTML=`<p class="aerr2">${esc(e.message)}</p>`}
 };
 AD.reload=()=>load();$('auq').oninput=debounce(()=>load(),300);$('auf').onchange=()=>load();$('aut').onclick=userRow;$('aut').onchange=e=>{const c=e.target.closest('[data-ck]');if(c){c.checked?AD.sel.add(c.dataset.ck):AD.sel.delete(c.dataset.ck);drawBulk()}else if(e.target.id==='auall'){AD.users.filter(u=>S.level>u.level).forEach(u=>e.target.checked?AD.sel.add(u.id):AD.sel.delete(u.id));drawUsers()}};
 $('aumore').onclick=e=>{if(e.target.id==='aumb'){AD.off+=100;load(true)}};
 $('aucsv').onclick=()=>csv('kinetix-users',AD.users.map(u=>({username:u.username,display_name:u.display_name,email:u.email||'',joined:u.created_at,messages:u.msgs,role:u.staff_role||'',banned:!!u.banned,under_review:!!u.under_review,open_reports:u.open_reports||0})));
 $('aub').onclick=bulkAct;
 await load();
}
function drawUsers(){
 const box=$('aut');if(!box)return;
 box.innerHTML=`<table class="at"><thead><tr><th style="width:28px"><input type="checkbox" id="auall" aria-label="Select all"></th><th>User</th>${S.level>=3?'<th>Email</th>':''}<th>Joined</th><th>Msgs</th><th>Status</th><th></th></tr></thead><tbody>`+AD.users.map((u,i)=>{
  const can=S.level>u.level,role=u.level>=4?'owner':u.staff_role,p=P[u.id]||u;
  return `<tr style="--i:${Math.min(i,25)}" class="${AD.sel.has(u.id)?'sel':''}"><td>${can?`<input type="checkbox" data-ck="${u.id}" ${AD.sel.has(u.id)?'checked':''} aria-label="Select @${esc(u.username)}">`:''}</td><td><a href="#" data-act="view" data-uid="${u.id}" class="ucell">${av(Object.assign({},p,{id:null}),'s')}<span><b>${esc(u.display_name||u.username)}</b><br><span class="mute">@${esc(u.username)}</span></span></a></td>${S.level>=3?`<td>${esc(u.email||'')}</td>`:''}<td>${fdate(u.created_at)}</td><td>${u.msgs}</td><td>${role?chip(ROLEL[role],'role'):''}${u.banned?chip('Banned','bad'):''}${u.under_review?chip('Under review','warn'):''}${u.open_reports?chip(u.open_reports+' report'+(u.open_reports>1?'s':'')):''}</td><td class="acts"><button data-act="view" data-uid="${u.id}">View</button>${can?`<button data-act="${u.under_review?'endrev':'review'}" data-uid="${u.id}">${u.under_review?'End review':'Review'}</button>`:''}${can&&S.level>=2?`<button data-act="${u.banned?'unban':'ban'}" data-uid="${u.id}" class="${u.banned?'':'dng'}">${u.banned?'Unban':'Ban'}</button>`:''}</td></tr>`}).join('')+`</tbody></table>`+(AD.users.length?'':'<p class="mute">No users found.</p>');
 $('aumore').innerHTML=AD.more?'<button class="btn g bd" id="aumb" type="button" style="margin-top:12px">Load more</button>':'';
 drawBulk();
}
function drawBulk(){
 const b=$('aub');if(!b)return;const n=AD.sel.size;
 b.classList.toggle('show',n>0);
 if(n)b.innerHTML=`<b>${n} selected</b><button data-bk="review">Put under review</button><button data-bk="endrev">End review</button>${S.level>=2?'<button data-bk="ban" class="dng">Ban</button><button data-bk="unban">Unban</button>':''}<button data-bk="clear">Clear</button>`;
 document.querySelectorAll('#aut tr').forEach(tr=>{const c=tr.querySelector('[data-ck]');tr.classList.toggle('sel',!!c&&c.checked)});
}
async function bulkAct(e){
 const b=e.target.closest('[data-bk]');if(!b)return;const a=b.dataset.bk;
 if(a==='clear'){AD.sel.clear();return drawUsers()}
 const ids=[...AD.sel],label={review:'put under review',endrev:'have their review ended',ban:'be banned',unban:'be unbanned'}[a];
 let reason='';
 if(a==='ban'){reason=prompt('Ban '+ids.length+' users? They will be signed out.\n\nReason (optional):','');if(reason===null)return}
 else if(!confirm(ids.length+' users will '+label+'. Continue?'))return;
 b.disabled=true;let ok=0,fail=0;
 for(const id of ids){try{
  if(a==='review')await rpc('admin_set_review',{p_uid:id,p_on:true,p_note:'Bulk action'});
  else if(a==='endrev')await rpc('admin_set_review',{p_uid:id,p_on:false,p_outcome:'cleared'});
  else if(a==='ban')await rpc('admin_set_ban',{p_uid:id,p_banned:true,p_reason:reason});
  else if(a==='unban')await rpc('admin_set_ban',{p_uid:id,p_banned:false});
  ok++}catch(err){fail++}}
 toast(ok+' done'+(fail?', '+fail+' failed':'')+'.');AD.sel.clear();AD.reload&&AD.reload();admCounts();
}
async function userRow(e){
 const b=e.target.closest('[data-act]');if(!b)return;e.preventDefault();
 const u=AD.users.find(x=>x.id===b.dataset.uid);if(!u)return;
 try{
  const a=b.dataset.act;
  if(a==='view')return openUser(u.id);
  if(a==='review'){const n=prompt('Put @'+u.username+' under review? They will see a blocked screen showing the reports against them.\n\nInternal note (optional):','');if(n===null)return;await rpc('admin_set_review',{p_uid:u.id,p_on:true,p_note:n})}
  else if(a==='endrev'){if(!confirm('End the review for @'+u.username+'? Open reports will be marked as dismissed.'))return;await rpc('admin_set_review',{p_uid:u.id,p_on:false,p_outcome:'cleared'})}
  else if(a==='ban'){const r=prompt('Ban @'+u.username+'? They will be signed out and will see a banned screen.\n\nReason (optional):','');if(r===null)return;await rpc('admin_set_ban',{p_uid:u.id,p_banned:true,p_reason:r})}
  else if(a==='unban')await rpc('admin_set_ban',{p_uid:u.id,p_banned:false});
  toast('Done.');AD.reload&&AD.reload();admCounts();
 }catch(err){alert(err.message)}
}
/* reports */
async function aReports(el){
 el.innerHTML=`<div class="adh"><h2>Reports</h2></div><div class="arow"><select id="arf" class="asr" style="max-width:170px"><option value="open">Open</option><option value="actioned">Actioned</option><option value="dismissed">Dismissed</option><option value="all">All</option></select><input id="arq" class="asr" placeholder="Search user, message or details" value="${esc(AD.rq)}"></div><div class="seg rsn" id="arr"></div><div id="arl"></div>`;
 $('arf').value=AD.rf;
 let rows=[];
 const draw=()=>{
  const q=AD.rq.toLowerCase(),cnt={};rows.forEach(r=>cnt[r.reason]=(cnt[r.reason]||0)+1);
  $('arr').innerHTML=[['all','All',rows.length],...REASONS.filter(([k])=>cnt[k]).map(([k,l])=>[k,l,cnt[k]])].map(([k,l,n])=>`<button type="button" data-rr="${k}" class="${AD.rr===k?'on':''}">${esc(l)} <span class="mute">${n}</span></button>`).join('');
  const list=rows.filter(r=>(AD.rr==='all'||r.reason===AD.rr)&&(!q||[r.target,r.reporter,r.message_content,r.details,r.context].join(' ').toLowerCase().includes(q)));
  $('arl').innerHTML=list.map((r,i)=>{
   const can=S.level>r.target_level;
   return `<div class="rc" style="--i:${Math.min(i,20)}"><div class="rch"><b>${esc(RL[r.reason]||r.reason)}</b> ${chip(esc(r.status),r.status==='open'?'warn':'')}<span class="mute small">${fdt(r.created_at)}</span></div>
   <div>Reported <b>@${esc(r.target)}</b> ${r.under_review?chip('Under review','warn'):''}${r.banned?chip('Banned','bad'):''}${r.target_open>1?`<span class="aerr2 small">${r.target_open} open reports</span>`:''}<span class="mute"> · by ${r.reporter?'@'+esc(r.reporter):'a deleted user'}</span></div>
   ${r.context?`<div class="mute small">${esc(r.context)}</div>`:''}${r.message_content?`<div class="rq">${esc(r.message_content)}</div>`:''}${r.details?`<p>${esc(r.details)}</p>`:''}${r.resolution_note?`<p class="mute small">Note: ${esc(r.resolution_note)}</p>`:''}
   <div class="acts big"><button data-ra="view" data-i="${r.id}">View user</button>${r.message_id&&can?`<button data-ra="delmsg" data-i="${r.id}">Delete message</button>`:''}${can&&!r.under_review?`<button data-ra="review" data-i="${r.id}">Put under review</button>`:''}${can&&S.level>=2&&!r.banned?`<button class="dng" data-ra="ban" data-i="${r.id}">Ban</button>`:''}${r.status==='open'||r.status==='reviewing'?`<button data-ra="done" data-i="${r.id}">✓ Mark actioned</button><button data-ra="dismiss" data-i="${r.id}">Dismiss</button>`:''}</div></div>`}).join('')||'<p class="mute">🎉 No reports here.</p>';
 };
 const load=async()=>{
  AD.rf=$('arf').value;
  try{rows=await rpc('admin_list_reports',{p_status:AD.rf,p_limit:200});if(AD.rr!=='all'&&!rows.some(r=>r.reason===AD.rr))AD.rr='all';draw()}
  catch(e){$('arl').innerHTML=`<p class="aerr2">${esc(e.message)}</p>`}
 };
 AD.reload=load;$('arf').onchange=load;$('arq').oninput=debounce(()=>{AD.rq=$('arq').value.trim();draw()},150);
 $('arr').onclick=e=>{const b=e.target.closest('[data-rr]');if(b){AD.rr=b.dataset.rr;draw()}};
 $('arl').onclick=async e=>{
  const b=e.target.closest('[data-ra]');if(!b)return;
  const r=rows.find(x=>x.id===b.dataset.i);if(!r)return;
  try{
   const a=b.dataset.ra;
   if(a==='view')return openUser(r.target_user_id);
   if(a==='delmsg'){if(!confirm('Delete the reported message?'))return;await rpc('admin_delete_message',{p_id:r.message_id});await rpc('admin_update_report',{p_id:r.id,p_status:'actioned',p_note:'Message deleted'})}
   else if(a==='review'){const n=prompt('Put @'+r.target+' under review? They will see a blocked screen showing the reports against them.\n\nInternal note (optional):','');if(n===null)return;await rpc('admin_set_review',{p_uid:r.target_user_id,p_on:true,p_note:n})}
   else if(a==='ban'){const why=prompt('Ban @'+r.target+'?\n\nReason (optional):','');if(why===null)return;await rpc('admin_set_ban',{p_uid:r.target_user_id,p_banned:true,p_reason:why});await rpc('admin_update_report',{p_id:r.id,p_status:'actioned',p_note:'User banned'})}
   else if(a==='done'){const n=prompt('Resolution note (optional):','');if(n===null)return;await rpc('admin_update_report',{p_id:r.id,p_status:'actioned',p_note:n})}
   else if(a==='dismiss'){const n=prompt('Why is this being dismissed? (optional)','');if(n===null)return;await rpc('admin_update_report',{p_id:r.id,p_status:'dismissed',p_note:n})}
   const card=b.closest('.rc');if(card)card.classList.add('out');
   setTimeout(load,260);admCounts();
  }catch(err){alert(err.message)}
 };
 await load();
}
/* servers */
async function aServers(el){
 const rows=await rpc('admin_list_servers');
 el.innerHTML=`<div class="adh"><h2>Servers</h2><button class="btn g bd" id="ascsv" type="button">Export CSV</button></div><input id="asq" class="asr" placeholder="Search server or owner" value="${esc(AD.sq)}"><div class="tw" id="ast"></div>`;
 const cols=[['name','Server'],['owner','Owner'],['members','Members'],['channels','Channels'],['messages','Messages'],['created_at','Created']];
 const draw=()=>{
  const q=AD.sq.toLowerCase(),list=rows.filter(s=>!q||(s.name+' '+s.owner).toLowerCase().includes(q)).sort((a,b)=>{const x=a[AD.ss],y=b[AD.ss];return (typeof x==='number'?x-y:String(x).localeCompare(String(y)))*AD.sd});
  $('ast').innerHTML=`<table class="at"><thead><tr>${cols.map(([k,l])=>`<th><button class="sortb ${AD.ss===k?'on':''}" data-sort="${k}" type="button">${l}${AD.ss===k?(AD.sd>0?' ▲':' ▼'):''}</button></th>`).join('')}<th></th></tr></thead><tbody>${list.map((s,i)=>`<tr style="--i:${Math.min(i,25)}"><td><b>${esc(s.name)}</b>${s.is_public?' '+chip('Public'):''}</td><td>@${esc(s.owner)}</td><td>${s.members}</td><td>${s.channels}</td><td>${s.messages}</td><td>${fdate(s.created_at)}</td><td class="acts">${s.id===CORE?'<span class="mute">Core</span>':S.level>=3?`<button class="dng" data-sid="${s.id}" data-name="${esc(s.name)}">Delete</button>`:''}</td></tr>`).join('')}</tbody></table>`+(list.length?'':'<p class="mute">No servers found.</p>');
 };
 draw();
 $('asq').oninput=debounce(()=>{AD.sq=$('asq').value.trim();draw()},150);
 $('ascsv').onclick=()=>csv('kinetix-servers',rows.map(s=>({name:s.name,owner:s.owner,members:s.members,channels:s.channels,messages:s.messages,public:!!s.is_public,created:s.created_at})));
 $('ast').onclick=async e=>{
  const so=e.target.closest('[data-sort]');if(so){const k=so.dataset.sort;if(AD.ss===k)AD.sd*=-1;else{AD.ss=k;AD.sd=typeof rows[0]?.[k]==='number'?-1:1}return draw()}
  const b=e.target.closest('[data-sid]');if(!b)return;
  if(prompt('This permanently deletes the server and all its messages.\n\nType its name to confirm:')!==b.dataset.name)return;
  try{
   await rpc('admin_delete_server',{p_id:b.dataset.sid});await loadServers();
   if(!curSrv()){const f=S.servers[0];if(f)openChan(f.id,first(f.id));else{S.sel={s:null,c:null};renderAll()}}else renderAll();
   aServers(el);
  }catch(err){alert(err.message)}
 };
}
/* badges (bulk award) */
function aBadges(el){
 let pick=BADGES[0].k;
 el.innerHTML=`<h2>Badges</h2><p class="mute">Give or take away a badge for many people at once. Pick a badge, then paste usernames (separated by spaces, commas or new lines).</p><div class="bgrid" id="abg" style="grid-template-columns:repeat(auto-fill,minmax(56px,1fr))"></div><p id="abn" class="phint"></p><textarea id="abu" class="asr" placeholder="alice, bob\ncharlie"></textarea><div class="row" style="justify-content:flex-start"><button class="btn p" id="aba" type="button">Award badge</button><button class="btn g bd" id="abr" type="button">Take badge away</button></div><div id="abl" style="margin-top:14px"></div>`;
 const draw=()=>{$('abg').innerHTML=BADGES.map(b=>`<button type="button" data-bk="${b.k}" class="${b.k===pick?'on':''}" title="${esc(b.n)}: ${esc(b.d)}"><img src="${b.s}" alt="${esc(b.n)}"></button>`).join('');const b=BADGES.find(x=>x.k===pick);$('abn').innerHTML=`<b>${esc(b.n)}</b>: ${esc(b.d)}`};
 draw();
 $('abg').onclick=e=>{const b=e.target.closest('[data-bk]');if(b){pick=b.dataset.bk;draw()}};
 const run=async award=>{
  const names=[...new Set($('abu').value.toLowerCase().split(/[\s,;]+/).map(x=>x.replace(/^@/,'')).filter(Boolean))];
  if(!names.length)return toast('Add at least one username.');
  const log=$('abl');log.innerHTML='';
  for(const n of names){
   const line=document.createElement('div');line.className='am';line.innerHTML=`<span>@${esc(n)}</span><span class="mute">Working…</span>`;log.appendChild(line);
   try{
    const u=(await rpc('admin_list_users',{p_q:n,p_limit:20,p_offset:0,p_filter:'all'})).find(x=>x.username===n);
    if(!u)throw new Error('No user with that exact username.');
    await rpc(award?'admin_award_badge':'admin_revoke_badge',{p_uid:u.id,p_key:pick});
    line.lastChild.textContent=award?'✓ Awarded':'✓ Taken away';line.lastChild.className='';
    if(u.id===S.me.id)loadBadges([u.id]);
   }catch(err){line.lastChild.textContent=err.message;line.lastChild.className='aerr2'}
  }
 };
 $('aba').onclick=()=>run(true);$('abr').onclick=()=>run(false);
}
/* audit log */
async function aLog(el){
 const rows=await rpc('admin_list_log',{p_limit:300});
 const acts=[...new Set(rows.map(r=>r.action))].sort();
 el.innerHTML=`<div class="adh"><h2>Audit log</h2><button class="btn g bd" id="alcsv" type="button">Export CSV</button></div><p class="mute">Every staff action is recorded here.</p><div class="arow"><input id="alq" class="asr" placeholder="Search staff, target or details" value="${esc(AD.lq)}"><select id="ala" class="asr" style="max-width:220px"><option value="">All actions</option>${acts.map(a=>`<option value="${esc(a)}">${esc(a.replace(/_/g,' '))}</option>`).join('')}</select></div><div class="tw" id="alt"></div>`;
 $('ala').value=AD.la;
 const det=r=>Object.entries(r.details||{}).filter(([k,v])=>v!==null&&v!=='').map(([k,v])=>k+': '+(typeof v==='object'?JSON.stringify(v):v)).join(', ');
 const draw=()=>{
  const q=AD.lq.toLowerCase(),list=rows.filter(r=>(!AD.la||r.action===AD.la)&&(!q||[r.admin,r.target,det(r),r.action].join(' ').toLowerCase().includes(q)));
  $('alt').innerHTML=`<table class="at"><thead><tr><th>When</th><th>Who</th><th>Action</th><th>Target</th><th>Details</th></tr></thead><tbody>${list.map((r,i)=>`<tr style="--i:${Math.min(i,25)}"><td style="white-space:nowrap">${fdt(r.created_at)}</td><td>@${esc(r.admin||'?')}</td><td>${chip(esc(r.action.replace(/_/g,' ')))}</td><td class="mono">${esc(r.target||'')}</td><td>${esc(det(r))}</td></tr>`).join('')||'<tr><td colspan="5" class="mute">No staff actions match.</td></tr>'}</tbody></table>`;
 };
 draw();
 $('alq').oninput=debounce(()=>{AD.lq=$('alq').value.trim();draw()},150);$('ala').onchange=()=>{AD.la=$('ala').value;draw()};
 $('alcsv').onclick=()=>csv('kinetix-audit-log',rows.map(r=>({when:r.created_at,who:r.admin,action:r.action,target:r.target,details:det(r)})));
}
/* command palette (Ctrl+K in the staff panel) */
function openPal(){
 let p=$('pal');
 if(!p){
  p=document.createElement('div');p.id='pal';p.hidden=true;
  p.innerHTML=`<div class="palc" role="dialog" aria-label="Search the staff panel"><input id="palq" placeholder="Search users, or jump to a section…" autocomplete="off"><div id="pall"></div><div class="palf mute small"><kbd>↑</kbd><kbd>↓</kbd> move · <kbd>Enter</kbd> open · <kbd>Esc</kbd> close</div></div>`;
  document.body.appendChild(p);
  p.addEventListener('mousedown',e=>{if(e.target===p)p.hidden=true});
  const q=p.querySelector('#palq');let items=[],ix=0,seq=0;
  const draw=()=>{$('pall').innerHTML=items.map((it,i)=>`<button type="button" class="${i===ix?'on':''}" data-pi="${i}"><span>${it.ic}</span><span>${it.t}</span><span class="mute small">${it.s||''}</span></button>`).join('')||'<p class="mute" style="padding:10px 14px;margin:0">Type to search.</p>'};
  const go=it=>{if(!it)return;p.hidden=true;it.run()};
  const search=debounce(async()=>{
   const v=q.value.trim().toLowerCase(),my=++seq;
   const tabs=TABS.filter(t=>S.level>=t[3]&&(!v||t[1].toLowerCase().includes(v))).map(t=>({ic:t[2],t:t[1],s:'Section',run:()=>admTab(t[0])}));
   items=tabs;ix=0;draw();
   if(v.length<2)return;
   try{const us=await rpc('admin_list_users',{p_q:v,p_limit:8,p_offset:0,p_filter:'all'});if(my!==seq)return;
    items=tabs.concat(us.map(u=>({ic:'👤',t:esc(u.display_name||u.username),s:'@'+esc(u.username)+(u.banned?' · banned':''),run:()=>openUser(u.id)})));draw()}catch(e){}
  },180);
  q.addEventListener('input',search);
  q.addEventListener('keydown',e=>{
   if(e.key==='ArrowDown'){ix=Math.min(items.length-1,ix+1);draw();e.preventDefault()}
   else if(e.key==='ArrowUp'){ix=Math.max(0,ix-1);draw();e.preventDefault()}
   else if(e.key==='Enter')go(items[ix]);
   else if(e.key==='Escape')p.hidden=true;
  });
  $('pall').addEventListener('click',e=>{const b=e.target.closest('[data-pi]');if(b)go(items[+b.dataset.pi])});
  p._search=search;
 }
 p.hidden=false;const q=$('palq');q.value='';p._search();q.focus();
}
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&S.admin&&!$('adm').hidden){e.preventDefault();openPal()}});

/* user detail */
async function openUser(id){
 $('audc').innerHTML='<p class="mute" style="padding:20px 0">Loading\u2026</p>';$('aud').showModal();
 try{AD.d=await rpc('admin_user_detail',{p_uid:id});drawUser()}
 catch(e){$('audc').innerHTML=`<p class="aerr2" style="padding:20px 0">${esc(e.message)}</p>`}
}
function drawUser(){
 const d=AD.d,p=d.profile,ml=d.my_level,rv=d.review,role=d.level>=4?'owner':d.staff_role;
 const act=(a,t,c='')=>`<button class="${c}" data-ua="${a}">${t}</button>`;
 let acts='';
 if(d.can_act){
  acts+=rv?act('clear','Clear account')+act('endrev','End review, action taken'):act('review','Put under review');
  if(ml>=2){acts+=d.banned?act('unban','Unban'):act('ban','Ban','dng');acts+=act('logout','Sign out everywhere')}
  acts+=act('reset','Reset profile');
  if(ml>=4)acts+=act('del','Delete account','dng');
 }
 $('audc').innerHTML=`<div class="uhb" style="background:${p.banner_url?esc(cssUrl(p.banner_url)):esc(p.banner_color)}"></div>
 <div class="uhi"><div class="avw" style="margin-top:-36px">${av(p)}</div><div><div class="pn">${esc(p.display_name||p.username)}</div><div class="pu">@${esc(p.username)}</div></div></div>
 <div class="chips">${role?chip('Kinetix '+ROLEL[role],'role'):''}${d.banned?chip('Banned'+(d.ban_reason?': '+esc(d.ban_reason):''),'bad'):''}${rv?chip('Under review','warn'):''}</div>
 <div class="ig"><div><span>Email</span>${d.email?esc(d.email):'<i>Hidden</i>'}</div><div><span>Joined</span>${fdate(d.created_at)}</div><div><span>Last sign-in</span>${fdate(d.last_sign_in_at)}</div><div><span>Messages</span>${d.msg_count}</div><div><span>Reports filed</span>${d.reports_filed}</div><div><span>Reports against</span>${d.reports_against.length}</div></div>
 <div class="acts big">${acts||'<span class="mute">You cannot take action on this account.</span>'}</div>
 ${ml>=4&&d.level<4?`<h4>Kinetix role</h4><div class="arow"><select id="aurole" class="asr"><option value="none">No role</option><option value="mod">Mod</option><option value="head_mod">Head Mod</option><option value="admin">Admin</option></select><button class="btn p" data-ua="role" style="white-space:nowrap">Save role</button></div>`:''}
 <h4>Badges</h4><div class="bgrid">${BADGES.map(b=>`<button type="button" ${ml>=3?`data-ub="${b.k}"`:'disabled'} class="${d.badges.includes(b.k)?'on':'lock2'}" title="${esc(b.n)}: ${esc(b.d)}"><img src="${b.s}" alt="${esc(b.n)}"></button>`).join('')}</div>${ml>=3?'<p class="phint">Click a badge to award it or take it away.</p>':''}
 <h4>Servers (${d.servers.length})</h4><p>${d.servers.map(s=>esc(s.name)+(s.owner?' (owner)':'')).join(', ')||'<span class="mute">None</span>'}</p>
 <h4>Reports against this user (${d.reports_against.length})</h4>${d.reports_against.map(r=>`<div class="rrep"><b>${esc(RL[r.reason]||r.reason)}</b> ${chip(esc(r.status))} <span class="mute small">${fdt(r.created_at)}${r.reporter?' \u00b7 by @'+esc(r.reporter):''}</span>${r.context?`<div class="mute small">${esc(r.context)}</div>`:''}${r.message_content?`<div class="rq">${esc(r.message_content)}</div>`:''}${r.details?`<p>${esc(r.details)}</p>`:''}</div>`).join('')||'<p class="mute">None.</p>'}
 <h4>Private notes</h4><textarea id="aun" class="asr" maxlength="1000" placeholder="Add a note only staff can see"></textarea><button class="btn p" data-ua="note">Add note</button>${d.notes.map(n=>`<div class="note2">${esc(n.note)}<div class="mute small">@${esc(n.author||'unknown')} \u00b7 ${fdt(n.at)}</div></div>`).join('')}
 <h4>Recent messages</h4>${d.recent.map(m=>`<div class="am"><div><span class="mute small">#${esc(m.channel)} \u00b7 ${esc(m.server)} \u00b7 ${fdt(m.created_at)}</span><div class="amt">${esc(m.content)}</div></div><button class="dng" data-mid="${m.id}">Delete</button></div>`).join('')||'<p class="mute">No messages.</p>'}`;
 if($('aurole'))$('aurole').value=d.staff_role||'none';
}
$('audc').onclick=async e=>{
 const d=AD.d;if(!d)return;const p=d.profile,id=p.id;
 const ua=e.target.closest('[data-ua]'),ub=e.target.closest('[data-ub]'),um=e.target.closest('[data-mid]');
 try{
  if(ub){const k=ub.dataset.ub;await rpc(d.badges.includes(k)?'admin_revoke_badge':'admin_award_badge',{p_uid:id,p_key:k});if(id===S.me.id)await loadBadges([id])}
  else if(um){if(!confirm('Delete this message?'))return;await rpc('admin_delete_message',{p_id:+um.dataset.mid});if(S.sel.c)loadMsgs(true)}
  else if(ua){
   const a=ua.dataset.ua;
   if(a==='review'){const n=prompt('Put @'+p.username+' under review? They will see a blocked screen showing the reports against them.\n\nInternal note (optional):','');if(n===null)return;await rpc('admin_set_review',{p_uid:id,p_on:true,p_note:n})}
   else if(a==='clear')await rpc('admin_set_review',{p_uid:id,p_on:false,p_outcome:'cleared'});
   else if(a==='endrev')await rpc('admin_set_review',{p_uid:id,p_on:false,p_outcome:'actioned'});
   else if(a==='ban'){const r=prompt('Ban @'+p.username+'? They will be signed out and will see a banned screen.\n\nReason (optional):','');if(r===null)return;await rpc('admin_set_ban',{p_uid:id,p_banned:true,p_reason:r})}
   else if(a==='unban')await rpc('admin_set_ban',{p_uid:id,p_banned:false});
   else if(a==='logout'){if(!confirm('Sign @'+p.username+' out of every device?'))return;await rpc('admin_force_logout',{p_uid:id})}
   else if(a==='reset'){if(!confirm('Clear the picture, banner, bio and status of @'+p.username+'?'))return;await rpc('admin_reset_profile',{p_uid:id})}
   else if(a==='del'){if(prompt('This permanently deletes @'+p.username+' and everything they own.\n\nType their username to confirm:')!==p.username)return;await rpc('admin_delete_user',{p_uid:id});$('aud').close();AD.reload&&AD.reload();return}
   else if(a==='role')await rpc('admin_set_staff_role',{p_uid:id,p_role:$('aurole').value});
   else if(a==='note'){const t=$('aun').value.trim();if(!t)return;await rpc('admin_add_note',{p_uid:id,p_note:t})}
  }else return;
  AD.d=await rpc('admin_user_detail',{p_uid:id});drawUser();AD.reload&&AD.reload();
 }catch(err){alert(err.message)}
};
$('audx').onclick=()=>$('aud').close();


async function aMessages(el){
 el.innerHTML=`<h2>Messages</h2><input id="amq" class="asr" placeholder="Search message text or username" value="${esc(AD.mq)}"><div id="aml"></div>`;
 const load=async()=>{
  AD.mq=$('amq').value.trim();
  try{
   const rows=await rpc('admin_recent_messages',{p_q:AD.mq,p_limit:60});
   $('aml').innerHTML=rows.map(m=>`<div class="am"><div><b>@${esc(m.author)}</b> <span class="mute">in #${esc(m.channel)} \u00b7 ${esc(m.server)} \u00b7 ${fdt(m.created_at)}</span><div class="amt">${esc(m.content)}</div></div><button class="dng" data-mid="${m.id}">Delete</button></div>`).join('')||'<p class="mute">No messages found.</p>';
  }catch(e){$('aml').innerHTML=`<p class="aerr2">${esc(e.message)}</p>`}
 };
 AD.reload=load;$('amq').oninput=debounce(load,300);
 $('aml').onclick=async e=>{
  const b=e.target.closest('[data-mid]');if(!b||!confirm('Delete this message?'))return;
  try{await rpc('admin_delete_message',{p_id:+b.dataset.mid});load();if(S.sel.c)loadMsgs(true)}catch(err){alert(err.message)}
 };
 await load();
}
async function aAnnounce(el){
 el.innerHTML=`<h2>Announcement</h2><p class="mute">Posts a message to #announcements in Core, as you.</p><textarea id="ant" class="asr" rows="5" maxlength="4000" placeholder="Write your announcement"></textarea><div><button class="btn p" id="ans">Post to #announcements</button> <span id="anr" class="mute"></span></div>`;
 $('ans').onclick=async()=>{
  const t=$('ant').value.trim();if(!t)return;
  $('ans').disabled=true;
  try{await rpc('admin_announce',{p_text:t});$('ant').value='';$('anr').textContent='Posted.'}
  catch(e){$('anr').textContent=e.message}
  $('ans').disabled=false;
 };
}
async function aStaff(el){
 const rows=await rpc('admin_list_users',{p_q:'',p_limit:200,p_offset:0,p_filter:'staff'});
 el.innerHTML=`<h2>Staff</h2><p class="mute">Only you can give or remove Kinetix staff roles.<br><b>Mod:</b> handle reports, put accounts under review, delete messages. <b>Head Mod:</b> also ban users and sign people out. <b>Admin:</b> also manage badges, servers and announcements. <b>Owner (you):</b> everything, including roles and deleting accounts.</p>
 <div class="tw"><table class="at"><thead><tr><th>Member</th><th>Role</th><th></th></tr></thead><tbody>${rows.map(u=>`<tr><td><a href="#" data-uid="${u.id}" data-act="view"><b>${esc(u.display_name||u.username)}</b></a><br><span class="mute">@${esc(u.username)}</span></td><td>${u.level>=4?chip('Owner','role'):`<select data-sel="${u.id}" class="asr" style="margin:0;max-width:170px"><option value="mod"${u.staff_role==='mod'?' selected':''}>Mod</option><option value="head_mod"${u.staff_role==='head_mod'?' selected':''}>Head Mod</option><option value="admin"${u.staff_role==='admin'?' selected':''}>Admin</option></select>`}</td><td class="acts">${u.level>=4?'':`<button data-save="${u.id}">Save</button><button class="dng" data-rm="${u.id}">Remove</button>`}</td></tr>`).join('')}</tbody></table></div>
 <h3 style="margin-top:22px">Add a staff member</h3><div class="arow"><input id="asu" class="asr" placeholder="Username" autocomplete="off"><select id="asr" class="asr" style="max-width:170px"><option value="mod">Mod</option><option value="head_mod">Head Mod</option><option value="admin">Admin</option></select><button class="btn p" id="asa" style="white-space:nowrap">Add</button></div><p id="asm" class="mute"></p>`;
 AD.reload=()=>aStaff(el);
 el.onclick=async e=>{
  const v=e.target.closest('[data-act="view"]'),sv=e.target.closest('[data-save]'),rm=e.target.closest('[data-rm]');
  try{
   if(v){e.preventDefault();return openUser(v.dataset.uid)}
   if(sv){await rpc('admin_set_staff_role',{p_uid:sv.dataset.save,p_role:el.querySelector(`[data-sel="${sv.dataset.save}"]`).value});toast('Role saved.')}
   else if(rm){if(!confirm('Remove this person from staff?'))return;await rpc('admin_set_staff_role',{p_uid:rm.dataset.rm,p_role:'none'});aStaff(el)}
  }catch(err){alert(err.message)}
 };
 $('asa').onclick=async()=>{
  const name=$('asu').value.trim().toLowerCase().replace(/^@/,'');if(!name)return;
  try{
   const found=(await rpc('admin_list_users',{p_q:name,p_limit:20,p_offset:0,p_filter:'all'})).find(u=>u.username===name);
   if(!found){$('asm').textContent='No user with that exact username.';return}
   await rpc('admin_set_staff_role',{p_uid:found.id,p_role:$('asr').value});
   aStaff(el);
  }catch(err){$('asm').textContent=err.message}
 };
}

function aScreens(el){
 const card=(k,t,d)=>`<div class="sc"><b style="font-size:18px">${t}</b><span>${d}</span><br><button class="btn p" data-pv="${k}" style="margin-top:10px">Preview</button></div>`;
 el.innerHTML=`<h2>Screens</h2><p class="mute">Preview what users see in each blocked state. Nothing is changed for real. Use the Close preview button at the top right to exit.</p><div class="sg" style="grid-template-columns:repeat(auto-fill,minmax(230px,1fr))">${card('review','Under review','Shown to accounts being reviewed after a report.')}${card('ban','Banned','Shown to banned accounts.')}${card('kick','Kicked: update required','Shown when a forced update is published.')}</div>`;
 el.onclick=e=>{const b=e.target.closest('[data-pv]');if(b)previewScreen(b.dataset.pv)};
}
async function aUpdates(el){
 const {data}=await sb.from('app_updates').select('*').order('version',{ascending:false}).limit(30);
 const latest=data&&data[0];
 el.innerHTML=`<h2>Updates</h2><p class="mute">This page is build <b>${BUILD}</b>. Latest published: <b>${latest?latest.version:'none'}</b>.</p>
 <div class="sc" style="margin-bottom:16px"><h3>Publish an update</h3><input id="aut2" class="asr" placeholder="Title, for example: New friends list" maxlength="120"><textarea id="aun2" class="asr" placeholder="What changed? (optional)" maxlength="2000"></textarea>
 <label class="chk2"><input type="checkbox" id="auf2"><span>Force everyone to refresh. Anyone not on the new build sees the &ldquo;kicked out&rdquo; screen.</span></label>
 <label class="chk2"><input type="checkbox" id="aup2" checked><span>Also post it to #announcements in Core</span></label>
 <p class="mute small">Before forcing an update, set <code>const BUILD=</code> in the Kinetix file to the new version number and re-host it. Otherwise people stay stuck on the update screen after refreshing.</p>
 <button class="btn p" id="aub2" type="button">Publish update</button> <span id="aum2" class="mute"></span></div>
 <h3>History</h3>`+(data||[]).map(u=>`<div class="rc"><b>v${u.version} \u00b7 ${esc(u.title)}</b> ${u.force?chip('Forced','warn'):''}<span class="mute small"> ${fdt(u.created_at)}</span>${u.notes?`<p>${esc(u.notes)}</p>`:''}</div>`).join('');
 $('aub2').onclick=async()=>{
  const title=$('aut2').value.trim(),force=$('auf2').checked;
  if(!title){$('aum2').textContent='Give the update a title.';return}
  const next=(latest?latest.version:0)+1;
  if(force&&!confirm('Forcing an update kicks out everyone who is not on build '+next+', including you.\n\nHave you already re-hosted the file with const BUILD='+next+'?'))return;
  $('aub2').disabled=true;
  try{await rpc('admin_publish_update',{p_title:title,p_notes:$('aun2').value.trim(),p_force:force,p_post:$('aup2').checked});toast('Update v'+next+' published.');aUpdates(el)}
  catch(e){$('aum2').textContent=e.message;$('aub2').disabled=false}
 };
}
