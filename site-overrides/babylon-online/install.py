from pathlib import Path
import sys
out=Path(sys.argv[1])
app=out.parent/'index.html'
html=app.read_text()
online=(out/'index.html').read_text()
net='<script type="module" src="./network.js"></script>'
(out/'connection.html').write_text(online.split('<title>')[0]+net+'</head><body></body></html>')
(out/'index.html').write_text(online.replace('<script type="module"',net+'<script type="module"',1))
body=online.split('<body>')[1].split('</body>')[0]
body=body.split('<footer>')[0]+'</main>'
assert "connect-src 'none';" in html and html.count('</body>')==1
html=html.replace("connect-src 'none';","connect-src 'none'; frame-src 'self';")
html=html.replace('</body>', '<template id="by-online-template">'+body+'</template><script type="module" src="./online/client.js"></script></body>')
app.write_text(html)
