/* phones and tablets get the touch build, unless ?desktop=1 is in the address */
if(/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)&&matchMedia('(pointer:coarse)').matches&&!/[?&]desktop=1/.test(location.search)){location.replace('mobile.html'+location.hash)}
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
