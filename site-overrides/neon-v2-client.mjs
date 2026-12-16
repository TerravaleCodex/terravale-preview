import {createNeonV2QueryClient} from './neon-v2-query-client.mjs';
import {createNeonReadOnlyBridge} from './neon-readonly-bridge.mjs';
import {createNeonGameplayClient} from './neon-gameplay-client.mjs';
import {buildV2ReadOnlyAccountContext,loadVerifiedV2AccountProfile} from './neon-v2-account-context.mjs';
const AUTH='https://ep-young-mode-bg86754w.neonauth.c-9.eu-central-1.aws.neon.tech/terravale/auth';
const DATA='https://ep-young-mode-bg86754w.apirest.c-9.eu-central-1.aws.neon.tech/terravale/rest/v1';
const CALLBACK='https://terravalecodex.github.io/terravale-preview/neon-staging-auth/';
const fail=message=>({data:null,error:{message}});
const jwt=x=>[x?.data?.token,x?.data?.session?.token,x?.session?.token,x?.token].find(t=>typeof t==='string'&&/^[\w-]+\.[\w-]+\.[\w-]+$/.test(t));
export function createV2NeonClient({authClient,request=globalThis.fetch}={}){
 if(!authClient||typeof request!=='function')throw TypeError('Neon Auth client required');
 let epoch=0,blocked=false;
 async function token(){
  if(blocked)throw Error('Signed out');
  const generation=epoch;
  let t;
  for(const method of ['token','getSession']){
   try{const r=await authClient[method]();if(!r?.error)t=jwt(r);}catch{}
   if(t)break;
  }
  if(!t){const r=await request(AUTH+'/token',{method:'GET',credentials:'include',cache:'no-store',headers:{Accept:'application/json'}});if(r.ok)t=jwt(await r.json());}
  if(!t||blocked||generation!==epoch)throw Error('Neon signed session unavailable');
  return t;
 }
 const read=createNeonReadOnlyBridge({dataApiUrl:DATA,getAccessToken:token,request});
 const write=createNeonGameplayClient({getAccessToken:token,request});
 const query=createNeonV2QueryClient({getAccessToken:token,request});
 async function profile(){
  const generation=epoch;
  const direct=await read.rpc('terravale_neon_staging_account_bootstrap');
  const result=await loadVerifiedV2AccountProfile(read,direct);
  if(result.error||blocked||generation!==epoch)throw Error('Verified original account unavailable');
  const p=Array.isArray(result.data)?result.data[0]:result.data;
  return buildV2ReadOnlyAccountContext(p).state;
 }
 const auth=Object.freeze({
  async getSession(){try{if(blocked)return {data:{session:null},error:null};const generation=epoch;const r=await authClient.getSession();if(r.error)return fail('Neon session unavailable');if(!r.data?.user&&!r.data?.session?.user)return {data:{session:null},error:null};const s=await profile();if(generation!==epoch||blocked)return fail('Session changed');return {data:{session:{user:s.user}},error:null};}catch{return fail('Neon session verification failed');}},
  async getUser(){try{return {data:{user:(await profile()).user},error:null};}catch{return fail('Original account verification failed');}},
  async signInWithOAuth({provider,options}={}){if(provider!=='discord'||options?.redirectTo!==CALLBACK)return fail('Only staging Discord callback is permitted');try{epoch++;blocked=false;const r=await authClient.signIn.social({provider:'discord',callbackURL:CALLBACK});return r?.error?fail('Discord sign-in failed'):{data:null,error:null};}catch{return fail('Discord sign-in failed');}},
  async signOut(){epoch++;blocked=true;try{const r=await authClient.signOut();return r?.error?fail('Neon sign-out failed'):{data:null,error:null};}catch{return fail('Neon sign-out failed');}}
 });
 const blockedStorage=()=>({getPublicUrl:()=>({data:{publicUrl:''}}),upload:async()=>fail('Neon storage migration incomplete'),remove:async()=>fail('Neon storage migration incomplete'),createSignedUrl:async()=>fail('Neon storage migration incomplete')});
 return Object.freeze({auth,from:query.from,async rpc(name,args={}){
  if(name==='terravale_sync_discord_profile'){if(Object.keys(args).length)return fail('Unexpected profile parameters');try{return {data:(await profile()).profile,error:null};}catch{return fail('Profile verification failed');}}
  return write.rpc(name,args);
 },storage:Object.freeze({from:blockedStorage}),migrationSource:'neon-staging',isProductionReady:false});
}
