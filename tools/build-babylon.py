"""Build the independent local preview from the reviewed HTML-first release."""
from pathlib import Path
import hashlib, tarfile, re, json, shutil, subprocess
root=Path(__file__).resolve().parents[1]
src=root/'site-overrides/babylon/5.77.3.tar.gz'
assert hashlib.sha256(src.read_bytes()).hexdigest()=='d3cb9775a338880726c40610f7c84c1ca9d0e4f603df41e7adaf65502432a9b7'
dest=root/'published/babylon'
if dest.exists(): shutil.rmtree(dest)  # generated Babylon output only
dest.mkdir(parents=True,exist_ok=True)
with tarfile.open(src) as archive:
    entries=archive.getmembers()
    assert len(entries)==157
    for item in entries:
        assert item.isfile() and re.fullmatch(r'(?:index.html|LICENSES_SRD.md|art/(?:archive|campaign)\.webp|(?:js|css)/(?:core|legacy)/[\w.-]+\.(?:js|css))',item.name),item.name
        path=dest/item.name
        path.parent.mkdir(exist_ok=True,parents=True)
        path.write_bytes(archive.extractfile(item).read())
patch=root/'site-overrides/babylon/5.77.4.patch'
assert hashlib.sha256(patch.read_bytes()).hexdigest()=='dc62d0bc1e803e290e93d3474d65dcfa3b74adb4eed8a5e052257607388f537f'
subprocess.run(['patch','--batch','--forward','--fuzz=0','-p1','-i',str(patch)],cwd=dest,check=True)
patch=root/'site-overrides/babylon/5.77.5.patch'
assert hashlib.sha256(patch.read_bytes()).hexdigest()=='1aad95cfa2cd925383a905082d4e10183009de5b8d0c63ea8c0d9e9ed49d60bb'
subprocess.run(['patch','--batch','--forward','--fuzz=0','-p1','-i',str(patch)],cwd=dest,check=True)
patch=root/'site-overrides/babylon/5.77.6.patch'
assert hashlib.sha256(patch.read_bytes()).hexdigest()=='940481c44fab8056bdcc0d347c7c1fbd726cba369203d006788fa4c5bb5f2fed'
subprocess.run(['patch','--batch','--forward','--fuzz=0','-p1','-i',str(patch)],cwd=dest,check=True)
patch=root/'site-overrides/babylon/5.77.7.patch'
assert hashlib.sha256(patch.read_bytes()).hexdigest()=='60391c958572be8a3b40a195f43dc055fc6ccfd391aa1b466c9a9855052f56be'
subprocess.run(['patch','--batch','--forward','--fuzz=0','-p1','-i',str(patch)],cwd=dest,check=True)
patch=root/'site-overrides/babylon/5.77.8.patch'
assert hashlib.sha256(patch.read_bytes()).hexdigest()=='fb2dad26fc777fc00e90e62a0f74880cb8c70155f58b99ca9c45422a720fd55d'
subprocess.run(['patch','--batch','--forward','--fuzz=0','-p1','-i',str(patch)],cwd=dest,check=True)
patch=root/'site-overrides/babylon/5.77.9.patch'
assert hashlib.sha256(patch.read_bytes()).hexdigest()=='c99ad0f5425b1dfd48861de22636b1f261439789c0ae9653f6656d6b16be1648'
subprocess.run(['patch','--batch','--forward','--fuzz=0','-p1','-i',str(patch)],cwd=dest,check=True)
patch=root/'site-overrides/babylon/5.77.10.patch'
assert hashlib.sha256(patch.read_bytes()).hexdigest()=='5d90e8d272500db7a111240d9e8b368eab6de0b4eda4b99e60173d7145ecdac4'
subprocess.run(['patch','--batch','--forward','--fuzz=0','-p1','-i',str(patch)],cwd=dest,check=True)
patch=root/'site-overrides/babylon/5.77.11.patch'
assert hashlib.sha256(patch.read_bytes()).hexdigest()=='88b1b4484004b5a10e4af9eeb2bff17cfdfe77ecfa404caa869e7017620ac144'
subprocess.run(['patch','--batch','--forward','--fuzz=0','-p1','-i',str(patch)],cwd=dest,check=True)
patch=root/'site-overrides/babylon/5.77.12.patch'
assert hashlib.sha256(patch.read_bytes()).hexdigest()=='e851cc1257c73d68cbb35444a282b06f6d34bf2fc89149809b43336df9e98fb1'
subprocess.run(['patch','--batch','--forward','--fuzz=0','-p1','-i',str(patch)],cwd=dest,check=True)
patch=root/'site-overrides/babylon/5.77.13.patch'
assert hashlib.sha256(patch.read_bytes()).hexdigest()=='967606bb25402782bbb0a6e3b2bf8cdba1a70624ca183ae16074e2d0719a1a0e'
subprocess.run(['patch','--batch','--forward','--fuzz=0','-p1','-i',str(patch)],cwd=dest,check=True)
patch=root/'site-overrides/babylon/5.77.14.patch'
assert hashlib.sha256(patch.read_bytes()).hexdigest()=='c011484365e1d3a90e9a6afee49744ed272aae4970235fe637e2508b40d9302b'
subprocess.run(['patch','--batch','--forward','--fuzz=0','-p1','-i',str(patch)],cwd=dest,check=True)
patch=root/'site-overrides/babylon/5.77.15.patch'
assert hashlib.sha256(patch.read_bytes()).hexdigest()=='27d6e87420aa783a560b648de24af0ebf8149f82fc38514ff0c566ce82a0e79d'
subprocess.run(['patch','--batch','--forward','--fuzz=0','-p1','-i',str(patch)],cwd=dest,check=True)
patch=root/'site-overrides/babylon/5.77.16.patch'
assert hashlib.sha256(patch.read_bytes()).hexdigest()=='38fb75f0354e7be1ef3ad1c18d97c0e42a3c079b3e7a7f6fd7ae94afd8c2149b'
subprocess.run(['patch','--batch','--forward','--fuzz=0','-p1','-i',str(patch)],cwd=dest,check=True)
patch=root/'site-overrides/babylon/5.77.17.patch'
assert hashlib.sha256(patch.read_bytes()).hexdigest()=='f89ff2df2a3887f94edec47053ea65bdbeaa481dd535d57703569a0bd7df17f3'
subprocess.run(['patch','--batch','--forward','--fuzz=0','-p1','-i',str(patch)],cwd=dest,check=True)
patch=root/'site-overrides/babylon/5.77.18.patch'
assert hashlib.sha256(patch.read_bytes()).hexdigest()=='d5b5091290eac38fa3045ba28a243ea6b3ed6533b763a00bbf599a74c36f2b4f'
subprocess.run(['patch','--batch','--forward','--fuzz=0','-p1','-i',str(patch)],cwd=dest,check=True)
patch=root/'site-overrides/babylon/5.77.19.patch'
assert hashlib.sha256(patch.read_bytes()).hexdigest()=='3234dbb1e4ee0c0febe0f1131aa1623738e5678a0363041c6852e443a84c1757'
subprocess.run(['patch','--batch','--forward','--fuzz=0','-p1','-i',str(patch)],cwd=dest,check=True)
patch=root/'site-overrides/babylon/5.77.20.patch'
assert hashlib.sha256(patch.read_bytes()).hexdigest()=='c9a524189c9e71cff541fbc9addd8b4c1174f771143e3c9e8a847fe3f1009067'
subprocess.run(['patch','--batch','--forward','--fuzz=0','-p1','-i',str(patch)],cwd=dest,check=True)
patch=root/'site-overrides/babylon/5.77.21.patch'
assert hashlib.sha256(patch.read_bytes()).hexdigest()=='5a2164e52bb4a0aec5160e8ae51b5ca5b65f023122fdee9e5aa0a94ec6a9dbd5'
subprocess.run(['patch','--batch','--forward','--fuzz=0','-p1','-i',str(patch)],cwd=dest,check=True)
patch=root/'site-overrides/babylon/5.77.22.patch'
assert hashlib.sha256(patch.read_bytes()).hexdigest()=='f64331d2e3caa047fc2a801192af3b68ff39610dc586efbac0d292a48bd0c6ff'
subprocess.run(['patch','--batch','--forward','--fuzz=0','-p1','-i',str(patch)],cwd=dest,check=True)
patch=root/'site-overrides/babylon/5.77.23.patch'
assert hashlib.sha256(patch.read_bytes()).hexdigest()=='56aa53a7714286d05a2a3c1841656b80d731ad5745a6bb7a277e6dd745da49e4'
subprocess.run(['patch','--batch','--forward','--fuzz=0','-p1','-i',str(patch)],cwd=dest,check=True)
patch=root/'site-overrides/babylon/5.77.24.patch'
assert hashlib.sha256(patch.read_bytes()).hexdigest()=='c27d63c819b7998349b9cffe0973413a2e2d1ab2bc9b28ec184c85def5fc3524'
subprocess.run(['patch','--batch','--forward','--fuzz=0','-p1','-i',str(patch)],cwd=dest,check=True)
patch=root/'site-overrides/babylon/5.77.25.patch'
assert hashlib.sha256(patch.read_bytes()).hexdigest()=='4a1eda9b67a32a94fc7a838289c817fe0bf499971137b6f5e1b5a057ef0f0472'
subprocess.run(['patch','--batch','--forward','--fuzz=0','-p1','-i',str(patch)],cwd=dest,check=True)
patch=root/'site-overrides/babylon/5.77.26.patch'
assert hashlib.sha256(patch.read_bytes()).hexdigest()=='f31ecbca09b47f0bf9f7db49bf15e63203fe83ef183d58188cc66129898d8b90'
subprocess.run(['patch','--batch','--forward','--fuzz=0','-p1','-i',str(patch)],cwd=dest,check=True)
patch=root/'site-overrides/babylon/5.77.27.patch'
assert hashlib.sha256(patch.read_bytes()).hexdigest()=='9fc8388ccd26b4844739536464618be6c659557398eb71e58ce95275f4beab14'
subprocess.run(['patch','--batch','--forward','--fuzz=0','-p1','-i',str(patch)],cwd=dest,check=True)
patch=root/'site-overrides/babylon/5.77.28.patch'
assert hashlib.sha256(patch.read_bytes()).hexdigest()=='7daf4fdfc7eaf16ad1df885df5751c25fc1926b9b62ef1c2255055d49af91b67'
subprocess.run(['patch','--batch','--forward','--fuzz=0','-p1','-i',str(patch)],cwd=dest,check=True)
files=[p for p in dest.rglob('*') if p.is_file()]
assert len(files)==161
for path in files:
    assert re.fullmatch(r'(?:index.html|LICENSES_SRD.md|art/(?:archive|campaign)\.webp|(?:js|css)/(?:core|legacy)/[\w.-]+\.(?:js|css))',str(path.relative_to(dest))),path
    if path.suffix in ('.js','.html'):
        # V2 and Babylon live on the same origin. Namespace even legacy draft keys.
        data=path.read_bytes().replace(b'localStorage.',b'babylonStorage.').replace(b'living-codex-v4-local',b'terravale-babylon-preview-v1')
        assert not re.search(rb'sb_secret_|sb_publishable_|supabase\.co|postgres(?:ql)?://|eyJhbGci|github_pat_',data)
        path.write_bytes(data)
entry=dest/'index.html'
html=entry.read_text()
for key in ['tv238-v14-content','v236-eight-character-data']:
    payload=json.loads(re.search(r'id="'+key+r'">(.+?)</script>',html)[1])
    assert not any(payload.values())
boot=re.search(r'<script>(.*?)</script>',html,re.S)
(dest/'preview.js').write_text("""const babylonStorage=(()=>{
  const prefix='babylon.preview.';
  const keys=()=>Object.keys(localStorage).filter(k=>k.startsWith(prefix));
  return Object.freeze({
    get length(){return keys().length},
    key:i=>keys()[i]?.slice(prefix.length)??null,
    getItem:k=>localStorage.getItem(prefix+k),
    setItem:(k,v)=>localStorage.setItem(prefix+k,v),
    removeItem:k=>localStorage.removeItem(prefix+k)
  });
})();
"""+boot[1])
html=html.replace(boot[0],'''<script src="./preview.js"></script>''')
html=html.replace('<meta charset="utf-8">','''<meta charset="utf-8">
<meta name="robots" content="noindex">
<meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; media-src blob: data:; connect-src 'none'; base-uri 'none'; form-action 'none'; object-src 'none'">
<style>
#tv-preview{background:#15131a;color:#ece6da;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:6px 18px;padding:8px 3%;font:13px/1.4 system-ui}
#tv-preview a{color:#ffda98;text-decoration:underline;text-underline-offset:3px}
@media(max-width:540px){#tv-preview{font-size:12px;gap:6px 10px}}
</style>''')
html=html.replace('</body>','''<footer id="tv-preview"><a href="credits/" target="_blank" rel="noopener" title="Credits and licences (opens in a new tab)">Credits</a></footer></body>''')
assert html.count('id="tv-preview"')==1 and 'V5.77.28' in html
# Keep data independent of interface changes, with stable cache keys.
def bundle(paths,kind):
    chunks=[(dest/p).read_bytes() for p in paths]
    data=(b'\n;\n' if kind=='js' else b'\n').join(chunks)
    name='css/core/' if kind=='css' else 'js/core/'
    name+='by-'+hashlib.sha256(data).hexdigest()[:18]+'.'+kind
    (dest/name).write_bytes(data)
    return './'+name
styles=re.compile(r'<link rel="stylesheet" href="([^"]+\.css)">')
css=bundle(styles.findall(html),'css')
html=styles.sub('',html).replace('</head>',f'<link rel="stylesheet" href="{css}"></head>')
scripts=re.compile(r'<script\b[^>]*?src="([^"]+\.js)"></script>')
groups=[]
for m in scripts.finditer(html):
    path=m[1]
    if path=='./preview.js' or ' defer ' in m[0]:continue
    group=path if path.endswith(('class-source-text.js','spell-catalogue.js')) else path.split('/')[-2]
    if not groups or groups[-1][0]!=group:groups.append((group,[]))
    groups[-1][1].append(path)
tags={}
for _,paths in groups:
    tags.update(dict.fromkeys(paths,''))
    tags[paths[-1]]='<script src="'+bundle(paths,'js')+'"></script>'
html=scripts.sub(lambda m:tags.get(m[1],m[0]),html)
# Write the embedded offline icons as cacheable PNG assets on Pages.
import base64
def app_icon(m):
    raw=base64.b64decode(m[1],validate=True)
    assert raw.startswith(bytes.fromhex('89504e470d0a1a0a'))
    width=int.from_bytes(raw[16:20],'big')
    assert width in (32,96,180)
    path=f'art/babylon-{width}-{hashlib.sha256(raw).hexdigest()[:10]}.png'
    (dest/path).write_bytes(raw)
    return './'+path
html=re.sub(r'data:image/png;base64,([A-Za-z0-9+/=]+)',app_icon,html)
for asset in re.findall(r'(?:src|href)="\./([^"]+)"',html):assert (dest/asset).is_file(),asset
# Check the files actually linked by the generated page, not loose source files.
scripts_on_page=''.join((dest/name).read_text() for name in re.findall(r'src="\./([^"]+\.js)"',html))
for marker in ('LivingCodexSpellUI?.mountRoom','dataset.roomCast','rs-config','rs-charges','rs-levels','bt-effects'):
    assert marker in scripts_on_page, 'Missing Session Room control: '+marker
# Render the existing attribution notices verbatim with accessible links.
from html import escape
assets=root/'site-overrides/babylon'
credits=(assets/'credits.html').read_text(encoding='utf-8')
notices=(dest/'LICENSES_SRD.md').read_text(encoding='utf-8').splitlines()
for tag,edition in [('SRD51','5.1'),('SRD521','5.2.1')]:
    notice,=[n for n in notices if n.startswith('This work includes material') and 'System Reference Document '+edition in n]
    linked=re.sub(r'https://[^ ]+?(?=\.(?: |$))',r'<a href="\g<0>">\g<0></a>',escape(notice))
    assert linked.count('<a href=')==2
    credits=credits.replace('{{'+tag+'}}',linked)
icon,=(dest/'art').glob('babylon-96-*.png')
credits=credits.replace('{{ICON}}',icon.relative_to(dest).as_posix())
credits=credits.replace('{{LUCIDE}}',escape((assets/'lucide-LICENSE.txt').read_text(encoding='utf-8')))
assert '{{' not in credits and 'href="credits/"' in html
(dest/'credits').mkdir()
(dest/'credits/index.html').write_text(credits,encoding='utf-8')
entry.write_text(html)
print('Babylon V5.77.28 · local-only preview assembled')
