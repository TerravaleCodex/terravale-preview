// Use the client bundle graph so build-only packages stay out of the credits.
import {readFileSync, readdirSync, writeFileSync} from 'node:fs';
const [meta, output] = process.argv.slice(2);
const graph = JSON.parse(readFileSync(meta,'utf8'));
const dirs = new Set();
for (const entry of Object.values(graph.outputs)) {
  for (const [path, info] of Object.entries(entry.inputs)) {
    if (!info.bytesInOutput) continue;
    const match = path.match(/^(.*\bnode_modules\/(?:@[^/]+\/)?[^/]+)\//);
    if (match) dirs.add(match[1]);
  }
}
if (!dirs.size) throw new Error('No browser dependencies found');
const notices = ['Babylon Online — third-party software notices'];
for (const dir of [...dirs].sort()) {
  const pkg = JSON.parse(readFileSync(dir+'/package.json','utf8'));
  const files = readdirSync(dir).filter(f=>/^(licen[sc]e|copying|notice|copyrightnotice)(\..+)?$/i.test(f)).sort();
  if (!files.some(f=>/^(licen[sc]e|copying)/i.test(f))) throw new Error('Check licence for '+pkg.name);
  notices.push('='.repeat(60),pkg.name+' '+pkg.version+' · '+pkg.license);
  for (const file of files) notices.push(readFileSync(dir+'/'+file,'utf8').trim());
}
writeFileSync(output,notices.join('\n\n')+'\n');
