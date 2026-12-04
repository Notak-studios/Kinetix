checkUpdate();
sb.auth.onAuthStateChange((ev,sess)=>{
 if(ev==='PASSWORD_RECOVERY')setTimeout(openRecovery,400);
 if(sess&&sess.user){if(!S.me||S.me.id!==sess.user.id)setTimeout(()=>start(sess.user),0)}
 else if(S.me)setTimeout(stop,0);
});
setMode('login');
/* loading screen: the login screen only shows when there is really no session */
sb.auth.getSession().then(({data})=>{if(!(data&&data.session)&&!S.me){$('auth').hidden=false;bootDone()}}).catch(()=>{if(!S.me){$('auth').hidden=false;bootDone()}});
setTimeout(()=>{if(!BOOT.done){$('boott').textContent='Still connecting… check your internet connection.';$('bootretry').hidden=false}},10000);
if(location.hash==='#signup')setMode('signup');
