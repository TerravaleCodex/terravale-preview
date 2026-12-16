"use strict";
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
const src="published/veiled-codex/index.html",dst="published/neon-staging-auth/v2-integration";
const original=fs.readFileSync(src,"utf8");
const digest=x=>crypto.createHash("sha256").update(x).digest("hex");
const before=digest(original);
let html=original;
const marker=/<script type="module" data-source="v2-discord-auth\.mjs">[\s\S]*?<\/script>/g;
if([...html.matchAll(marker)].length!==1)throw Error("Expected exactly one original auth module");
const auth=fs.readFileSync("site-overrides/v2-discord-auth.mjs","utf8");
const start=auth.indexOf("import { createClient }"),end=auth.indexOf("const state =");
if(start<0||end<start)throw Error("Original account integration changed");
const replacement='import {createAuthClient} from "https://esm.sh/@neon/auth@0.8.2?bundle";\nimport {createV2NeonClient} from "./neon-v2-client.mjs";\nconst AVATAR_BUCKET="terravale-profile-avatars";\nconst supabase=createV2NeonClient({authClient:createAuthClient("https://ep-young-mode-bg86754w.neonauth.c-9.eu-central-1.aws.neon.tech/terravale/auth")});\n';
let adapted=auth.slice(0,start)+replacement+auth.slice(end);
adapted=adapted.replace(/const redirectTo = location\.origin[\s\S]*?location\.origin \+ location\.pathname;/,'const redirectTo="https://terravalecodex.github.io/terravale-preview/neon-staging-auth/";');
if(!adapted.includes('const redirectTo="https://terravalecodex.github.io/terravale-preview/neon-staging-auth/";'))throw Error("Callback adaptation failed");
// Never clear real V2 workspace keys from a same-origin staging build.
adapted=adapted.replace("    clearOldShowcaseOnce();","    // No production local workspace reset in this integration build.");
html=html.replace(marker,()=>'<script type="module" data-source="neon-v2-integration-auth.mjs">\n'+adapted+'\n</script>');
// Do not publish this experimental full V2 clone to Pages: it shares origin
// with production and still contains original browser storage consumers.
const out=process.env.NEON_INTEGRATION_OUTPUT||".neon-integration-build";
if(path.resolve(out).startsWith(path.resolve("published")+path.sep)||path.resolve(out)===path.resolve("published"))throw Error("Integration build must remain outside published site");
fs.mkdirSync(out,{recursive:true});
fs.writeFileSync(path.join(out,"index.html"),html);
for(const name of ["neon-v2-client.mjs","neon-v2-query-client.mjs","neon-gameplay-client.mjs","neon-readonly-bridge.mjs","neon-v2-account-context.mjs"])fs.copyFileSync("site-overrides/"+name,path.join(out,name));
if(digest(fs.readFileSync(src,"utf8"))!==before)throw Error("Production build changed");
console.log("PASS: isolated V2 integration build; original production HTML unchanged");
