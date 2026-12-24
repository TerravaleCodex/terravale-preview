/* V2.68 public entrance: no maintenance page, dashboard redirect preserves OAuth. */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const launch=fs.readFileSync('site-overrides/launch-home.html','utf8');
const workflow=fs.readFileSync('.github/workflows/deploy.yml','utf8');
const oauth=fs.readFileSync('site-overrides/v2-discord-auth.mjs','utf8');
const V2='/terravale-preview/veiled-codex/';
assert.match(launch,/<title>Terravale — Choose your workspace<\/title>/);
assert.ok(launch.includes('href="'+V2+'"'),'Manual Enter button resolves to existing app');
const fallback=fs.readFileSync('site-overrides/legacy-entry.html','utf8');
assert.ok(fallback.includes('<noscript><meta http-equiv="refresh"'),'Legacy routes still forward');
assert.ok(!launch.includes('http-equiv="refresh"'),'No-JavaScript visitors keep the chooser');
assert.ok(launch.includes('href="/terravale-preview/babylon/"'));
assert.ok(launch.includes('Saves stay in this browser'));
assert.ok(!launch.includes('WE ARE EXPERIENCING'));
assert.ok(!launch.includes('SOME TECHNICAL DIFFICULTIES'));
assert.ok(!launch.includes('ARCANE_CORE_UNRESPONSIVE'));
assert.ok(workflow.includes('cp site-overrides/launch-home.html published/index.html'));
assert.ok(workflow.includes('cp site-overrides/legacy-entry.html published/404.html'));
assert.ok(!workflow.includes('cp site-overrides/awaiting-v2.html published/index.html'));
assert.ok(workflow.includes('The complete V2 client is not ready'));
assert.ok(workflow.includes('len(data["articles"])==283'));
assert.ok(workflow.includes('len(data["heritageArticles"])==36'));
assert.ok(workflow.includes('len(data["events"])==31'));
assert.ok(oauth.includes('https://terravalecodex.github.io'+V2),'Discord redirect destination retained');
for (const page of [launch,fallback]) {
const script=page.match(/<script>\s*([\s\S]*?)<\/script>/);
assert.ok(script,'Launch redirect exists');
for(const [query,hash] of [
 ['', ''],
 ['?code=oauth-123&state=abc%2Fdef','#/'],
 ['?error=access_denied&error_description=oops','#/characters'],
 ['?utm_source=discord','#/party']
]){
 const locations=[];
 const loc={search:query,hash,replace(url){locations.push(url)}};
 vm.runInNewContext(script[1],{location:loc,window:{location:loc}});
 assert.deepEqual(locations,page===launch&&!query&&!hash?[]:[V2+query+(hash||'#/')],'OAuth and explicit SPA routes must be preserved; fresh visits open the chooser');
}
}
assert.ok(!workflow.includes('Verify live technical difficulties page'));
assert.ok(!workflow.includes('retired root routes still return the holding page'));
if(fs.existsSync('published/veiled-codex/index.html')){
 const s=fs.readFileSync('published/veiled-codex/index.html','utf8');
 assert.ok(s.includes('data-source="v2-discord-auth.mjs"'));
 assert.ok(s.includes('data-source="v246-real-characters.js"'));
 assert.ok(s.includes('Terravale Codex V2.87'));
}
if(fs.existsSync('published/index.html')){
 const root=fs.readFileSync('published/index.html','utf8');
 assert.equal(root,launch,'Launched root page should match reviewed source');
}
console.log('PASS: chooser, legacy redirect, OAuth and V2 links');
