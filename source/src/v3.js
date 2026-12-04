/* =====================================================================
   Kinetix 3: settings window, passwords, uploads, clips, events,
   easter eggs, inbox, friends page, profile extras
   ===================================================================== */
const SETK='kx_set';
let KXSET={};try{KXSET=JSON.parse(localStorage.getItem(SETK)||'{}')}catch(e){}
const getSet=(k,d)=>k in KXSET?KXSET[k]:d;
function setSet(k,v){KXSET[k]=v;try{localStorage.setItem(SETK,JSON.stringify(KXSET))}catch(e){}}
const fmtSize=b=>b<1024?b+' B':b<1048576?Math.round(b/1024)+' KB':(b/1048576).toFixed(1)+' MB';
const reducedMotion=()=>prefs.rm||matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------------------------------------------------------------- settings window */
const SW={tab:'account',built:false};
const SWTABS=[
 ['h','User settings'],
 ['account','My Account','👤'],['profile','My Profile','🎨'],['privacy','Privacy & Safety','🛡️'],
 ['h','App settings'],
 ['appearance','Appearance','🌗'],['mods','Kinetix Mods','🧩'],['voice','Voice & Clips','🎬'],['events','Events','❄️'],['keybinds','Keybinds','⌨️'],['advanced','Advanced','⚙️'],
 ['h','Kinetix staff','staff'],['staff','Staff panel','🛡','staff']
];
function swBuild(){
 if(SW.built)return;SW.built=true;
 const el=document.createElement('div');el.id='setw';el.hidden=true;
 el.innerHTML=`<div class="sww" role="dialog" aria-modal="true" aria-label="Settings"><nav class="swn"><input id="sws" class="asr" placeholder="Search settings" autocomplete="off"><div id="swl"></div><button class="swlo" id="swlo" type="button">↪ Log out</button></nav><main class="swc"><h2 id="swt"></h2><div id="swb"></div></main><button class="swx" id="swx" type="button" aria-label="Close settings">✕</button></div>`;
 document.body.appendChild(el);
 const host=$('swb');
 // persistent panes reuse the existing profile and appearance editors
 const mk=k=>{const d=document.createElement('div');d.className='swp';d.dataset.p=k;d.hidden=true;host.appendChild(d);return d};
 const pp=mk('profile');pp.classList.add('prof-pane');[...$('pdlg').children].forEach(c=>{if(c.tagName!=='H3')pp.appendChild(c)});
 pp.addEventListener('input',prevP);pp.addEventListener('change',prevP);
 const ap=mk('appearance');[...$('adlg').children].forEach(c=>{if(c.tagName!=='H3')ap.appendChild(c)});ap.addEventListener('click',adlgClick);
 mk('mods');mk('dyn');
 el.addEventListener('mousedown',e=>{if(e.target===el)closeSettings()});
 $('swx').onclick=()=>closeSettings();
 $('swlo').onclick=async()=>{if(!confirm('Log out of Kinetix?'))return;closeSettings(true);await sb.auth.signOut()};
 $('sws').addEventListener('input',swNav);
 $('swl').addEventListener('click',e=>{const b=e.target.closest('[data-sw]');if(b)swShow(b.dataset.sw)});
}
function swNav(){
 const q=($('sws').value||'').toLowerCase();
 $('swl').innerHTML=SWTABS.filter(t=>t[3]!=='staff'&&t[2]!=='staff'||S.admin).map(t=>t[0]==='h'?(q?'':`<div class="swh">${t[1]}</div>`):((!q||t[1].toLowerCase().includes(q))?`<button type="button" data-sw="${t[0]}" class="${SW.tab===t[0]?'on':''}"><span aria-hidden="true">${t[2]}</span>${t[1]}</button>`:'')).join('')||'<p class="mute small" style="padding:8px">No settings match.</p>';
}
function openSettings(tab){
 if(!S.me)return;swBuild();
 if(tab==='staff'){openAdmin();return}
 const el=$('setw');el.hidden=false;el.classList.remove('open');void el.offsetWidth;el.classList.add('open');
 document.body.classList.add('swopen');
 swShow(tab||SW.tab||'account');
}
function closeSettings(){const el=$('setw');if(!el||el.hidden)return;el.hidden=true;document.body.classList.remove('swopen');}
function profEditing(){const el=$('setw');return !!el&&!el.hidden&&SW.tab==='profile'}
function swShow(tab){
 if(tab==='staff'){closeSettings();openAdmin();return}
 SW.tab=tab;swNav();
 const t=SWTABS.find(x=>x[0]===tab);$('swt').textContent=t?t[1]:'';
 document.querySelectorAll('#swb .swp').forEach(p=>p.hidden=true);
 const c=$('swb');c.classList.remove('in');void c.offsetWidth;c.classList.add('in');
 if(tab==='profile'){c.querySelector('[data-p="profile"]').hidden=false;loadProfileForm();loadBadges([S.me.id]).then(()=>{if(profEditing()){renderBgrid();prevP()}});return}
 if(tab==='appearance'){c.querySelector('[data-p="appearance"]').hidden=false;syncA();return}
 if(tab==='mods'){const p=c.querySelector('[data-p="mods"]');p.hidden=false;showModsPane(p);return}
 const d=c.querySelector('[data-p="dyn"]');d.hidden=false;d.innerHTML='<p class="mute">Loading…</p>';
 ({account:paneAccount,privacy:panePrivacy,voice:paneVoice,events:paneEvents,keybinds:paneKeys,advanced:paneAdvanced})[tab](d);
}
function openProfile(){openSettings('profile')}
document.addEventListener('keydown',e=>{
 if(e.key!=='Escape')return;
 if(document.querySelector('dialog[open]'))return;
 const lb=$('lbx');if(lb&&!lb.hidden){lb.hidden=true;return}
 const ib=$('inbox');if(ib&&!ib.hidden){ib.hidden=true;return}
 const sw=$('setw');if(sw&&!sw.hidden){closeSettings();return}
 if(!$('adm').hidden&&!($('pal')&&!$('pal').hidden)){$('adm').hidden=true;clearInterval(AD.timer)}
});
$('adm').addEventListener('mousedown',e=>{if(e.target===$('adm')){$('adm').hidden=true;clearInterval(AD.timer)}});
document.addEventListener('mousedown',e=>{const ss=$('ss');if(ss&&e.target===ss)closeSS()});

/* account pane: email, username, password */
async function paneAccount(d){
 const {data:{user}}=await sb.auth.getUser();const m=S.me;
 d.innerHTML=`<div class="swcard acc"><div class="acch">${av(m)}<div><b>${esc(nm(m))}</b><div class="mute">@${esc(m.username)}</div></div></div>
 <div class="kv"><span>Email</span><b>${esc(user&&user.email||'')}</b></div>
 <div class="kv"><span>Member since</span><b>${fdate(m.created_at)}</b></div>
 <label for="acun">Username</label><div class="arow"><input id="acun" class="asr" value="${esc(m.username)}" maxlength="32" autocomplete="off"><button class="btn p" id="acus" type="button">Save</button></div><p class="phint">Letters, numbers, _ and . only. People can always find you by your new name.</p></div>
 <div class="swcard"><h3>Change password</h3>
 <label for="pw0">Current password</label><input id="pw0" class="asr" type="password" autocomplete="current-password">
 <label for="pw1">New password</label><input id="pw1" class="asr" type="password" autocomplete="new-password"><div class="pwm"><i id="pwbar"></i></div><p class="phint" id="pwh">At least 8 characters with a letter and a number.</p>
 <label for="pw2">Repeat new password</label><input id="pw2" class="asr" type="password" autocomplete="new-password">
 <div id="pwe" class="aerr2 small" role="alert"></div><button class="btn p" id="pws" type="button">Change password</button></div>
 <div class="swcard"><h3>Sessions</h3><p class="mute small">Signed in somewhere you don't recognise? Log out everywhere and change your password.</p><div class="row" style="justify-content:flex-start"><button class="btn g bd" id="aclo" type="button">Log out</button><button class="btn dbtn" id="acla" type="button">Log out on all devices</button></div></div>`;
 $('pw1').addEventListener('input',()=>{const v=$('pw1').value,sc=(v.length>=8)+(v.length>=12)+(/[a-z]/i.test(v)&&/\d/.test(v))+(/[^a-z0-9]/i.test(v));$('pwbar').style.width=(sc*25)+'%';$('pwbar').dataset.s=sc});
 $('acus').onclick=async()=>{
  const u=$('acun').value.trim().toLowerCase();
  if(u===S.me.username)return;
  if(!/^[a-z0-9_.]{2,32}$/.test(u))return toast('Usernames are 2–32 characters: letters, numbers, _ or .');
  const {data,error}=await sb.from('profiles').update({username:u}).eq('id',S.me.id).select().single();
  if(error)return toast(/duplicate|unique/i.test(error.message)?'That username is taken.':dbErr(error));
  S.me=data;P[data.id]=data;renderAll();toast('Username changed to @'+u+'.');
 };
 $('pws').onclick=async()=>{
  const e=$('pwe'),b=$('pws'),cur=$('pw0').value,nw=$('pw1').value,rp=$('pw2').value;e.textContent='';
  if(!cur||!nw)return e.textContent='Fill in your current and new password.';
  if(nw.length<8||!/[a-z]/i.test(nw)||!/\d/.test(nw))return e.textContent='Use at least 8 characters with a letter and a number.';
  if(nw!==rp)return e.textContent='The new passwords do not match.';
  if(nw===cur)return e.textContent='Pick a password you have not used here before.';
  b.disabled=true;b.textContent='Checking…';
  try{
   const leaks=await pwnedCount(nw);if(leaks>0)throw new Error('This password has shown up in '+leaks.toLocaleString()+' data leaks. Pick a different one.');
   const {data:{user}}=await sb.auth.getUser();
   const {error:e1}=await sb.auth.signInWithPassword({email:user.email,password:cur});if(e1)throw new Error('Your current password is not right.');
   const {error}=await sb.auth.updateUser({password:nw});if(error)throw error;
   $('pw0').value=$('pw1').value=$('pw2').value='';$('pwbar').style.width='0';toast('Password changed.');
  }catch(err){e.textContent=err.message||'Could not change your password.'}
  finally{b.disabled=false;b.textContent='Change password'}
 };
 $('aclo').onclick=async()=>{closeSettings();await sb.auth.signOut()};
 $('acla').onclick=async()=>{if(!confirm('Log out of Kinetix on every device, including this one?'))return;closeSettings();await sb.auth.signOut({scope:'global'})};
}
/* forgot password + recovery link */
$('afp').onclick=async()=>{
 const email=$('ae').value.trim(),e=$('aerr');
 if(!email){e.style.color='';e.textContent='Type your email above first, then press Forgot password.';return $('ae').focus()}
 $('afp').disabled=true;
 const {error}=await sb.auth.resetPasswordForEmail(email,{redirectTo:location.origin+location.pathname});
 $('afp').disabled=false;
 e.style.color=error?'':'var(--acc)';e.textContent=error?error.message:'If that email has a Kinetix account, a reset link is on its way. Check your spam folder too.';
};
function openRecovery(){
 let d=$('rcv');
 if(!d){d=document.createElement('dialog');d.id='rcv';d.innerHTML=`<h3>Set a new password</h3><p class="mute small" style="margin:-6px 0 12px">You opened a reset link. Choose a new password for your account.</p><input id="rc1" type="password" placeholder="New password" autocomplete="new-password"><input id="rc2" type="password" placeholder="Repeat new password" autocomplete="new-password"><div id="rce" class="aerr2 small" style="min-height:18px;margin-bottom:8px"></div><div class="row"><button class="btn p" id="rcs" type="button">Save password</button></div>`;document.body.appendChild(d);
  $('rcs').onclick=async()=>{const a=$('rc1').value,b=$('rc2').value,e=$('rce');e.textContent='';
   if(a.length<8||!/[a-z]/i.test(a)||!/\d/.test(a))return e.textContent='Use at least 8 characters with a letter and a number.';
   if(a!==b)return e.textContent='The passwords do not match.';
   const leaks=await pwnedCount(a);if(leaks>0)return e.textContent='This password has shown up in data leaks. Pick a different one.';
   const {error}=await sb.auth.updateUser({password:a});if(error)return e.textContent=error.message;
   d.close();history.replaceState(null,'',location.pathname);toast('Password saved. You are logged in.')};
 }
 if(!d.open)d.showModal();
}
/* privacy pane */
async function panePrivacy(d){
 const {data}=await sb.from('user_settings').select('dm_privacy,friend_requests_from').eq('user_id',S.me.id).maybeSingle();
 const s=data||{dm_privacy:'everyone',friend_requests_from:'everyone'};
 await loadBlocks();await ensureP([...BLK]);
 d.innerHTML=`<div class="swcard"><h3>Who can reach you</h3>
 <label for="pvdm">Who can send you direct messages</label><select id="pvdm" class="asr"><option value="everyone">Everyone</option><option value="friends">Only friends</option><option value="nobody">Nobody</option></select>
 <label for="pvfr">Who can send you friend requests</label><select id="pvfr" class="asr"><option value="everyone">Everyone</option><option value="nobody">Nobody</option></select></div>
 <div class="swcard"><h3>Blocked people (${BLK.size})</h3><p class="mute small">Blocked people cannot message you or send friend requests, and their messages are hidden for you.</p><div id="pvbl">${[...BLK].map(id=>{const p=P[id]||{};return `<div class="kv">${av(p,'s')}<b style="flex:1">${esc(nm(p))} <span class="mute">@${esc(p.username||'')}</span></b><button class="btn g bd" data-unb="${id}" type="button">Unblock</button></div>`}).join('')||'<p class="mute">Nobody is blocked.</p>'}</div></div>`;
 $('pvdm').value=s.dm_privacy;$('pvfr').value=s.friend_requests_from;
 const save=async(k,v)=>{const {error}=await sb.from('user_settings').update({[k]:v}).eq('user_id',S.me.id);toast(error?dbErr(error):'Saved.')};
 $('pvdm').onchange=e=>save('dm_privacy',e.target.value);$('pvfr').onchange=e=>save('friend_requests_from',e.target.value);
 $('pvbl').onclick=async e=>{const b=e.target.closest('[data-unb]');if(!b)return;await unblockUser(b.dataset.unb);panePrivacy(d)};
}
/* voice & clips pane */
async function paneVoice(d){
 const sr=!!(window.SpeechRecognition||window.webkitSpeechRecognition),clips=await clipList();
 d.innerHTML=`<div class="swcard"><h3>🎬 Clips</h3><p class="mute small">While you're in a voice channel or call, Kinetix keeps the last moments of the conversation in memory on your device only. Say <b>"Clip it!"</b>, press <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>C</kbd>, or tap 🎬 in the voice bar to save it. Nothing leaves your device unless you share a clip. People in the channel see 🎬 next to your name while clips are on.</p>
 <label class="chk2"><input type="checkbox" id="vcl1"><span>Turn on clips</span></label>
 <label class="chk2"><input type="checkbox" id="vcl2" ${sr?'':'disabled'}><span>Listen for "Clip it!" ${sr?'(uses your browser\'s speech recognition; in Chrome this is sent to Google to turn speech into text)':'(not supported in this browser; use the button or shortcut)'}</span></label>
 <label class="chk2"><input type="checkbox" id="vcl3"><span>Play a sound when a clip is saved</span></label>
 <label class="chk2"><input type="checkbox" id="vcl4"><span>Include the stream picture when you clip while watching or sharing a stream (uses a bit more computer power)</span></label>
 <label class="chk2"><input type="checkbox" id="vcl5"><span>Let other people clip my voice</span></label>
 <label>Clip length</label><div class="seg" id="vcll"><button type="button" data-v="15">15 s</button><button type="button" data-v="30">30 s</button><button type="button" data-v="60">60 s</button></div></div>
 <div class="swcard"><h3>\ud83d\udda5\ufe0f Screen sharing</h3><p class="mute small">Up to 720p at 60 fps. Your upload is only used while someone watches, and it is shared between viewers.</p><label>Your upload speed</label><div class="seg" id="vcup"><button type="button" data-v="low">Slow (4 Mbps)</button><button type="button" data-v="normal">Normal (8 Mbps)</button><button type="button" data-v="high">Fast (15 Mbps)</button></div><label class="chk2"><input type="checkbox" id="vcl6"><span>Share sound with my screen</span></label></div>
 <div class="swcard"><h3>My clips (${clips.length})</h3><div id="vcli">${clips.map(c=>`<div class="clip"><div class="cliph"><b>🎬 ${esc(c.room||'Voice')}</b><span class="mute small">${fdt(c.at)} · ${Math.round(c.secs)} s · ${fmtSize(c.size)}</span></div>${c.kind==='video'?`<video controls preload="metadata" data-clip="${c.id}" class="clipv"></video>`:`<audio controls preload="none" data-clip="${c.id}"></audio>`}<div class="row" style="justify-content:flex-start"><button class="btn g bd" data-cdl="${c.id}" type="button">Download</button><button class="btn g bd" data-csh="${c.id}" type="button">Share in chat</button><a class="btn p" href="clips#post=${c.id}" target="_blank" rel="noopener">Post to Kinetix Clips</a><button class="btn g dng" data-cdel="${c.id}" type="button">Delete</button></div></div>`).join('')||'<p class="mute">No clips yet. Join a voice channel and say "Clip it!".</p>'}</div></div>`;
 $('vcl1').checked=getSet('clips',true);$('vcl2').checked=sr&&getSet('clipVoice',true);$('vcl3').checked=getSet('clipSound',true);
 const len=String(getSet('clipLen',30));[...$('vcll').children].forEach(b=>b.classList.toggle('on',b.dataset.v===len));
 $('vcl1').onchange=e=>{setSet('clips',e.target.checked);if(VC.room){if(e.target.checked)clipStart(VC.local);else clipStop();trackVC();renderSide()}};
 $('vcl2').onchange=e=>{setSet('clipVoice',e.target.checked);if(CLIP.ctx){stopTrigger();if(e.target.checked)startTrigger()}};
 $('vcl3').onchange=e=>setSet('clipSound',e.target.checked);
 $('vcl4').checked=getSet('clipStream',true);$('vcl5').checked=getSet('clipMe',true);$('vcl6').checked=getSet('shareAudio',true);
 $('vcl4').onchange=e=>{setSet('clipStream',e.target.checked);if(!e.target.checked)clipStreamStop();else clipStreamStart()};
 $('vcl5').onchange=e=>{setSet('clipMe',e.target.checked);trackVC();sendHelloAll()};
 $('vcl6').onchange=e=>setSet('shareAudio',e.target.checked);
 const up=getSet('upload','normal');[...$('vcup').children].forEach(b=>b.classList.toggle('on',b.dataset.v===up));
 $('vcup').onclick=e=>{const b=e.target.closest('[data-v]');if(!b)return;setSet('upload',b.dataset.v);[...$('vcup').children].forEach(x=>x.classList.toggle('on',x===b));if(S.share)tuneShare()};
 $('vcll').onclick=e=>{const b=e.target.closest('[data-v]');if(!b)return;setSet('clipLen',+b.dataset.v);[...$('vcll').children].forEach(x=>x.classList.toggle('on',x===b))};
 d.querySelectorAll('audio[data-clip],video[data-clip]').forEach(async a=>{const c=await clipGet(+a.dataset.clip);if(c)a.src=URL.createObjectURL(c.blob)});
 $('vcli').onclick=async e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.cdl){const c=await clipGet(+b.dataset.cdl);if(!c)return;const a=document.createElement('a');a.href=URL.createObjectURL(c.blob);a.download='kinetix-clip-'+new Date(c.at).toISOString().slice(0,19).replace(/[:T]/g,'-')+(c.kind==='video'?'.webm':'.wav');a.click()}
  else if(b.dataset.cdel){if(!confirm('Delete this clip?'))return;await clipDel(+b.dataset.cdel);paneVoice(d)}
  else if(b.dataset.csh){
   if(!(S.home?S.dmSel:curChan()))return toast('Open a channel or DM first, then share the clip.');
   const c=await clipGet(+b.dataset.csh);if(!c)return;
   closeSettings();addFiles([c.kind==='video'?new File([c.blob],'clip-'+Math.round(c.secs)+'s.webm',{type:'video/webm'}):new File([c.blob],'clip-'+Math.round(c.secs)+'s.wav',{type:'audio/wav'})]);
   if(!$('inp').value.trim())$('inp').value='🎬 Clip from '+(c.room||'voice');growInp();$('inp').focus();toast('Clip attached. Press Enter to send.');
  }
 };
}
/* events pane */
function paneEvents(d){
 d.innerHTML=EVENTS.map(ev=>{const st=evStatus(ev);return `<div class="swcard evc ${st.live?"evlive":""}"><div class="evh"><span class="evi">${ev.icon}</span><div><b>${esc(ev.name)}</b><div class="mute small">${esc(ev.when)}</div></div><span class="chip ${st.live?'role':''}">${st.label}</span></div><p class="mute small">${esc(ev.desc)}</p>${ev.id==='winter'?`<label class="chk2"><input type="checkbox" id="evs1"><span>Let it snow</span></label><label class="chk2"><input type="checkbox" id="evs3"><span>Santa hat on the Kinetix logo</span></label><label>Snow amount</label><div class="seg" id="evs2"><button type="button" data-v="light">Light</button><button type="button" data-v="normal">Normal</button><button type="button" data-v="blizzard">Blizzard</button></div>${st.live?'':'<p class="mute small">These switches apply while the event is on.</p>'}`:''}</div>`}).join('')+`<p class="mute small">More seasonal events are on the way. Turning on "Reduce motion" in Appearance switches snow off.</p>`;
 $('evs1').checked=getSet('snow',true);$('evs3').checked=getSet('hat',true);
 const amt=getSet('snowAmt','normal');[...$('evs2').children].forEach(b=>b.classList.toggle('on',b.dataset.v===amt));
 $('evs1').onchange=e=>{setSet('snow',e.target.checked);applyEvents()};
 $('evs3').onchange=e=>{setSet('hat',e.target.checked);applyEvents()};
 $('evs2').onclick=e=>{const b=e.target.closest('[data-v]');if(!b)return;setSet('snowAmt',b.dataset.v);[...$('evs2').children].forEach(x=>x.classList.toggle('on',x===b));applyEvents(true)};
}
function paneKeys(d){
 const K=[['Enter','Send message'],['Shift + Enter','New line'],['Alt + ↑ / ↓','Previous / next channel'],['Alt + Shift + ↑ / ↓','Previous / next server'],['Ctrl + Shift + C','Clip it! (in voice)'],['Esc','Close a window or menu'],['Ctrl + K','Search (staff panel)'],['Ctrl + V','Paste images or files into the message box']];
 d.innerHTML=`<div class="swcard">${K.map(([k,v])=>`<div class="kv"><span>${esc(v)}</span><b>${k.split(' + ').map(x=>`<kbd>${esc(x)}</kbd>`).join(' + ')}</b></div>`).join('')}</div><div class="swcard"><h3>Chat commands</h3>${[['/shrug','¯\\_(ツ)_/¯'],['/tableflip','(╯°□°)╯︵ ┻━┻'],['/unflip','┬─┬ノ( º _ ºノ)'],['/lenny','( ͡° ͜ʖ ͡°)']].map(([c,v])=>`<div class="kv"><span><kbd>${c}</kbd></span><b>${esc(v)}</b></div>`).join('')}<p class="mute small">There might be a few more. 👀</p></div>`;
}
function paneAdvanced(d){
 d.innerHTML=`<div class="swcard"><div class="kv"><span>Kinetix build</span><b>${BUILD}</b></div><div class="kv"><span>Your user ID</span><b class="mono">${esc(S.me.id)}</b><button class="btn g bd" id="adcp" type="button">Copy</button></div><div class="kv"><span>Version</span><b>${MOBILE?'Mobile':'Desktop'}</b><a class="btn g bd" href="${MOBILE?'app.html?desktop=1':'mobile.html'}">${MOBILE?'Use desktop version':'Use mobile version'}</a></div></div>
 <div class="swcard"><h3>Reset</h3><p class="mute small">Clears settings saved in this browser (appearance, mods, events, pinned DMs). Your account and messages are not touched.</p><button class="btn dbtn" id="adrs" type="button">Reset local settings</button></div>`;
 $('adcp').onclick=async()=>{try{await navigator.clipboard.writeText(S.me.id);toast('Copied.')}catch(e){}};
 $('adrs').onclick=()=>{if(!confirm('Reset all Kinetix settings saved in this browser?'))return;try{Object.keys(localStorage).filter(k=>k.startsWith('kx_')).forEach(k=>localStorage.removeItem(k))}catch(e){}location.reload()};
}

/* ---------------------------------------------------------------- attachments: files and GIFs */
const ATT={pend:[],busy:false,url:{},seq:0};
const MAXF=25*1048576;
const attKind=t=>/^image\//.test(t||'')?'image':/^video\//.test(t||'')?'video':/^audio\//.test(t||'')?'audio':'file';
async function ensureAtts(list){
 const now=Date.now(),need=[...new Set((list||[]).flatMap(m=>(m&&m.attachments)||[]).map(a=>a&&a.path).filter(p=>p&&!(ATT.url[p]&&ATT.url[p].exp>now+60000)))];
 if(!need.length)return;
 try{const {data}=await sb.storage.from('attachments').createSignedUrls(need,86400);(data||[]).forEach(r=>{if(r.signedUrl)ATT.url[r.path]={u:r.signedUrl,exp:now+86000000}})}catch(e){}
}
const attUrl=p=>{const c=ATT.url[p];return c&&c.exp>Date.now()?c.u:''};
function attHTML(m){
 const as=(m.attachments||[]).filter(a=>a&&a.path);if(!as.length)return '';
 const media=as.filter(a=>attKind(a.type)==='image'),rest=as.filter(a=>attKind(a.type)!=='image');
 return `<div class="atts">${media.length?`<div class="attg n${Math.min(media.length,4)}">${media.map(a=>{const u=attUrl(a.path),gif=/gif/i.test(a.type);return `<button type="button" class="atti" data-lb="${esc(a.path)}" data-nm="${esc(a.name)}" ${a.w&&a.h?`style="aspect-ratio:${a.w}/${a.h}"`:''} aria-label="Open image ${esc(a.name)}"><img data-ap="${esc(a.path)}" ${u?`src="${esc(u)}"`:''} alt="${esc(a.name)}" loading="lazy">${gif?'<span class="gifb">GIF</span>':''}</button>`}).join('')}</div>`:''}${rest.map(a=>{const u=attUrl(a.path),k=attKind(a.type);
  if(k==='video')return `<video class="attv" controls preload="metadata" data-ap="${esc(a.path)}" ${u?`src="${esc(u)}"`:''}></video>`;
  if(k==='audio')return `<div class="atta"><span>${/clip/i.test(a.name)?'🎬':'🎵'} ${esc(a.name)} <span class="mute small">${fmtSize(a.size||0)}</span></span><audio controls preload="none" data-ap="${esc(a.path)}" ${u?`src="${esc(u)}"`:''}></audio></div>`;
  const ext=(String(a.name).split('.').pop()||'file').slice(0,4).toUpperCase();
  return `<a class="attf" data-aph="${esc(a.path)}" ${u?`href="${esc(u)}"`:''} download="${esc(a.name)}" target="_blank" rel="noopener"><span class="fext">${esc(ext)}</span><span class="fnm"><b>${esc(a.name)}</b><small>${fmtSize(a.size||0)}</small></span><span aria-hidden="true">⬇</span></a>`}).join('')}</div>`;
}
function msgBody(m){
 if(BLK.has(m.user_id)&&!(S.reveal&&S.reveal.has(m.id)))return `<div class="tx blkm"><button type="button" data-reveal="${m.id}">🚫 Message from someone you blocked · Show</button></div>`;
 return (m.content?`<div class="tx">${fmt(m.content)}</div>`:'')+attHTML(m);
}
async function fillAtts(root){
 const els=[...root.querySelectorAll('[data-ap]:not([src]),[data-aph]:not([href])')];if(!els.length)return;
 const paths=[...new Set(els.map(e=>e.dataset.ap||e.dataset.aph))];
 await ensureAtts([{attachments:paths.map(path=>({path}))}]);
 els.forEach(e=>{const u=attUrl(e.dataset.ap||e.dataset.aph);if(!u)return;if(e.dataset.ap)e.src=u;else e.href=u});
}
function addFiles(files){
 for(const f of files){
  if(ATT.pend.length>=10){toast('You can attach up to 10 files at once.');break}
  if(f.size>MAXF){toast(f.name+' is over 25 MB.');continue}
  const it={id:++ATT.seq,file:f,url:/^(image|video)\//.test(f.type)?URL.createObjectURL(f):null};
  if(/^image\//.test(f.type)){const im=new Image();im.onload=()=>{it.w=im.naturalWidth;it.h=im.naturalHeight};im.src=it.url}
  ATT.pend.push(it);
 }
 renderTray();
}
function renderTray(){
 const t=$('attTray');t.hidden=!ATT.pend.length;
 t.innerHTML=ATT.pend.map(it=>`<div class="ach ${ATT.busy?'busy':''}" data-aid="${it.id}">${it.url&&/^image/.test(it.file.type)?`<img src="${it.url}" alt="">`:it.url?`<video src="${it.url}" muted></video>`:`<span class="fext">${esc((it.file.name.split('.').pop()||'').slice(0,4).toUpperCase()||'FILE')}</span>`}<div class="achn"><b>${esc(it.file.name)}</b><small>${fmtSize(it.file.size)}${/gif/i.test(it.file.type)?' · GIF':''}</small></div>${ATT.busy?'<i class="spin"></i>':`<button type="button" data-arm="${it.id}" aria-label="Remove ${esc(it.file.name)}">✕</button>`}</div>`).join('');
}
async function uploadAtts(list){
 ATT.busy=true;renderTray();
 try{
  const out=[];
  for(const it of list){
   const f=it.file,safe=f.name.replace(/[^\w.\-]+/g,'_').slice(-80)||'file',path=`${S.me.id}/${Date.now()}-${Math.random().toString(36).slice(2,8)}-${safe}`;
   const {error}=await sb.storage.from('attachments').upload(path,f,{contentType:f.type||'application/octet-stream',cacheControl:'31536000'});
   if(error)throw new Error('Could not upload '+f.name+': '+error.message);
   out.push({path,name:f.name.slice(0,120),size:f.size,type:f.type||'application/octet-stream',...(it.w?{w:it.w,h:it.h}:{})});
  }
  await ensureAtts([{attachments:out}]);
  list.forEach(it=>{if(it.url)URL.revokeObjectURL(it.url)});
  ATT.pend=ATT.pend.filter(x=>!list.includes(x));
  return out;
 }finally{ATT.busy=false;renderTray()}
}
$('attBtn').onclick=()=>$('attIn').click();
$('attIn').onchange=e=>{addFiles([...e.target.files]);e.target.value='';$('inp').focus()};
$('attTray').onclick=e=>{const b=e.target.closest('[data-arm]');if(!b||ATT.busy)return;const i=ATT.pend.findIndex(x=>x.id===+b.dataset.arm);if(i>=0){const it=ATT.pend[i];if(it.url)URL.revokeObjectURL(it.url);ATT.pend.splice(i,1)}renderTray()};
$('inp').addEventListener('paste',e=>{const fs=[...(e.clipboardData&&e.clipboardData.files)||[]];if(fs.length&&!$('inp').disabled){e.preventDefault();addFiles(fs)}});
(()=>{const main=document.querySelector('.main');let dz=document.createElement('div');dz.id='dropz';dz.hidden=true;dz.innerHTML='<div><span>📁</span><b>Drop to upload</b><small>Images, GIFs, videos and files up to 25 MB</small></div>';main.appendChild(dz);let n=0;
 main.addEventListener('dragenter',e=>{if(!e.dataTransfer||![...e.dataTransfer.types].includes('Files')||$('inp').disabled)return;n++;dz.hidden=false});
 main.addEventListener('dragover',e=>{if(!dz.hidden)e.preventDefault()});
 main.addEventListener('dragleave',()=>{if(--n<=0){n=0;dz.hidden=true}});
 main.addEventListener('drop',e=>{if(dz.hidden)return;e.preventDefault();n=0;dz.hidden=true;addFiles([...e.dataTransfer.files]);$('inp').focus()});
})();
/* image lightbox */
function openLightbox(path,name){
 let b=$('lbx');if(!b){b=document.createElement('div');b.id='lbx';b.hidden=true;document.body.appendChild(b);b.addEventListener('click',e=>{if(!e.target.closest('a'))b.hidden=true})}
 const u=attUrl(path);if(!u)return;
 b.innerHTML=`<img src="${esc(u)}" alt="${esc(name)}"><div class="lbb"><span>${esc(name)}</span><a href="${esc(u)}" target="_blank" rel="noopener">Open original</a><a href="${esc(u)}" download="${esc(name)}">Download</a></div>`;b.hidden=false;
}
$('msgs').addEventListener('click',e=>{
 const lb=e.target.closest('[data-lb]');if(lb){e.stopPropagation();return openLightbox(lb.dataset.lb,lb.dataset.nm)}
 const rv=e.target.closest('[data-reveal]');if(rv){e.stopPropagation();(S.reveal=S.reveal||new Set()).add(+rv.dataset.reveal||rv.dataset.reveal);return renderMsgs(true)}
 const ft=e.target.closest('[data-ft]');if(ft){e.stopPropagation();S.ftab=ft.dataset.ft;return renderHomeMain()}
 const ub=e.target.closest('[data-unb]');if(ub){e.stopPropagation();return unblockUser(ub.dataset.unb)}
 const fa=e.target.closest('[data-fadd]');if(fa){e.stopPropagation();return addFriend(fa.dataset.fadd).then(()=>renderFindResults())}
},true);

/* ---------------------------------------------------------------- blocking */
const BLK=new Set();
async function loadBlocks(){if(!S.me)return;const {data}=await sb.from('blocks').select('blocked_id').eq('blocker_id',S.me.id);BLK.clear();(data||[]).forEach(r=>BLK.add(r.blocked_id))}
async function blockUser(id){
 const p=P[id]||{};if(!confirm('Block @'+(p.username||'this user')+'? They will not be able to message you or send friend requests, and their messages are hidden for you.'))return;
 const {error}=await sb.from('blocks').insert({blocker_id:S.me.id,blocked_id:id});if(error&&!/duplicate/i.test(error.message))return toast(dbErr(error));
 BLK.add(id);toast('@'+(p.username||'user')+' is blocked.');renderMsgs(true);if(S.home&&!S.dmSel)renderHomeMain();
}
async function unblockUser(id){
 const {error}=await sb.from('blocks').delete().eq('blocker_id',S.me.id).eq('blocked_id',id);if(error)return toast(dbErr(error));
 BLK.delete(id);toast('Unblocked.');renderMsgs(true);if(S.home&&!S.dmSel)renderHomeMain();
}
$('ucb').onclick=()=>{const id=$('ucr').dataset.uid;$('ucard').close();if(BLK.has(id))unblockUser(id);else blockUser(id)};
new MutationObserver(()=>{const id=$('ucr').dataset.uid;if($('ucard').open){$('ucb').hidden=!id||id===S.me?.id;$('ucb').textContent=BLK.has(id)?'Unblock':'Block'}}).observe($('ucard'),{attributes:true,attributeFilter:['open']});

/* ---------------------------------------------------------------- home: DMs, friends, find people */
const pins=()=>{try{return JSON.parse(localStorage.getItem('kx_pins')||'[]')}catch(e){return []}};
function togglePin(cid){const p=pins(),i=p.indexOf(cid);if(i>=0)p.splice(i,1);else p.unshift(cid);try{localStorage.setItem('kx_pins',JSON.stringify(p.slice(0,20)))}catch(e){}renderHomeSide()}
const npClass=p=>p&&p.nameplate&&p.nameplate!=='none'?` np np-${esc(p.nameplate)}`:'';
function renderHomeSide(){
 const oc=$('side').querySelector('.chs'),keepTop=oc?oc.scrollTop:0,n=S.fr.inc.length,pp=pins();
 const dms=[...S.dms].sort((a,b)=>(pp.includes(b.id)-pp.includes(a.id))||0);
 $('side').innerHTML=`<h2>Direct messages</h2><div class="chs"><button class="ch ${!S.dmSel&&S.ftab!=='find'?'on':''}" id="frTab"><span aria-hidden="true">👥</span>Friends${n?`<span class="n">${n}</span>`:''}</button><button class="ch ${!S.dmSel&&S.ftab==='find'?'on':''}" id="frFind"><span aria-hidden="true">🔍</span>Find people</button><div class="lbl">Direct messages</div>`+(dms.map(d=>{const q=P[d.other]||{},pin=pp.includes(d.id);return `<div class="dmw"><button class="ch dmrow ${d.id===S.dmSel?'on':''} ${d.unread?'unread':''}${npClass(q)}" data-dm="${d.id}"><span class="avw">${av(q,'s')}<span class="pst" style="background:${STAT[liveStatus(d.other)][1]}"></span></span><span class="dmn">${esc(nm(q))}</span>${d.unread?`<span class="n">${d.unread}</span>`:''}</button><button class="dmpin ${pin?'on':''}" data-pin="${d.id}" title="${pin?'Unpin':'Pin'}" aria-label="${pin?'Unpin':'Pin'} conversation">📌</button></div>`}).join('')||'<p class="mute" style="padding:6px 10px;font-size:13px">No conversations yet. Add a friend, or open someone’s profile and press Message.</p>')+`</div>${meBar()}`;
 const nc=$('side').querySelector('.chs');if(nc)nc.scrollTop=keepTop;kxAfterSide();
}
const mascot=(t,s)=>`<div class="empty"><div class="mfl"><div class="logo mlogo" aria-hidden="true">K</div><span class="zz">z<sup>z</sup></span></div><b>${esc(t)}</b><p class="mute">${esc(s)}</p></div>`;
function renderHomeMain(){
 const el=$('msgs');$('inp').disabled=true;$('inp').placeholder='';$('cht').textContent='';
 const tab=S.ftab||'online';$('chn').textContent=tab==='find'?'Find people':'Friends';
 if(tab==='find')return renderFind(el);
 const tabs=[['online','Online'],['all','All'],['pending','Pending',S.fr.inc.length],['blocked','Blocked'],['add','Add Friend']];
 const head=`<div class="ftabs"><span class="fth">👥 Friends</span>${tabs.map(([k,l,n])=>`<button type="button" class="ftb ${k==='add'?'add':''} ${tab===k?'on':''}" data-ft="${k}">${l}${n?` <span class="n">${n}</span>`:''}</button>`).join('')}</div>`;
 const row=(id,btns)=>{const q=P[id]||{};return `<div class="fr${npClass(q)}" data-nm="${esc((nm(q)+' '+(q.username||'')).toLowerCase())}"><div class="frl" data-u="${id}"><span class="avw">${av(q,'s')}<span class="pst" style="background:${STAT[liveStatus(id)][1]}"></span></span><div><b>${esc(nm(q))}</b><div class="mute small">@${esc(q.username||'')} · ${STAT[liveStatus(id)][0]}</div></div></div><div class="frb">${btns}</div></div>`};
 let body='';
 if(tab==='add')body=`<div class="fadd"><h2>Add a friend</h2><p class="mute">Type their Kinetix username to send a friend request.</p><div class="arow"><input id="fan" class="asr" placeholder="username" autocomplete="off" maxlength="32"><button class="btn p" id="fab" style="white-space:nowrap">Send request</button></div></div>`;
 else{
  const msgB=id=>`<button class="btn p" data-fm="${id}">Message</button><button class="btn g" data-fx="${id}">Remove</button>`;
  let list='',cnt=0,label='';
  if(tab==='online'){const ids=S.fr.acc.filter(id=>liveStatus(id)!=='offline');cnt=ids.length;label='Online';list=ids.map(id=>row(id,msgB(id))).join('')}
  else if(tab==='all'){const ids=[...S.fr.acc].sort((a,b)=>(liveStatus(a)==='offline')-(liveStatus(b)==='offline'));cnt=ids.length;label='All friends';list=ids.map(id=>row(id,msgB(id))).join('')}
  else if(tab==='pending'){cnt=S.fr.inc.length+S.fr.out.length;label='Pending';list=(S.fr.inc.length?'<h3>Incoming</h3>'+S.fr.inc.map(id=>row(id,`<button class="btn p" data-fa="${id}">Accept</button><button class="btn g" data-fx="${id}">Decline</button>`)).join(''):'')+(S.fr.out.length?'<h3>Sent</h3>'+S.fr.out.map(id=>row(id,`<button class="btn g" data-fx="${id}">Cancel</button>`)).join(''):'')}
  else if(tab==='blocked'){const ids=[...BLK];cnt=ids.length;label='Blocked';list=ids.map(id=>row(id,`<button class="btn g" data-unb="${id}">Unblock</button>`)).join('')}
  const empty={online:['Nobody’s online right now','Your friends are taking a break. Say hi and they’ll see it later.'],all:['No friends yet','Add someone by username, or find people to chat with.'],pending:['No pending requests','Friend requests you send or get show up here.'],blocked:['Nobody is blocked','People you block show up here.']}[tab];
  body=`<input id="fsq" class="asr" placeholder="Search" autocomplete="off" value="${esc(S.fq||'')}"><h3 class="fcnt">${label} — ${cnt}</h3>${list||mascot(empty[0],empty[1])}${!list&&tab!=='blocked'?'<p style="text-align:center"><button class="btn p" data-ft="add">Add Friend</button></p>':''}`;
 }
 el.innerHTML=`<div class="fp">${head}${body}</div>`;
 const fq=$('fsq');if(fq){const f=()=>{const q=fq.value.toLowerCase();S.fq=fq.value;el.querySelectorAll('.fr[data-nm]').forEach(r=>r.hidden=!!q&&!r.dataset.nm.includes(q))};fq.addEventListener('input',f);f();if(S.fqFocus){fq.focus();fq.setSelectionRange(fq.value.length,fq.value.length)}fq.addEventListener('focus',()=>S.fqFocus=true);fq.addEventListener('blur',()=>S.fqFocus=false)}
 kxAfterFr();
}
function renderFind(el){
 el.innerHTML=`<div class="fp"><div class="ftabs"><span class="fth">🔍 Find people</span></div><p class="mute">Search for anyone on Kinetix by username or display name.</p><input id="fpq" class="asr" placeholder="Search people" autocomplete="off" value="${esc(S.fpq||'')}"><div id="fpr"></div></div>`;
 const q=$('fpq');q.addEventListener('input',debounce(()=>{S.fpq=q.value.trim();renderFindResults()},250));q.focus();q.setSelectionRange(q.value.length,q.value.length);renderFindResults();
}
async function renderFindResults(){
 const box=$('fpr');if(!box)return;const q=(S.fpq||'').replace(/[,()%*\\]/g,'').trim();
 if(q.length<2){box.innerHTML=mascot('Find your people','Type at least 2 letters to search.');return}
 box.innerHTML='<p class="mute">Searching…</p>';
 const {data,error}=await sb.from('profiles').select('*').or(`username.ilike.%${q}%,display_name.ilike.%${q}%`).neq('id',S.me.id).limit(20);
 if(error){box.innerHTML=`<p class="aerr2">${esc(error.message)}</p>`;return}
 (data||[]).forEach(p=>P[p.id]=p);
 box.innerHTML=(data||[]).map(p=>{const st=frState(p.id),btn=st==='friends'?'<span class="chip">Friends</span>':st==='outgoing'?'<span class="chip">Request sent</span>':st==='incoming'?`<button class="btn p" data-fa="${p.id}">Accept</button>`:`<button class="btn p" data-fadd="${p.id}">Add friend</button>`;return `<div class="fr${npClass(p)}"><div class="frl" data-u="${p.id}"><span class="avw">${av(p,'s')}</span><div><b>${esc(nm(p))}</b><div class="mute small">@${esc(p.username)}</div></div></div><div class="frb">${btn}<button class="btn g" data-fm="${p.id}">Message</button></div></div>`}).join('')||mascot('Nobody found','Try a different name.');
}
function renderDM(keep){
 const d=S.dms.find(x=>x.id===S.dmSel),el=$('msgs'),q=d?(P[d.other]||{}):{};
 $('inp').disabled=false;$('chn').textContent='@ '+(q.username||'');{const stl=d?STAT[liveStatus(d.other)][0]:'';$('cht').textContent=nm(q)+(stl?' · '+stl:'')}$('inp').placeholder='Message @'+(q.username||'');
 if(S.loading&&!S.dmMsgs.length){el.innerHTML=skel();return}
 const near=el.scrollHeight-el.scrollTop-el.clientHeight<160;
 let h=`<div class="welcome"><div style="margin-bottom:10px">${av(q)}</div><h1>${esc(nm(q))}</h1><p>This is the start of your conversation with @${esc(q.username||'')}.</p>${BLK.has(q.id)?'<p class="aerr2">You blocked this person. <button class="btn g bd" data-unb="'+esc(q.id)+'">Unblock</button></p>':''}</div>`,prev=null;
 S.dmMsgs.forEach(m=>{
  const u=P[m.user_id]||{},first=!prev||prev.user_id!==m.user_id||new Date(m.created_at)-new Date(prev.created_at)>300000;prev=m;
  h+=`<div class="m ${first?'first':''} ${S.rendered.has(m.id)?'':'fresh'} ${m.tmp?'tmp':''}" data-mid="${m.id}">${first?av(u):`<div class="gut">${time(m.created_at)}</div>`}<div><div>${first?`<span class="h" data-u="${esc(m.user_id)}" style="color:${esc(u.accent_color||'inherit')}">${esc(nm(u))}<time>${time(m.created_at)}</time></span>`:''}</div>${msgBody(m)}</div></div>`;
 });
 el.innerHTML=h;fillAtts(el);S.dmMsgs.forEach(m=>S.rendered.add(m.id));
 if(S.jump||(!keep&&near))el.scrollTo({top:el.scrollHeight,behavior:S.jump?'auto':'smooth'});
 if(!S.loading)S.jump=false;
}

/* ---------------------------------------------------------------- inbox */
const inboxCount=()=>Object.values(S.unread||{}).reduce((a,b)=>a+(b||0),0)+(S.dmUnread||0)+((S.fr&&S.fr.inc.length)||0);
const IBX={tab:'foryou'};
function openInbox(){
 let b=$('inbox');
 if(!b){b=document.createElement('div');b.id='inbox';b.hidden=true;b.innerHTML='<div class="ibw" role="dialog" aria-label="Inbox"><div class="ibh"><h3>📥 Inbox</h3><button class="ico" id="ibx" aria-label="Close">✕</button></div><div class="seg ibt" id="ibt"></div><div id="ibc"></div></div>';document.body.appendChild(b);
  b.addEventListener('mousedown',e=>{if(e.target===b)b.hidden=true});
  b.addEventListener('click',async e=>{
   if(e.target.id==='ibx')return b.hidden=true;
   const t=e.target.closest('[data-ib]');if(t){IBX.tab=t.dataset.ib;return drawInbox()}
   const go=e.target.closest('[data-go-c]');if(go){b.hidden=true;return openChan(go.dataset.goS,go.dataset.goC)}
   const gd=e.target.closest('[data-go-dm]');if(gd){b.hidden=true;return openDM(gd.dataset.goDm)}
   const fa=e.target.closest('[data-ifa]');if(fa){await acceptFriend(fa.dataset.ifa);return drawInbox()}
   const fx=e.target.closest('[data-ifx]');if(fx){await removeFriend(fx.dataset.ifx);return drawInbox()}
   if(e.target.id==='ibmr')return markAllRead();
  });
 }
 b.hidden=false;drawInbox();
}
async function drawInbox(){
 const un=Object.entries(S.unread||{}).filter(([,n])=>n>0),dmu=S.dms.filter(d=>d.unread>0),tot=un.reduce((a,[,n])=>a+n,0)+dmu.reduce((a,d)=>a+d.unread,0);
 $('ibt').innerHTML=[['foryou','For you'],['mentions','Mentions'],['unreads','Unreads',tot]].map(([k,l,n])=>`<button type="button" data-ib="${k}" class="${IBX.tab===k?'on':''}">${l}${n?` <span class="n">${n}</span>`:''}</button>`).join('');
 const c=$('ibc'),chanOf=cid=>{for(const [sid,cs] of Object.entries(S.chans)){const ch=cs.find(x=>x.id===cid);if(ch)return {sid,ch,srv:S.servers.find(s=>s.id===sid)}}return null};
 const done=t=>mascot(t,'You’re all caught up.');
 if(IBX.tab==='unreads'){
  c.innerHTML=(tot?'<button class="lnk" id="ibmr" type="button">✓ Mark all read</button>':'')+(un.map(([cid,n])=>{const x=chanOf(cid);return x?`<button class="ibi" data-go-s="${x.sid}" data-go-c="${cid}"><b>#${esc(x.ch.name)}</b><span class="mute small">${esc(x.srv?x.srv.name:'')}</span><span class="n">${n}</span></button>`:''}).join('')+dmu.map(d=>{const q=P[d.other]||{};return `<button class="ibi" data-go-dm="${d.id}">${av(q,'s')}<b>${esc(nm(q))}</b><span class="mute small">Direct message</span><span class="n">${d.unread}</span></button>`}).join('')||done('No unreads'));
  return;
 }
 const reqs=S.fr.inc.map(id=>{const q=P[id]||{};return `<div class="ibi">${av(q,'s')}<b>${esc(nm(q))}</b><span class="mute small">wants to be friends</span><span class="frb"><button class="btn p" data-ifa="${id}">Accept</button><button class="btn g" data-ifx="${id}">Ignore</button></span></div>`}).join('');
 c.innerHTML=(IBX.tab==='foryou'&&reqs?reqs:'')+'<p class="mute small">Loading mentions…</p>';
 const u=S.me.username.replace(/[\\%_]/g,m=>'\\'+m);
 const {data}=await sb.from('messages').select('id,channel_id,user_id,content,created_at').ilike('content','%@'+u+'%').neq('user_id',S.me.id).order('id',{ascending:false}).limit(IBX.tab==='foryou'?6:30);
 const ms=(data||[]).filter(m=>chanOf(m.channel_id)&&!BLK.has(m.user_id));await ensureP(ms.map(m=>m.user_id));
 const mh=ms.map(m=>{const x=chanOf(m.channel_id),p=P[m.user_id]||{};return `<button class="ibi ibm" data-go-s="${x.sid}" data-go-c="${m.channel_id}">${av(p,'s')}<span class="ibmt"><span><b>${esc(nm(p))}</b> <span class="mute small">in #${esc(x.ch.name)} · ${fdt(m.created_at)}</span></span><span class="ibmc">${fmt(m.content)}</span></span></button>`}).join('');
 if(!$('inbox')||$('inbox').hidden)return;
 c.innerHTML=IBX.tab==='foryou'?((reqs||mh)?(reqs+(mh?'<h4>Recent mentions</h4>'+mh:'')):done('Nothing new')):(mh||done('No mentions'));
}
function markAllRead(){
 S.unread={};S.dms.forEach(d=>{if(d.unread&&d.last){d.unread=0;sb.from('dm_participants').update({last_read_message_id:d.last.id}).eq('conversation_id',d.id).eq('user_id',S.me.id).then(()=>{})}});
 S.dmUnread=0;renderRail();renderSide();drawInbox();toast('All caught up.');
}

/* ---------------------------------------------------------------- profile extras: frames, nameplates, card style, links */
const FRAMES=[['none','None'],['neon','Neon'],['halo','Halo'],['crown','Crown'],['flames','Flames'],['rainbow','Rainbow'],['frost','Frost'],['hearts','Hearts'],['gold','Gold']];
const NAMEPLATES=[['none','None'],['sunset','Sunset'],['ocean','Ocean'],['aurora','Aurora'],['galaxy','Galaxy'],['lava','Lava'],['forest','Forest'],['candy','Candy'],['midnight','Midnight'],['gold','Gold']];
function profExtra(){
 const links=[...document.querySelectorAll('#plinks .plr')].map(r=>({label:r.querySelector('.pll').value.trim().slice(0,24),url:r.querySelector('.plu').value.trim().slice(0,300)})).filter(l=>/^https?:\/\/[^\s]{3,}$/i.test(l.url)).slice(0,5);
 return {avatar_frame:$('pfr').value||'none',nameplate:$('pnp').value||'none',card_style:$('pcs2').value||'solid',links};
}
function fillProfExtra(m){
 $('pfr').value=m.avatar_frame||'none';$('pnp').value=m.nameplate||'none';$('pcs2').value=m.card_style||'solid';
 const ls=Array.isArray(m.links)?m.links:[];
 $('plinks').innerHTML=Array.from({length:5},(_,i)=>{const l=ls[i]||{};return `<div class="plr"><input class="pll" placeholder="Label" maxlength="24" value="${esc(l.label||'')}"><input class="plu" placeholder="https://" maxlength="300" value="${esc(l.url||'')}"></div>`}).join('');
 drawPickers();
}
function drawPickers(){
 const me=Object.assign({},S.me),f=$('pfr').value,n=$('pnp').value;
 $('pfrg').innerHTML=FRAMES.map(([k,l])=>`<button type="button" data-frame="${k}" class="${f===k?'on':''}"><span class="avw fr-${k}"><span class="av s ${esc(me.avatar_shape||'')}" style="background:${avBg(me)}">${me.avatar_url?'':esc(nm(me)[0].toUpperCase())}</span></span><small>${l}</small></button>`).join('');
 $('pnpg').innerHTML=NAMEPLATES.map(([k,l])=>`<button type="button" data-np="${k}" class="${n===k?'on':''}"><span class="npv np np-${k}">${esc(nm(me))}</span><small>${l}</small></button>`).join('');
}
document.addEventListener('click',e=>{
 const f=e.target.closest('#pfrg [data-frame]');if(f){$('pfr').value=f.dataset.frame;drawPickers();prevP()}
 const n=e.target.closest('#pnpg [data-np]');if(n){$('pnp').value=n.dataset.np;drawPickers();prevP()}
});
function profExtrasHTML(p){
 const ls=(Array.isArray(p.links)?p.links:[]).filter(l=>l&&/^https?:\/\//i.test(l.url||''));
 const host=u=>{try{return new URL(u).hostname.replace(/^www\./,'')}catch(e){return 'link'}};
 return (ls.length?`<div class="plk">${ls.map(l=>`<a href="${esc(l.url)}" target="_blank" rel="noopener noreferrer nofollow">🔗 ${esc(l.label||host(l.url))}</a>`).join('')}</div>`:'')+(p.created_at?`<div class="psince">🗓️ Kinetix member since ${new Date(p.created_at).toLocaleDateString([],{day:'numeric',month:'short',year:'numeric'})}</div>`:'');
}
const _kxAfterMemPrev=kxAfterMem;
kxAfterMem=function(){_kxAfterMemPrev();document.querySelectorAll('#mem .mm[data-u]').forEach(r=>{const p=P[r.dataset.u];if(p&&p.nameplate&&p.nameplate!=='none')r.classList.add('np','np-'+p.nameplate)})};

/* ---------------------------------------------------------------- events: snow 1-28 December */
const EVENTS=[{id:'winter',icon:'❄️',name:'Winter Wonderland',when:'1 – 28 December',desc:'Snow falls across Kinetix and the logo puts on a Santa hat.',start:[12,1],end:[12,28]}];
function evActive(ev,d=new Date()){const m=d.getMonth()+1,day=d.getDate(),a=ev.start,b=ev.end;return (m>a[0]||m===a[0]&&day>=a[1])&&(m<b[0]||m===b[0]&&day<=b[1])}
function evStatus(ev){const now=new Date();if(evActive(ev,now)){const end=new Date(now.getFullYear(),ev.end[0]-1,ev.end[1]),dl=Math.ceil((end-now)/864e5);return {live:true,label:dl>0?'Live · '+dl+' day'+(dl===1?'':'s')+' left':'Live · last day'}}let st=new Date(now.getFullYear(),ev.start[0]-1,ev.start[1]);if(st<now)st=new Date(now.getFullYear()+1,ev.start[0]-1,ev.start[1]);const dd=Math.ceil((st-now)/864e5);return {live:false,label:'Starts in '+dd+' days'}}
const SNOW={cv:null,raf:0,fl:[],force:0};
function applyEvents(reset){
 const w=evActive(EVENTS[0]);
 document.body.classList.toggle('ev-hat',w&&getSet('hat',true));
 const want=(w&&getSet('snow',true)||SNOW.force>Date.now())&&!reducedMotion();
 if(want)startSnow(reset);else stopSnow();
}
function startSnow(reset){
 if(SNOW.cv&&!reset)return;stopSnow();
 const cv=document.createElement('canvas');cv.id='snow';cv.setAttribute('aria-hidden','true');document.body.appendChild(cv);SNOW.cv=cv;
 const ctx=cv.getContext('2d'),dpr=Math.min(2,devicePixelRatio||1);
 const size=()=>{cv.width=innerWidth*dpr;cv.height=innerHeight*dpr;cv.style.width=innerWidth+'px';cv.style.height=innerHeight+'px'};size();addEventListener('resize',size);SNOW.size=size;
 const n={light:45,normal:100,blizzard:240}[getSet('snowAmt','normal')]||100;
 SNOW.fl=Array.from({length:n},()=>({x:Math.random()*innerWidth,y:Math.random()*innerHeight,r:Math.random()*2.2+.8,vy:Math.random()*.6+.35,ph:Math.random()*6.28,sw:Math.random()*.6+.2}));
 const dark=()=>{const c=getComputedStyle(document.body).backgroundColor.match(/\d+/g)||[0,0,0];return (+c[0]*.3+ +c[1]*.59+ +c[2]*.11)<128};
 let col=dark()?'255,255,255':'140,165,200',t0=0;
 const tick=t=>{SNOW.raf=requestAnimationFrame(tick);if(document.hidden)return;if(t-t0>2000){t0=t;col=dark()?'255,255,255':'140,165,200';if(SNOW.force&&SNOW.force<Date.now()&&!(evActive(EVENTS[0])&&getSet('snow',true))){stopSnow();return}}
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,innerWidth,innerHeight);
  for(const f of SNOW.fl){f.y+=f.vy*(1+f.r*.25);f.ph+=.012;f.x+=Math.sin(f.ph)*f.sw*.6;if(f.y>innerHeight+5){f.y=-5;f.x=Math.random()*innerWidth}if(f.x>innerWidth+5)f.x=-5;else if(f.x<-5)f.x=innerWidth+5;
   ctx.beginPath();ctx.fillStyle=`rgba(${col},${.35+f.r*.2})`;ctx.arc(f.x,f.y,f.r,0,6.283);ctx.fill()}};
 SNOW.raf=requestAnimationFrame(tick);
}
function stopSnow(){cancelAnimationFrame(SNOW.raf);if(SNOW.size)removeEventListener('resize',SNOW.size);if(SNOW.cv){SNOW.cv.remove();SNOW.cv=null}}
['srm'].forEach(id=>$(id).addEventListener('change',()=>applyEvents()));
applyEvents();

/* ---------------------------------------------------------------- easter eggs */
const EGG_TX={'/shrug':'¯\\_(ツ)_/¯','/tableflip':'(╯°□°)╯︵ ┻━┻','/unflip':'┬─┬ノ( º _ ºノ)','/lenny':'( ͡° ͜ʖ ͡°)'};
function eggSend(t){const m=t.match(/^(\/\w+)\s*([\s\S]*)$/);if(m&&EGG_TX[m[1].toLowerCase()])return (m[2]?m[2]+' ':'')+EGG_TX[m[1].toLowerCase()];return t}
function kxCommand(t){
 const c=t.trim().toLowerCase();
 if(c==='/barrelroll')return barrelRoll(),true;
 if(c==='/gravity')return gravity(),true;
 if(c==='/credits')return credits(),true;
 if(c==='/party')return party(),true;
 if(c==='/snow'){SNOW.force=Date.now()+30000;applyEvents(true);toast('❄️ Let it snow!');return true}
 if(c==='/help'){toast('Commands: /shrug, /tableflip, /unflip, /lenny. Some secrets are hidden 👀');return true}
 return false;
}
const _kxSentPrev=kxSent;
kxSent=function(t){_kxSentPrev(t);if(/do a barrel roll/i.test(t))barrelRoll()};
function barrelRoll(){if(reducedMotion())return toast('🌀 (imagine a barrel roll)');const a=$('app');a.classList.remove('roll');void a.offsetWidth;a.classList.add('roll');setTimeout(()=>a.classList.remove('roll'),1300)}
function gravity(){
 if(reducedMotion())return toast('🍎 Gravity is off while Reduce motion is on.');
 const ms=[...$('msgs').querySelectorAll('.m,.welcome')];ms.forEach(m=>{m.style.setProperty('--fd',(Math.random()*.5).toFixed(2)+'s');m.style.setProperty('--fr',(Math.random()*60-30).toFixed(0)+'deg');m.classList.add('fall')});
 toast('🍎 Newton says hi.');setTimeout(()=>ms.forEach(m=>m.classList.remove('fall')),3200);
}
function party(){
 document.body.classList.add('party');toast('🎉 PARTY MODE 🎉');
 if(!reducedMotion()){confetti();setTimeout(confetti,700);setTimeout(confetti,1400)}
 setTimeout(()=>document.body.classList.remove('party'),8000);
}
function credits(){
 let c=$('credits');if(c)c.remove();c=document.createElement('div');c.id='credits';
 c.innerHTML=`<div class="crr"><div class="logo mlogo" aria-hidden="true">K</div><h1>Kinetix</h1><p>Chat that keeps up with you</p><h3>Created by</h3><p>NotAKet_ and Thierry</p><h3>Built with</h3><p>Supabase and Claude</p><h3>Starring</h3><p>Everyone in the Core server</p><h3>Special thanks</h3><p>You, for finding this 💛</p><p class="mute small">Psst: try ↑↑↓↓←→←→ B A</p></div>`;
 c.onclick=()=>c.remove();document.body.appendChild(c);setTimeout(()=>c.remove(),16000);
}
(()=>{const code=['ArrowUp','ArrowUp','ArrowDown','ArrowDown','ArrowLeft','ArrowRight','ArrowLeft','ArrowRight','b','a'];let i=0;
 document.addEventListener('keydown',e=>{const k=e.key.length===1?e.key.toLowerCase():e.key;if(k===code[i]){if(++i===code.length){i=0;party()}}else i=k===code[0]?1:0});
 let clicks=[];document.addEventListener('click',e=>{if(!e.target.closest('#homeBtn'))return;const now=Date.now();clicks=clicks.filter(t=>now-t<2500);clicks.push(now);if(clicks.length>=7){clicks=[];const b=$('homeBtn');b.classList.add('eggspin');setTimeout(()=>b&&b.classList.remove('eggspin'),1200);toast('🥚 You found an egg! There are more… try typing /credits');if(!reducedMotion())confetti()}});
 const d=new Date();if(d.getHours()===3&&d.getMinutes()===33)setTimeout(()=>toast('👻 3:33… why are you awake?'),4000);
})();

/* ---------------------------------------------------------------- clips: say "Clip it!" */
const CLIP={ctx:null,proc:null,mix:null,buf:null,pos:0,filled:0,rate:48000,srcs:{},rec:null,last:0};
const clipsOn=()=>getSet('clips',true);
function clipStart(stream){
 if(!clipsOn()||CLIP.ctx||!stream)return;
 try{
  const ctx=new (window.AudioContext||window.webkitAudioContext)();CLIP.ctx=ctx;CLIP.rate=ctx.sampleRate;CLIP.buf=new Float32Array(Math.ceil(ctx.sampleRate*61));CLIP.pos=0;CLIP.filled=0;
  CLIP.mix=ctx.createGain();CLIP.proc=ctx.createScriptProcessor(4096,1,1);CLIP.mix.connect(CLIP.proc);
  const sink=ctx.createGain();sink.gain.value=0;CLIP.proc.connect(sink);sink.connect(ctx.destination);
  CLIP.proc.onaudioprocess=e=>{const b=CLIP.buf;if(!b)return;const d=e.inputBuffer.getChannelData(0),L=b.length;let p=CLIP.pos;for(let i=0;i<d.length;i++){b[p]=d[i];p=p+1===L?0:p+1}CLIP.pos=p;CLIP.filled=Math.min(L,CLIP.filled+d.length)};
  if(ctx.state==='suspended')ctx.resume();
  clipAdd('_me',stream);Object.entries(VC.aud||{}).forEach(([uid,a])=>{if(a.srcObject)clipAdd(uid,a.srcObject)});
  startTrigger();
 }catch(e){CLIP.ctx=null}
}
function clipAdd(uid,stream){if(!CLIP.ctx||!stream||CLIP.srcs[uid])return;try{const s=CLIP.ctx.createMediaStreamSource(stream);s.connect(CLIP.mix);CLIP.srcs[uid]=s}catch(e){}}
function clipRemove(uid){const s=CLIP.srcs[uid];if(s){try{s.disconnect()}catch(e){}delete CLIP.srcs[uid]}}
function clipStop(){stopTrigger();Object.keys(CLIP.srcs).forEach(clipRemove);if(CLIP.ctx){try{CLIP.ctx.close()}catch(e){}}Object.assign(CLIP,{ctx:null,proc:null,mix:null,dest:null,buf:null,pos:0,filled:0})}
function startTrigger(){
 const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR||!getSet('clipVoice',true)||CLIP.rec)return;
 try{const r=new SR();r.continuous=true;r.interimResults=true;r.lang='en-US';
  r.onresult=e=>{if(VC.muted)return;for(let i=e.resultIndex;i<e.results.length;i++){const t=e.results[i][0].transcript.toLowerCase();if(/\b(clip|klip)\s*(it|that|dat)\b/.test(t)){makeClip('voice');break}}};
  r.onend=()=>{if(CLIP.rec===r&&CLIP.ctx)setTimeout(()=>{try{r.start()}catch(e){}},300)};
  r.onerror=e=>{if(e.error==='not-allowed'||e.error==='service-not-allowed'){CLIP.rec=null}};
  CLIP.rec=r;r.start();
 }catch(e){CLIP.rec=null}
}
function stopTrigger(){const r=CLIP.rec;CLIP.rec=null;if(r){try{r.onend=null;r.stop()}catch(e){}}}
async function makeClip(src){
 if(!CLIP.ctx||!CLIP.filled)return toast(VC.room?'Clips are off. Turn them on in Settings → Voice & Clips.':'Join a voice channel or call to clip.');
 const now=Date.now();if(now-CLIP.last<3000)return;CLIP.last=now;
 const secs=getSet('clipLen',30),R=CLIP.rate,n=Math.min(CLIP.filled,Math.floor(secs*R)),b=CLIP.buf,L=b.length;
 const step=R>=44100?2:1,outR=R/step,m=Math.floor(n/step),pcm=new Int16Array(m);let start=(CLIP.pos-n+L)%L;
 for(let i=0;i<m;i++){let s=0;for(let k=0;k<step;k++){s+=b[start];start=start+1===L?0:start+1}s/=step;s=Math.max(-1,Math.min(1,s*1.4));pcm[i]=s<0?s*32768:s*32767}
 const wav=wavBlob(pcm,outR),clip={id:now,at:new Date().toISOString(),room:VC.room?(VC.room.kind==='vc'?'#'+VC.room.name:'Call with '+VC.room.name):'Voice',secs:m/outR,size:wav.size,blob:wav,via:src};
 try{await clipPut(clip)}catch(e){return toast('Could not save the clip.')}
 if(getSet('clipSound',true))try{const c=CLIP.ctx,o=c.createOscillator(),g=c.createGain(),t=c.currentTime;o.frequency.setValueAtTime(880,t);o.frequency.setValueAtTime(1320,t+.09);g.gain.setValueAtTime(.08,t);g.gain.exponentialRampToValueAtTime(.0001,t+.25);o.connect(g);g.connect(c.destination);o.start(t);o.stop(t+.26)}catch(e){}
 const bar=document.querySelector('.vcbar');if(bar){bar.classList.remove('clipflash');void bar.offsetWidth;bar.classList.add('clipflash')}
 toast('🎬 Clipped! The last '+Math.round(clip.secs)+' seconds are saved in Settings → Voice & Clips.');
}
function wavBlob(pcm,rate){const b=new ArrayBuffer(44+pcm.length*2),v=new DataView(b),w=(o,s)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i))};w(0,'RIFF');v.setUint32(4,36+pcm.length*2,true);w(8,'WAVE');w(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,pcm.length*2,true);new Int16Array(b,44).set(pcm);return new Blob([b],{type:'audio/wav'})}
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.shiftKey&&e.key.toLowerCase()==='c'&&VC.room){e.preventDefault();makeClip('key')}});
/* clip storage in IndexedDB (this device only) */
let IDBP=null;
const idb=()=>IDBP||(IDBP=new Promise((res,rej)=>{const r=indexedDB.open('kinetix',1);r.onupgradeneeded=()=>r.result.createObjectStore('clips',{keyPath:'id'});r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}));
const idbTx=async(mode,fn)=>{const db=await idb();return new Promise((res,rej)=>{const tx=db.transaction('clips',mode),st=tx.objectStore('clips'),q=fn(st);tx.oncomplete=()=>res(q&&q.result);tx.onerror=()=>rej(tx.error)})};
const clipPut=c=>idbTx('readwrite',s=>s.put(c));
const clipGet=id=>idbTx('readonly',s=>s.get(id));
const clipDel=id=>idbTx('readwrite',s=>s.delete(id));
async function clipList(){try{const all=await idbTx('readonly',s=>s.getAll());return (all||[]).sort((a,b)=>b.id-a.id)}catch(e){return []}}
