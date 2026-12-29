import {createAuthClient} from '@neon/auth';
const auth=createAuthClient('https://ep-young-mode-bg86754w.neonauth.c-9.eu-central-1.aws.neon.tech/terravale/auth');
const endpoint='https://br-wandering-queen-bg2v6gjp-babylondemo.compute.c-9.eu-central-1.aws.neon.tech/';
const callback=location.origin+'/terravale-preview/babylon/online/';

window.babylonNetwork=Object.freeze({
 async session(){
  const {data,error}=await auth.getSession();
  return {user:data?.user?.id,error:!!error};
 },
 async login(){
  const {error}=await auth.signIn.social({provider:'discord',callbackURL:callback,errorCallbackURL:callback+'?error=sign-in'});
  if(error)throw Error();
 },
 async logout(){const {error}=await auth.signOut();if(error)throw Error()},
 async send(path,payload){
 if(!/^[a-z]+$/.test(path))throw Error();
 const {data}=await auth.token();
 if(!data?.token)throw Object.assign(Error(),{denied:true,publicMessage:'Sign in again to open your campaign.'});
 const res=await fetch(endpoint+path,{method:'POST',redirect:'error',credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(20000),headers:{Authorization:'Bearer '+data.token,'Content-Type':'application/json'},body:JSON.stringify(payload)});

 return res;
 }
});
