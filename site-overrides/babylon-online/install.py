"""Publish a single account-backed app. Keep the previous callback URL for Discord."""
from pathlib import Path
from hashlib import sha256
import shutil, sys
out=Path(sys.argv[1])
app=out.parent/'index.html'
source=app.read_text()
online=Path('index.html').read_text()
net='<script type="module" src="./network.js"></script>'
prefix=online.split('<title>')[0]+net+'</head>'
(out/'connection.html').write_text(prefix+'<body></body></html>')
(out/'index.html').write_text(prefix+'''<body><p id="status">Opening Babylon…</p>
<a href="../">Return to Babylon</a><script type="module" src="./callback.js"></script></body></html>''')
body=online.replace('../art/', './art/').replace('href="../"','href="./"').split('<body>')[1].split('<footer>')[0]+'</main>'
icons=source[source.index('<svg aria-hidden="true" width="0"'):source.index('</svg>',source.index('<svg aria-hidden="true" width="0"'))+6]
body=icons+body
nav=source[source.index('<nav id="babylon-spaces"'):source.index('</nav>',source.index('<nav id="babylon-spaces"'))+6]
nav=nav.replace('href="#/studio" hidden','href="#/studio"')
icon,=(app.parent/'art').glob('babylon-32-*.png')
html=online.split('<meta http-equiv')[0]+'''<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'none'; frame-src 'self'; base-uri 'none'; form-action 'none'">
<title>Babylon · Terravale</title><link rel="icon" href="./art/'''+icon.name+'''">
<link rel="stylesheet" href="./online/header.css"></head><body>
<header id="babylon-bar">'''+nav+'''<div class="top-right"></div></header>
<div id="by-online"><p role="status">Connecting to Babylon…</p><noscript>Enable JavaScript to sign in.</noscript></div>
<template id="by-online-template">'''+body+'''</template>
<script type="module" src="./online/client.js"></script>
<footer id="tv-preview"><a href="credits/" target="_blank" rel="noopener">Credits</a></footer></body></html>'''
app.write_text(html)
for folder in ['js','css']:
    shutil.rmtree(app.parent/folder)
(app.parent/'preview.js').unlink()
assets=('reference.js','client.js','network.js','online.css','header.css','callback.js')
release=sha256(b''.join((out/n).read_bytes() for n in assets)).hexdigest()[:14]
for page in (app,out/'index.html',out/'connection.html'):
    content=page.read_text()
    for name in assets:
        content=content.replace('/'+name+'"','/'+name+'?v='+release+'"')
    page.write_text(content)
assert html.count('id="tv-preview"')==1 and nav.count('<a ')==4
assert all(x not in html for x in ['preview.js','Offline Adventurer','Local Babylon','by-storage','./js/'])
assert not any(p.suffix=='.js' and out not in p.parents for p in app.parent.rglob('*.js'))
# Check asset references in the main page, account callback and network frame.
from html.parser import HTMLParser
class Assets(HTMLParser):
    def handle_starttag(self,tag,attrs):
        for key,value in attrs:
            if key in ('src','href') and value and not value.startswith(('#','https:','data:')):
                assert (self.page.parent/value.split('?')[0]).exists(),value
for page in (app,out/'index.html',out/'connection.html'):
    parser=Assets()
    parser.page=page
    parser.feed(page.read_text())
    parser.close()
