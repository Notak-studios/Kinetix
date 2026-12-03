checkUpdate();
sb.auth.onAuthStateChange((ev,sess)=>{
 if(sess&&sess.user){if(!S.me||S.me.id!==sess.user.id)setTimeout(()=>start(sess.user),0)}
 else if(S.me)setTimeout(stop,0);
});
$('auth').hidden=false;setMode('login');
if(location.hash==='#signup')setMode('signup');
