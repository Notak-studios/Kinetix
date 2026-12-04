import re,os
import os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
S='src/';r=lambda f:open(S+f,encoding='utf8').read()
fav=r('favicon.html');base=r('base.css');extra=r('extra.css');body=r('body.html')
js=r('core.js')+'\n'+r('admin.js')+'\n'+r('ext.js')+'\n'+r('v3.js')+'\n'+r('vc2.js')+'\n'+r('k4.js')
def page(mobile):
    css=base+'\n'+extra+'\n'+r('v3.css')+'\n'+r('vc.css')+'\n'+r('k4.css')+'\n'+(r('mobile.css') if mobile else r('desktop.css'))
    plat=r('mobile.js') if mobile else r('desktop.js')
    head='<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover'+(', maximum-scale=1, user-scalable=no' if mobile else '')+'">'
    return f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Kinetix</title>
{fav}
{head}
<meta name="theme-color" content="#e84a00">
<link rel="manifest" href="manifest.webmanifest">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@600;800&family=DM+Sans:wght@400;500;700&display=swap">
<style>
{css}
</style>
</head>
<body class="{'mobile' if mobile else 'desktop'}">
{body}
<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js"></script>
<script>
const MOBILE={'true' if mobile else 'false'};
{js}
{plat}
{r('boot.js')}
</script>
</body>
</html>
'''
os.makedirs('dist',exist_ok=True)
open('dist/app.html','w',encoding='utf8').write(page(False))
open('dist/mobile.html','w',encoding='utf8').write(page(True))
print('built')
