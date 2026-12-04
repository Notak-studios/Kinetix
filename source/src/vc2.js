/* =====================================================================
   Kinetix voice v2: channel view, screen sharing (max 720p60), stream clips

   How streams stay smooth (lessons from Lexglomi, adapted to peer-to-peer):
   - Every connection is negotiated once with a spare video + audio slot, so starting,
     stopping or watching a stream never renegotiates (no glitches, instant start).
   - Nothing is uploaded until someone presses Watch: the screen track is attached
     only to the connections of people who watch (replaceTrack), others get nothing.
   - One hardware-friendly H.264 encoding per viewer (VP8 fallback), no simulcast.
   - Upload budget is split between viewers; each viewer's bitrate backs off when
     that connection's round-trip time rises 150 ms above its baseline and climbs
     back slowly when it is calm again (first 15 s ignored).
   - Voice has high network priority, the stream low, so talking never lags.
   - Games use "maintain framerate", text uses "balanced" (never sinks to 3 fps).
   - The frame rate is asked for again right after the capture starts.
   ===================================================================== */
const STR={sharing:new Set(),info:{},flags:{},noclip:new Set(),remote:{},watch:null,vtimer:null,snappy:null,rec:null};
S.vcv=null;S.vfocus=null;
const SHAREQ={
 '720p60':{w:1280,h:720,f:60,hint:'motion',cap:4500,label:'720p · 60 fps',sub:'Smooth: games and videos'},
 '720p30':{w:1280,h:720,f:30,hint:'detail',cap:2500,label:'720p · 30 fps',sub:'Sharp: text and code'},
 '480p30':{w:854,h:480,f:30,hint:'detail',cap:1200,label:'480p · 30 fps',sub:'Data saver'}
};
const canShare=()=>!MOBILE&&!!(navigator.mediaDevices&&navigator.mediaDevices.getDisplayMedia);
const uploadKbps=()=>({low:4000,normal:8000,high:15000})[getSet('upload','normal')]||8000;
const myFlags=()=>({muted:VC.muted,deaf:VC.deaf,sharing:!!S.share,noclip:!getSet('clipMe',true),info:S.share?{q:S.share.q,label:S.share.c.label}:null});

/* ---------- peer connections ---------- */
function prio(sender,level){try{const p=sender.getParameters();if(!p.encodings||!p.encodings.length)return;p.encodings.forEach(e=>{e.priority=level;e.networkPriority=level});sender.setParameters(p).catch(()=>{})}catch(e){}}
function preferCodecs(t){
 try{if(!t.setCodecPreferences||!window.RTCRtpReceiver||!RTCRtpReceiver.getCapabilities)return;
  const cs=RTCRtpReceiver.getCapabilities('video').codecs,rank=c=>{const m=c.mimeType.toLowerCase();if(m==='video/h264')return /packetization-mode=1/.test(c.sdpFmtpLine||'')?0:1;if(m==='video/vp8')return 2;if(m==='video/vp9')return 3;if(m==='video/av1')return 6;return 5};
  t.setCodecPreferences([...cs].sort((a,b)=>rank(a)-rank(b)));
 }catch(e){}
}
/* fast start: begin streams at 2.5 Mbps instead of WebRTC's slow ramp from 300 kbps */
function fastSdp(d){
 if(!d||!d.sdp)return d;const pts=new Set();
 d.sdp.replace(/a=rtpmap:(\d+) (H264|VP8|VP9|AV1)\/90000/g,(m,pt)=>pts.add(pt));
 const sdp=d.sdp.replace(/a=fmtp:(\d+) ([^\r\n]*)/g,(m,pt,rest)=>pts.has(pt)&&!/x-google-start-bitrate/.test(rest)?`a=fmtp:${pt} ${rest};x-google-start-bitrate=2500;x-google-min-bitrate=500`:m);
 return {type:d.type,sdp};
}
function txs(pc){const ts=pc.getTransceivers().filter(t=>!t.stopped&&t.receiver&&t.receiver.track),au=ts.filter(t=>t.receiver.track.kind==='audio');return {mic:au[0],v:ts.find(t=>t.receiver.track.kind==='video'),sa:au[1]}}
function getPC(uid,offerer){
 if(VC.pcs[uid])return VC.pcs[uid];
 const pc=new RTCPeerConnection(ICE);VC.pcs[uid]=pc;
 VC.local.getTracks().forEach(t=>pc.addTrack(t,VC.local));
 if(offerer){const v=pc.addTransceiver('video',{direction:'sendrecv'});preferCodecs(v);pc.addTransceiver('audio',{direction:'sendrecv'})}
 pc.onicecandidate=e=>{if(e.candidate&&VC.room)sendTo(uid,'sig',{room:VC.room.id,from:S.me.id,type:'cand',data:e.candidate.toJSON()})};
 pc.ontrack=e=>onTrack(uid,pc,e);
 pc.onconnectionstatechange=()=>{
  if(VC.pcs[uid]!==pc)return;
  const st=pc.connectionState;
  if(st==='connected'&&VC.room){
   VC.room.connected=true;VC.room.ringing=false;stopRing();clearTimeout(VC.ringT);
   const t=txs(pc);if(t.mic)prio(t.mic.sender,'high');
   sendHello(uid);if(STR.watch===uid)sendTo(uid,'sig',{room:VC.room.id,from:S.me.id,type:'watch'});
   renderSide();renderStage();
  }
  else if(st==='failed'||st==='closed')dropPeer(uid);
  else if(st==='disconnected')setTimeout(()=>{if(VC.pcs[uid]===pc&&pc.connectionState==='disconnected')dropPeer(uid)},8000);
 };
 return pc;
}
function onTrack(uid,pc,e){
 const t=txs(pc);
 if(e.track.kind==='video'||(t.sa&&e.transceiver===t.sa)){
  const r=STR.remote[uid]=STR.remote[uid]||{};if(e.track.kind==='video')r.v=e.track;else r.a=e.track;r.ms=null;
  e.track.onunmute=()=>{if(STR.watch===uid)renderStage()};
  return;
 }
 attachAudio(uid,e.streams[0]||new MediaStream([e.track]));
}
function remoteStream(uid){const r=STR.remote[uid];if(!r||!r.v)return null;if(!r.ms)r.ms=new MediaStream([r.v,r.a].filter(Boolean));return r.ms}
function attachAudio(uid,stream){
 let a=VC.aud[uid];if(!a){a=new Audio();a.autoplay=true;a.playsInline=true;VC.aud[uid]=a}
 a.srcObject=stream;a.muted=VC.deaf;a.play().catch(()=>{});
 watch(uid,stream);if(!STR.noclip.has(uid))clipAdd(uid,stream);
}
async function makeOffer(uid){
 if(!VC.room)return;
 const pc=getPC(uid,true);
 try{const off=await pc.createOffer();await pc.setLocalDescription(off);sendTo(uid,'sig',{room:VC.room.id,from:S.me.id,type:'offer',data:pc.localDescription})}catch(e){}
}
function sendHello(uid){if(VC.room)sendTo(uid,'sig',{room:VC.room.id,from:S.me.id,type:'hello',flags:myFlags()})}
function sendHelloAll(){Object.keys(VC.pcs).forEach(sendHello)}
async function onSig(m){
 if(!VC.room||!m||m.room!==VC.room.id)return;
 const from=m.from;
 try{
  switch(m.type){
   case 'bye':dropPeer(from);return;
   case 'hello':{const f=m.flags||{};STR.flags[from]=f;
    if(f.noclip){STR.noclip.add(from);clipRemove(from)}else{if(STR.noclip.delete(from)&&VC.aud[from]&&VC.aud[from].srcObject)clipAdd(from,VC.aud[from].srcObject)}
    if(f.sharing){STR.sharing.add(from);STR.info[from]=f.info||{}}else{STR.sharing.delete(from);if(STR.watch===from){stopWatching(true);toast('The stream ended.')}}
    renderStage();renderSide();return}
   case 'watch':if(S.share)shareTo(from);else sendHello(from);return;
   case 'unwatch':unshareTo(from);return;
   case 'offer':{
    if(VC.room.kind==='dm'&&VC.room.ringing){VC.room.ringing=false;stopRing();clearTimeout(VC.ringT)}
    let pc=VC.pcs[from];
    if(pc){
     if(pc.signalingState==='have-local-offer'&&S.me.id<from)return; // they will answer ours
     pc.onconnectionstatechange=null;try{pc.close()}catch(e){}delete VC.pcs[from];delete STR.remote[from];if(S.share)S.share.watchers.delete(from);
    }
    pc=getPC(from,false);
    await pc.setRemoteDescription(fastSdp(m.data));
    pc.getTransceivers().forEach((t,i)=>{const k=t.receiver&&t.receiver.track&&t.receiver.track.kind;if(k==='video'){t.direction='sendrecv';preferCodecs(t)}else if(k==='audio'&&i>0)t.direction='sendrecv'});
    await flushIce(from);
    const ans=await pc.createAnswer();await pc.setLocalDescription(ans);
    sendTo(from,'sig',{room:VC.room.id,from:S.me.id,type:'answer',data:pc.localDescription});
    return}
   case 'answer':{const pc=VC.pcs[from];if(pc&&pc.signalingState==='have-local-offer'){await pc.setRemoteDescription(fastSdp(m.data));await flushIce(from)}return}
   case 'cand':{const pc=VC.pcs[from];if(!pc||!pc.remoteDescription){(VC.ice[from]=VC.ice[from]||[]).push(m.data);return}try{await pc.addIceCandidate(m.data)}catch(e){}return}
  }
 }catch(e){}
}
function dropPeer(uid){
 const pc=VC.pcs[uid];if(pc){pc.onconnectionstatechange=null;try{pc.close()}catch(e){}}
 delete VC.pcs[uid];delete VC.ice[uid];
 if(VC.aud[uid]){VC.aud[uid].srcObject=null;delete VC.aud[uid]}
 delete VC.an[uid];delete VC.speak[uid];clipRemove(uid);
 if(S.share&&S.share.watchers.delete(uid)){delete S.share.caps[uid];tuneShare()}
 STR.sharing.delete(uid);delete STR.remote[uid];delete STR.flags[uid];if(STR.watch===uid)stopWatching(true);
 if(VC.room&&VC.room.kind==='dm'&&VC.room.connected&&!Object.keys(VC.pcs).length){leaveCall();toast('Call ended.')}
 else if(S.me){renderSide();renderStage()}
}

/* ---------- presence in voice channels ---------- */
function syncOcc(sid){
 const ch=VCH[sid];if(!ch)return;
 (S.chans[sid]||[]).forEach(c=>{delete OCC[c.id]});
 Object.entries(ch.presenceState()).forEach(([k,arr])=>arr.forEach(m=>{
  if(!m.room)return;const u=m.uid||k,l=OCC[m.room]=OCC[m.room]||[];
  if(!l.some(x=>x.uid===u))l.push({uid:u,muted:!!m.muted,deaf:!!m.deaf,clips:!!m.clips,sharing:!!m.sharing,noclip:!!m.noclip,info:m.info||null});
 }));
 if(VC.room&&VC.room.kind==='vc'&&VC.room.sid===sid){
  const here=OCC[VC.room.id]||[];
  here.forEach(o=>{if(o.uid===S.me.id)return;VC.seen.add(o.uid);if(o.sharing){STR.sharing.add(o.uid);STR.info[o.uid]=o.info||{}}else if(!(STR.flags[o.uid]&&STR.flags[o.uid].sharing))STR.sharing.delete(o.uid);if(o.noclip){STR.noclip.add(o.uid);clipRemove(o.uid)}});
  const ids=here.map(m=>m.uid);Object.keys(VC.pcs).forEach(u=>{if(VC.seen.has(u)&&!ids.includes(u))dropPeer(u)});
 }
 ensureP(Object.values(OCC).flat().map(m=>m.uid)).then(()=>{if(S.me){renderSide();renderStage();if(S.vcv&&!S.home)vcRoute()}});
}
function trackVC(){
 const r=VC.room;if(!r||r.kind!=='vc')return;
 const ch=VCH[r.sid];if(ch&&VCR[r.sid])ch.track(Object.assign({uid:S.me.id,room:r.id,clips:clipsOn()},myFlags()));
}

/* ---------- sidebar ---------- */
function vcBtn(c){
 const here=VC.room&&VC.room.id===c.id,occ=OCC[c.id]||[],viewing=S.vcv===c.id&&!S.home;
 return `<button class="ch vc ${here||viewing?'on':''}" data-vc="${c.id}" title="${here?'Open voice channel':'Join voice channel'}"><span aria-hidden="true">🔊</span>${esc(c.name)}${S.unread[c.id]?`<span class="n" title="New chat messages">💬 ${S.unread[c.id]}</span>`:''}${occ.length?`<span class="n vn">${occ.length}</span>`:''}</button>`+
 (occ.length?`<div class="vcp">${occ.map(m=>{const q=P[m.uid]||{},sh=m.uid===S.me.id?!!S.share:(m.sharing||STR.sharing.has(m.uid));return `<div class="vcu" data-u="${esc(m.uid)}"><span data-vu="${esc(m.uid)}" class="vav ${VC.speak[m.uid]?'speak':''}">${av(q,'s')}</span><span class="vun">${esc(nm(q))}</span>${sh?'<span class="livep">LIVE</span>':''}${m.clips?'<span title="Clips are on for this person">🎬</span>':''}${m.deaf?'<span title="Deafened">🙉</span>':m.muted?'<span title="Muted">🔇</span>':''}</div>`}).join('')}</div>`:'');
}
function vcBar(){
 const r=VC.room;if(!r)return '';
 const t=r.kind==='vc'?'Voice connected':r.ringing?'Ringing…':'In call',w=r.kind==='vc'?'#'+esc(r.name):(r.ringing?'Calling ':'With ')+esc(r.name);
 return `<div class="vcbar"><div class="vcs" role="button" tabindex="0" title="Open ${r.kind==='vc'?'voice channel':'call'}"><div class="vct"><span class="vcd"></span>${t}${S.share?' <span class="livep">LIVE</span>':''}</div><div class="mute small vcw">${w}</div></div><div class="vcb"><button id="vcm" class="${VC.muted?'off':''}" title="${VC.muted?'Unmute':'Mute'}" aria-label="${VC.muted?'Unmute':'Mute'}">${VC.muted?'🔇':'🎙️'}</button><button id="vcd" class="${VC.deaf?'off':''}" title="${VC.deaf?'Undeafen':'Deafen'}" aria-label="${VC.deaf?'Undeafen':'Deafen'}">${VC.deaf?'🙉':'🎧'}</button>${clipsOn()?'<button id="vcc" title="Clip it! (Ctrl+Shift+C)" aria-label="Clip the last seconds">🎬</button>':''}<button id="vcl" class="leave" title="Leave" aria-label="Leave">Leave</button></div></div>`;
}

/* ---------- joining and leaving ---------- */
function openVC(c){
 S.vcv=c.id;S.vfocus=null;document.body.classList.remove('nav');
 renderAll();swapAnim();
 if(!VC.room||VC.room.id!==c.id)joinVC(c);
}
function openCurrentVC(){
 const r=VC.room;if(!r)return;
 if(r.kind==='dm')return openDM(r.id);
 if(S.sel.s!==r.sid){openChan(r.sid,first(r.sid)).then(()=>{const c=(S.chans[r.sid]||[]).find(x=>x.id===r.id);if(c)openVC(c)});return}
 const c=(S.chans[r.sid]||[]).find(x=>x.id===r.id);if(c)openVC(c);
}
async function joinVC(c){
 if(VC.room&&VC.room.id===c.id)return;
 if((OCC[c.id]||[]).filter(m=>m.uid!==S.me.id).length>=8)return toast('This voice channel is full (8 people).');
 if(VC.room)leaveCall();
 if(!(await startMedia({id:c.id,kind:'vc',sid:c.server_id,name:c.name})))return;
 ensureVcCh(c.server_id);
 (OCC[c.id]||[]).map(m=>m.uid).filter(u=>u!==S.me.id).forEach(u=>{VC.seen.add(u);makeOffer(u)});
 if(VCR[c.server_id])trackVC();
 renderAll();
}
function leaveCall(){
 const r=VC.room;if(!r)return;
 stopShare(true);stopWatching(true);
 r.connected=false;
 const peers=Object.keys(VC.pcs);
 peers.forEach(u=>sendTo(u,'sig',{room:r.id,from:S.me.id,type:'bye'}));
 if(r.kind==='dm'&&r.ringing)sendTo(r.peer,'cancel',{cid:r.id});
 peers.forEach(u=>dropPeer(u));
 if(VC.local)VC.local.getTracks().forEach(t=>t.stop());
 clearInterval(VC.tick);clearTimeout(VC.ringT);stopRing();clipStop();
 Object.assign(VC,{room:null,local:null,pcs:{},ice:{},aud:{},an:{},speak:{},tick:null,muted:false,deaf:false});
 STR.sharing.clear();STR.flags={};STR.remote={};STR.noclip.clear();
 if(r.kind==='vc'&&VCH[r.sid])VCH[r.sid].untrack();
 setTimeout(closeOut,1500);
 pruneVcChs(S.sel.s);
 if(S.me){renderSide();renderMsgs(true)}
}
function applyMute(){if(VC.local)VC.local.getAudioTracks().forEach(t=>{t.enabled=!VC.muted});trackVC();sendHelloAll();renderSide();renderStage()}
function toggleMute(){if(!VC.room)return;if(VC.deaf)return toggleDeaf();VC.muted=!VC.muted;applyMute()}
function toggleDeaf(){
 if(!VC.room)return;
 VC.deaf=!VC.deaf;
 if(VC.deaf){VC.wasMuted=VC.muted;VC.muted=true}else VC.muted=VC.wasMuted;
 Object.values(VC.aud).forEach(a=>{a.muted=VC.deaf});
 document.querySelectorAll('#vcstage video.vtv:not(.self)').forEach(v=>{v.muted=VC.deaf});
 applyMute();
}

/* ---------- screen sharing ---------- */
async function startShare(q){
 if(!canShare())return toast('Screen sharing needs Chrome, Edge or Firefox on a computer.');
 if(!VC.room)return toast('Join a voice channel or call first.');
 const c=SHAREQ[q]||SHAREQ['720p60'],wantAudio=getSet('shareAudio',true);
 let stream;
 try{stream=await navigator.mediaDevices.getDisplayMedia({video:{width:{ideal:c.w,max:c.w},height:{ideal:c.h,max:c.h},frameRate:{ideal:c.f,max:c.f}},audio:wantAudio?{echoCancellation:false,noiseSuppression:false,autoGainControl:false}:false,selfBrowserSurface:'exclude',surfaceSwitching:'include',systemAudio:'include'})}
 catch(e){if(e&&e.name!=='NotAllowedError'&&e.name!=='AbortError')toast('Could not start screen sharing: '+(e.message||e.name));return}
 if(!VC.room){stream.getTracks().forEach(t=>t.stop());return}
 if(S.share)stopShare(true);
 const vt=stream.getVideoTracks()[0];if(!vt)return;
 try{vt.contentHint=c.hint}catch(e){}
 try{await vt.applyConstraints({width:{max:c.w},height:{max:c.h},frameRate:{ideal:c.f,max:c.f}})}catch(e){}
 const at=stream.getAudioTracks()[0]||null;if(at)try{at.contentHint='music'}catch(e){}
 S.share={stream,vt,at,q,c,watchers:new Set(),caps:{},base:{},good:{},out:{},kbps:{},started:Date.now()};
 vt.addEventListener('ended',()=>stopShare());
 sendHelloAll();trackVC();startSnappy();clipStreamStart();
 S.vfocus='s:'+S.me.id;renderSide();renderStage();
 const st=vt.getSettings?vt.getSettings():{};
 toast(`You're live${st.height?' at '+st.height+'p':''}${st.frameRate?' · '+Math.round(st.frameRate)+' fps':''}. Nothing is uploaded until someone watches.`);
}
function stopShare(silent){
 const s=S.share;if(!s)return;S.share=null;
 for(const uid of s.watchers)detachShare(uid);
 s.stream.getTracks().forEach(t=>t.stop());
 clearInterval(STR.snappy);STR.snappy=null;
 if(!STR.watch)clipStreamStop();
 if(S.vfocus==='s:'+S.me.id)S.vfocus=null;
 sendHelloAll();trackVC();renderSide();renderStage();
 if(!silent)toast('Screen sharing stopped.');
}
async function shareTo(uid){
 const s=S.share,pc=VC.pcs[uid];if(!s||!pc)return;
 if(s.watchers.size>=7&&!s.watchers.has(uid))return;
 const t=txs(pc);if(!t.v)return;
 try{await t.v.sender.replaceTrack(s.vt);if(t.sa)await t.sa.sender.replaceTrack(s.at||null)}catch(e){return}
 s.watchers.add(uid);tuneShare();updateShareInfo();
}
async function detachShare(uid){const pc=VC.pcs[uid];if(!pc)return;const t=txs(pc);try{if(t.v)await t.v.sender.replaceTrack(null);if(t.sa)await t.sa.sender.replaceTrack(null)}catch(e){}}
function unshareTo(uid){const s=S.share;if(!s||!s.watchers.has(uid))return;s.watchers.delete(uid);delete s.caps[uid];detachShare(uid);tuneShare();updateShareInfo()}
function shareTarget(){const s=S.share,n=Math.max(1,s.watchers.size);return Math.max(700,Math.min(s.c.cap,Math.floor(uploadKbps()/n)))}
function applyEnc(snd,kbps){
 const s=S.share;if(!s||!snd)return;
 try{const p=snd.getParameters();if(!p.encodings||!p.encodings.length)p.encodings=[{}];const e=p.encodings[0];
  e.maxBitrate=kbps*1000;e.maxFramerate=s.c.f;e.scaleResolutionDownBy=(kbps<1100&&s.c.h>=720)?1.5:1;e.priority='low';e.networkPriority='low';
  p.degradationPreference=s.c.hint==='motion'?'maintain-framerate':'balanced';
  snd.setParameters(p).catch(()=>{});
 }catch(e){}
}
function tuneShare(){
 const s=S.share;if(!s)return;const tgt=shareTarget();
 for(const uid of s.watchers){const pc=VC.pcs[uid];if(!pc)continue;const t=txs(pc);const cap=Math.min(tgt,s.caps[uid]||tgt);s.caps[uid]=cap;applyEnc(t.v&&t.v.sender,cap)}
}
function startSnappy(){
 clearInterval(STR.snappy);
 STR.snappy=setInterval(async()=>{
  const s=S.share;if(!s)return;const tgt=shareTarget();let cpu=false;
  for(const uid of [...s.watchers]){
   const pc=VC.pcs[uid];if(!pc)continue;let rtt=null;
   try{(await pc.getStats()).forEach(r=>{
    if(r.type==='candidate-pair'&&r.nominated&&r.state==='succeeded'&&r.currentRoundTripTime!=null)rtt=r.currentRoundTripTime;
    if(r.type==='outbound-rtp'&&r.kind==='video'&&r.bytesSent!=null){if(r.qualityLimitationReason==='cpu')cpu=true;const pr=s.out[uid];if(pr&&r.timestamp>pr.t)s.kbps[uid]=Math.round((r.bytesSent-pr.b)*8/(r.timestamp-pr.t));s.out[uid]={b:r.bytesSent,t:r.timestamp};if(r.framesPerSecond)s.fps=r.framesPerSecond;if(r.frameHeight)s.h=r.frameHeight}
   })}catch(e){continue}
   if(rtt==null)continue;
   s.base[uid]=Math.min(s.base[uid]==null?rtt:s.base[uid],rtt);
   if(Date.now()-s.started<15000)continue;
   let cap=s.caps[uid]||tgt;
   if(rtt>s.base[uid]+0.15){cap=Math.max(700,Math.round(cap*0.75));s.good[uid]=0}
   else if(rtt<s.base[uid]+0.05){s.good[uid]=(s.good[uid]||0)+1;if(s.good[uid]>=5&&cap<tgt){cap=Math.min(tgt,Math.round(cap*1.12));s.good[uid]=3}}
   if(cap>tgt)cap=tgt;
   if(cap!==s.caps[uid]){s.caps[uid]=cap;const t=txs(pc);applyEnc(t.v&&t.v.sender,cap)}
  }
  if(cpu&&!s.cpuWarned&&Date.now()-s.started>8000){s.cpuWarned=true;toast('Your computer is working hard to encode the stream. If viewers see stutter, switch to 720p · 30 fps.')}
  updateShareInfo();
 },2000);
}
function updateShareInfo(){
 const s=S.share,el=document.querySelector('#vcstage .vt[data-key="s:'+S.me.id+'"] .vtst');if(!el)return;
 if(!s)return el.textContent='';
 const n=s.watchers.size,up=Object.values(s.kbps).reduce((a,b)=>a+b,0);
 el.textContent=n?`${s.h||s.c.h}p · ${Math.round(s.fps||s.c.f)} fps · ${n} watching · ${(up/1000).toFixed(1)} Mbps up`:`${s.c.label} · nobody is watching yet, so nothing is uploaded`;
}
/* watching */
function watchStream(uid){
 if(!VC.room)return toast('Join the voice channel to watch.');
 if(STR.watch&&STR.watch!==uid)stopWatching();
 STR.watch=uid;S.vfocus='s:'+uid;
 sendTo(uid,'sig',{room:VC.room.id,from:S.me.id,type:'watch'});
 startViewStats();renderStage();
 setTimeout(clipStreamStart,1500);
}
function stopWatching(silent){
 const uid=STR.watch;if(!uid)return;STR.watch=null;
 if(S.vfocus==='s:'+uid)S.vfocus=null;
 if(!silent&&VC.room)sendTo(uid,'sig',{room:VC.room.id,from:S.me.id,type:'unwatch'});
 clearInterval(STR.vtimer);STR.vtimer=null;
 if(!S.share)clipStreamStop();
 renderStage();
}
function startViewStats(){
 clearInterval(STR.vtimer);let prev=null,zero=0;
 STR.vtimer=setInterval(async()=>{
  const uid=STR.watch,pc=uid&&VC.pcs[uid];if(!pc)return;let v=null;
  try{(await pc.getStats()).forEach(r=>{if(r.type==='inbound-rtp'&&r.kind==='video')v=r})}catch(e){}
  const tile=document.querySelector('#vcstage .vt[data-key="s:'+uid+'"]');if(!tile||!v)return;
  let kb=0;if(prev&&v.timestamp>prev.t)kb=Math.round((v.bytesReceived-prev.b)*8/(v.timestamp-prev.t));prev={b:v.bytesReceived,t:v.timestamp};
  const fps=Math.round(v.framesPerSecond||0);zero=fps?0:zero+1;
  const live=(v.framesDecoded||0)>0;tile.classList.toggle('gotpic',live&&zero<3);
  tile.querySelector('.vtst').textContent=!live?'Loading the stream…':zero>=3?'No picture right now: the shared window may be minimized':`${v.frameHeight||'?'}p · ${fps} fps · ${(kb/1000).toFixed(1)} Mbps`;
 },1000);
}

/* ---------- the stage (full voice channel view, or call panel in a DM) ---------- */
function stageEl(){
 let st=$('vcstage');if(st)return st;
 st=document.createElement('div');st.id='vcstage';st.hidden=true;
 st.innerHTML='<div class="vgrid" id="vgrid"></div><div class="vjoin" id="vjoin" hidden></div><div class="vctl" id="vctl"></div>';
 const msgs=$('msgs');msgs.parentNode.insertBefore(st,msgs);
 st.addEventListener('click',stageClick);
 st.addEventListener('input',e=>{const r=e.target.closest('.vvol');if(r){const v=r.closest('.vt').querySelector('video');if(v)v.volume=r.value/100}});
 return st;
}
function vcRoute(){
 const st=stageEl(),main=document.querySelector('.main');
 const ch=S.vcv&&!S.home&&(S.chans[S.sel.s]||[]).find(c=>c.id===S.vcv);
 const dm=!ch&&S.home&&S.dmSel&&VC.room&&VC.room.kind==='dm'&&VC.room.id===S.dmSel;
 main.classList.toggle('vcmode',!!ch);document.body.classList.toggle('vcfull',!!ch);
 const chat=!!(ch&&ch.chat_enabled&&S.vchat),vb=$('vchatBtn');
 main.classList.toggle('vchat',chat);
 if(vb){vb.hidden=!(ch&&ch.chat_enabled);vb.classList.toggle('on',chat);vb.title=chat?'Hide chat':'Show chat';vb.setAttribute('aria-label',vb.title);if(chat){S.vchatNew=0;markChatBtn()}}main.classList.toggle('dmcall',!!dm);
 st.hidden=!(ch||dm);
 if(ch){
  const n=(OCC[ch.id]||[]).length;
  if(chat){
   if(S.sel.c!==ch.id){S.sel.c=ch.id;S.unread[ch.id]=0;S.msgs=[];S.loading=true;S.jump=true;loadMsgs()}
   renderStage();return false; // renderMsgs draws the chat next to the stage
  }
  $('chn').textContent='🔊 '+ch.name;$('cht').textContent=n?n+' in voice':'Voice channel';$('inp').disabled=true;
  renderStage();return true;
 }
 if(dm)renderStage();
 return false;
}
function stageItems(){
 const full=document.querySelector('.main').classList.contains('vcmode');
 const roomId=full?S.vcv:(VC.room&&VC.room.id);
 const joined=!!(VC.room&&VC.room.id===roomId);
 let ppl=full?(OCC[roomId]||[]).map(o=>Object.assign({},o,STR.flags[o.uid]||{})):(VC.room?[Object.assign({uid:VC.room.peer},STR.flags[VC.room.peer]||{})]:[]);
 if(joined){ppl=ppl.filter(p=>p.uid!==S.me.id);ppl.unshift(Object.assign({uid:S.me.id,me:true},myFlags()))}
 const items=[];
 ppl.forEach(p=>{items.push({key:'u:'+p.uid,uid:p.uid,type:'user',p});const sh=p.uid===S.me.id?!!S.share:(STR.sharing.has(p.uid)||!!p.sharing);if(sh)items.push({key:'s:'+p.uid,uid:p.uid,type:'screen',p})});
 return {items,joined,full,roomId};
}
function renderStage(){
 const st=$('vcstage');if(!st||st.hidden)return;
 const {items,joined,full}=stageItems(),grid=$('vgrid');
 if(S.vfocus&&!items.some(i=>i.key===S.vfocus))S.vfocus=null;
 grid.classList.toggle('spot',!!S.vfocus);grid.dataset.n=Math.min(items.length,9);
 const keep=new Set();
 items.forEach((it,i)=>{
  let el=null;for(const c of grid.children)if(c.dataset.key===it.key){el=c;break}
  if(!el)el=makeTile(it);
  updTile(el,it,joined);
  if(grid.children[i]!==el)grid.insertBefore(el,grid.children[i]||null);
  keep.add(it.key);
 });
 [...grid.children].forEach(el=>{if(!keep.has(el.dataset.key)){const v=el.querySelector('video');if(v)v.srcObject=null;el.remove()}});
 const vj=$('vjoin');vj.hidden=joined||!full;grid.hidden=full&&!joined&&!items.length;
 if(full&&!joined){const n=items.filter(i=>i.type==='user').length;vj.innerHTML=`<div class="vjc"><div class="vji">🔊</div><div><h2>${n?n+(n===1?' person is':' people are')+' hanging out':'Nobody is here yet'}</h2><p class="mute">${n?'Jump in and say hi.':'Be the first. Friends can join you any time.'}</p></div><button class="btn p vjb" data-vjoin="1" type="button">Join voice</button></div>`}
 $('vctl').innerHTML=joined?ctlHTML():'';
 if(S.share)updateShareInfo();
}
function makeTile(it){
 const el=document.createElement('div');el.className='vt'+(it.type==='screen'?' scr':'');el.dataset.key=it.key;
 if(it.type==='user'){el.dataset.vu=it.uid;el.innerHTML='<div class="vtb"></div><div class="vta"></div><div class="vtn"><span class="vti"></span><b></b></div>'}
 else el.innerHTML='<video class="vtv" playsinline autoplay></video><div class="vtph"><div class="vta"></div><span class="livep big">LIVE</span><div class="vtpb"></div></div><div class="vtn"><span class="livep">LIVE</span><b></b></div><div class="vtst"></div><div class="vtc"><input type="range" class="vvol" min="0" max="100" value="100" aria-label="Stream volume"><button type="button" data-vfull="1" title="Full screen" aria-label="Full screen">⛶</button><button type="button" class="vstopb" data-vstop="1"></button></div>';
 return el;
}
function updTile(el,it,joined){
 const p=P[it.uid]||{},f=it.p||{};
 el.classList.toggle('focus',S.vfocus===it.key);
 if(it.type==='user'){
  el.style.setProperty('--tc',p.banner_color||p.accent_color||'#5a3a28');
  const avHTML=av(p);if(el._av!==avHTML){el.querySelector('.vta').innerHTML=avHTML;el._av=avHTML}
  el.querySelector('.vtn b').textContent=memberName(it.uid)+(it.uid===S.me.id?' (you)':'');
  el.querySelector('.vti').textContent=f.deaf?'🙉':f.muted?'🔇':'';
  el.classList.toggle('speak',!!VC.speak[it.uid]&&!f.muted);
  return;
 }
 const me=it.uid===S.me.id,watching=STR.watch===it.uid,v=el.querySelector('video');
 el.querySelector('.vtn b').textContent=me?'Your screen':memberName(it.uid)+'’s screen';
 const avHTML=av(p);if(el._av!==avHTML){el.querySelector('.vta').innerHTML=avHTML;el._av=avHTML}
 const info=me?(S.share&&S.share.c.label):((STR.info[it.uid]||f.info||{}).label||'');
 el.classList.toggle('mine',me);el.classList.toggle('watching',watching);
 if(me){
  if(S.share&&v.srcObject!==S.share.stream){v.srcObject=S.share.stream;v.muted=true;v.classList.add('self');v.play().catch(()=>{})}
  el.classList.add('gotpic');el.querySelector('.vstopb').textContent='Stop sharing';el.querySelector('.vstopb').dataset.vstop='share';
 }else if(watching){
  const ms=remoteStream(it.uid);if(ms&&v.srcObject!==ms){v.srcObject=ms;v.muted=VC.deaf;v.play().catch(()=>{})}
  el.querySelector('.vstopb').textContent='Stop watching';el.querySelector('.vstopb').dataset.vstop='watch';
 }else{
  if(v.srcObject){v.srcObject=null}el.classList.remove('gotpic');
  el.querySelector('.vtst').textContent='';
 }
 el.querySelector('.vtpb').innerHTML=me?'':watching?'<span class="mute small">Loading the stream…</span>':`<button type="button" class="btn p" data-watch="${esc(it.uid)}" ${joined?'':'disabled'}>${joined?'Watch stream':'Join to watch'}</button>${info?`<small>${esc(info)}</small>`:''}`;
}
function ctlHTML(){
 const sh=!!S.share;
 return `<div class="vcp2"><button type="button" data-va="mic" class="${VC.muted?'off':''}" title="${VC.muted?'Unmute':'Mute'}" aria-label="${VC.muted?'Unmute':'Mute'}">${VC.muted?'🔇':'🎙️'}</button><button type="button" data-va="deaf" class="${VC.deaf?'off':''}" title="${VC.deaf?'Undeafen':'Deafen'}" aria-label="${VC.deaf?'Undeafen':'Deafen'}">${VC.deaf?'🙉':'🎧'}</button>${canShare()?`<button type="button" data-va="share" class="${sh?'live':''}" title="${sh?'Stop sharing':'Share your screen'}" aria-label="${sh?'Stop sharing':'Share your screen'}">${sh?'⏹':'🖥️'}</button>`:''}${clipsOn()?'<button type="button" data-va="clip" title="Clip it! (Ctrl+Shift+C)" aria-label="Clip it">🎬</button>':''}<button type="button" data-va="leave" class="leave" title="Leave" aria-label="Leave">📞</button></div>`;
}
function stageClick(e){
 const b=e.target.closest('button,[data-key]');if(!b)return;
 if(b.dataset.vjoin){const c=(S.chans[S.sel.s]||[]).find(x=>x.id===S.vcv);if(c)joinVC(c);return}
 if(b.dataset.watch)return watchStream(b.dataset.watch);
 if(b.dataset.vstop==='watch')return stopWatching();
 if(b.dataset.vstop==='share')return stopShare();
 if(b.dataset.vfull){const t=b.closest('.vt');if(document.fullscreenElement)document.exitFullscreen();else if(t.requestFullscreen)t.requestFullscreen().catch(()=>{});return}
 const a=b.dataset.va;
 if(a==='mic')return toggleMute();
 if(a==='deaf')return toggleDeaf();
 if(a==='clip')return makeClip('button');
 if(a==='leave')return leaveCall();
 if(a==='share')return S.share?stopShare():openSharePop(b);
 if(b.dataset.key&&b.tagName!=='BUTTON'&&!e.target.closest('input,.vtc')){S.vfocus=S.vfocus===b.dataset.key?null:b.dataset.key;renderStage()}
}
function openSharePop(btn){
 let p=$('shpop');
 if(!p){p=document.createElement('div');p.id='shpop';p.hidden=true;document.body.appendChild(p);
  p.addEventListener('click',e=>{const o=e.target.closest('[data-q]');if(o){p.hidden=true;startShare(o.dataset.q)}});
  p.addEventListener('change',e=>{if(e.target.id==='shaud')setSet('shareAudio',e.target.checked)});
  document.addEventListener('mousedown',e=>{if(!p.hidden&&!e.target.closest('#shpop')&&!e.target.closest('[data-va="share"]'))p.hidden=true});
 }
 const def=getSet('shareQ','720p60');
 p.innerHTML='<b>Share your screen</b>'+Object.entries(SHAREQ).map(([k,c])=>`<button type="button" data-q="${k}" class="${k===def?'on':''}"><span>${c.label}</span><small>${c.sub}</small></button>`).join('')+`<label class="chk2"><input type="checkbox" id="shaud" ${getSet('shareAudio',true)?'checked':''}><span>Share sound too</span></label><p class="mute small">Nothing is uploaded until someone presses Watch.</p>`;
 p.hidden=false;const r=btn.getBoundingClientRect();p.style.left=Math.max(8,Math.min(innerWidth-p.offsetWidth-8,r.left+r.width/2-p.offsetWidth/2))+'px';p.style.top=(r.top-p.offsetHeight-10)+'px';
}
document.addEventListener('click',e=>{const o=e.target.closest('#shpop [data-q]');if(o)setSet('shareQ',o.dataset.q)},true);

/* ---------- clips of streams: picture + voices ---------- */
function clipStreamStart(){
 if(!clipsOn()||!getSet('clipStream',true)||!CLIP.ctx||STR.rec||!window.MediaRecorder)return;
 const vt=S.share?S.share.vt:(STR.watch&&STR.remote[STR.watch]&&STR.remote[STR.watch].v);if(!vt)return;
 if(!CLIP.dest){CLIP.dest=CLIP.ctx.createMediaStreamDestination();CLIP.mix.connect(CLIP.dest)}
 if(STR.watch&&STR.remote[STR.watch]&&STR.remote[STR.watch].a)clipAdd('scr:'+STR.watch,new MediaStream([STR.remote[STR.watch].a]));
 if(S.share&&S.share.at)clipAdd('scr:me',new MediaStream([S.share.at]));
 const mime=['video/webm;codecs=vp8,opus','video/webm;codecs=vp9,opus','video/webm'].find(m=>MediaRecorder.isTypeSupported(m));if(!mime)return;
 const len=getSet('clipLen',30),ms=new MediaStream([vt,CLIP.dest.stream.getAudioTracks()[0]]),vbps=Math.min(2500000,Math.floor(20*8e6/(2*len)));
 const mk=()=>{const r={chunks:[],start:Date.now()};try{r.mr=new MediaRecorder(ms,{mimeType:mime,videoBitsPerSecond:vbps,audioBitsPerSecond:96000});r.mr.ondataavailable=e=>{if(e.data&&e.data.size)r.chunks.push(e.data)};r.mr.start(1000)}catch(e){return null}return r};
 const R=STR.rec={mime,len,a:mk(),b:null};
 R.t=setTimeout(()=>{if(STR.rec===R)R.b=mk()},len*1000);
 R.iv=setInterval(()=>{if(STR.rec!==R)return;['a','b'].forEach(k=>{const r=R[k];if(r&&Date.now()-r.start>=2*len*1000){try{r.mr.stop()}catch(e){}R[k]=mk()}})},1000);
}
function clipStreamStop(){
 const R=STR.rec;if(!R)return;STR.rec=null;clearTimeout(R.t);clearInterval(R.iv);
 ['a','b'].forEach(k=>{const r=R[k];if(r)try{r.mr.stop()}catch(e){}});
 Object.keys(CLIP.srcs||{}).filter(k=>k.startsWith('scr:')).forEach(clipRemove);
}
async function grabStreamClip(){
 const R=STR.rec;if(!R)return null;const now=Date.now(),need=R.len*1000;
 const rs=['a','b'].map(k=>[k,R[k]]).filter(([,r])=>r&&r.mr);if(!rs.length)return null;
 const ok=rs.filter(([,r])=>now-r.start>=need).sort((x,y)=>y[1].start-x[1].start);
 const [k,r]=ok[0]||rs.sort((x,y)=>x[1].start-y[1].start)[0];
 const blob=await new Promise(res=>{r.mr.onstop=()=>res(new Blob(r.chunks,{type:'video/webm'}));try{r.mr.stop()}catch(e){res(null)}});
 if(STR.rec===R){const nr={chunks:[],start:Date.now()};try{nr.mr=new MediaRecorder(r.mr.stream,{mimeType:R.mime,videoBitsPerSecond:r.mr.videoBitsPerSecond,audioBitsPerSecond:96000});nr.mr.ondataavailable=e=>{if(e.data&&e.data.size)nr.chunks.push(e.data)};nr.mr.start(1000);R[k]=nr}catch(e){R[k]=null}}
 return blob&&blob.size?{blob,secs:(now-r.start)/1000}:null;
}
const _makeVoiceClip=makeClip;
makeClip=async function(src){
 if(!STR.rec)return _makeVoiceClip(src);
 const now=Date.now();if(now-CLIP.last<3000)return;CLIP.last=now;
 const g=await grabStreamClip();if(!g)return _makeVoiceClip(src);
 const who=S.share?'your stream':memberName(STR.watch)+'’s stream';
 const clip={id:now,at:new Date().toISOString(),room:(VC.room?(VC.room.kind==='vc'?'#'+VC.room.name:'Call with '+VC.room.name):'Voice')+' · '+who,secs:g.secs,size:g.blob.size,blob:g.blob,kind:'video',mime:'video/webm',via:src};
 try{await clipPut(clip)}catch(e){return toast('Could not save the clip.')}
 const bar=document.querySelector('.vcbar');if(bar){bar.classList.remove('clipflash');void bar.offsetWidth;bar.classList.add('clipflash')}
 toast('🎬 Clipped '+who+'! Saved in Settings → Voice & Clips.');
};
const _clipAddPrev=clipAdd;
clipAdd=function(uid,stream){if(STR.noclip.has(uid))return;return _clipAddPrev(uid,stream)};
