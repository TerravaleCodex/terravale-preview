// Keep OAuth on the registered path. This endpoint never renders a second app.
const back=error=>location.replace(error?'../?error=sign-in#/':'../#/');
try{
 if(location.search==='?signin=discord'&&sessionStorage.getItem('by.return')==='1'){
  sessionStorage.removeItem('by.return');
  history.replaceState(null,'','./');
  await window.babylonNetwork.login();
 }else{
  if(!new URLSearchParams(location.search).has('error'))await window.babylonNetwork.session();
  back(new URLSearchParams(location.search).has('error'));
 }
}catch{back(true)}
