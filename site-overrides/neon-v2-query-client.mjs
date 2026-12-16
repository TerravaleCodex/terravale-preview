// Staging native V2 read transport. Server RLS remains authoritative.
const ENDPOINT='https://ep-young-mode-bg86754w.apirest.c-9.eu-central-1.aws.neon.tech/terravale/rest/v1';
const columns=Object.freeze({
 campaigns:['id','name','description','owner_id','created_at','long_description','theme','genre'],
 campaign_members:['campaign_id','user_id','role'],
 characters:['id','campaign_id','owner_id','name','status','approved_build','created_at','portrait_path','sheet_visible_to_party'],
 character_state:['character_id','hp','temp_hp','resources','conditions','inventory','updated_at','blood_state','death_saves'],
 character_item_properties:['character_id','item_id','properties','updated_at']
});
const relations=Object.freeze({characters:['character_state','character_item_properties']});
const fail=(message,status)=>({data:null,error:{message,status}});
function selection(table,source){
 if(typeof source!=='string'||source.length>2000)throw Error('Invalid selection');
 const s=source.replace(/\s/g,'');let depth=0,start=0,parts=[];
 for(let i=0;i<s.length;i++){if(s[i]==='(')depth++;if(s[i]===')')depth--;if(depth<0||depth>1)throw Error('Unsupported relation');if(s[i]===','&&depth===0){parts.push(s.slice(start,i));start=i+1;}}
 if(depth!==0)throw Error('Invalid selection');parts.push(s.slice(start));
 return parts.map(p=>{if(p==='*')return columns[table].join(',');if(columns[table].includes(p))return p;const m=/^([a-z_]+)\(([^()]+)\)$/.exec(p);if(!m||!relations[table]?.includes(m[1]))throw Error('Unsupported selection');return m[1]+'('+selection(m[1],m[2])+')';}).join(',');
}
export function createNeonV2QueryClient({getAccessToken,request=globalThis.fetch}={}){
 if(typeof getAccessToken!=='function'||typeof request!=='function')throw Error('Neon session required');
 function from(table){
 let invalid=!Object.hasOwn(columns,table),selected=false,cardinality='many',count=false,head=false;const q=new URLSearchParams();
 const check=c=>{if(!columns[table]?.includes(c))invalid=true;return !invalid;};
 const value=v=>{if(!['string','number','boolean'].includes(typeof v)||String(v).length>512){invalid=true;return '';}return String(v);};
 const builder={
 select(fields='*',options={}){try{q.set('select',selection(table,fields));selected=true;count=options.count==='exact';head=options.head===true;}catch{invalid=true;}return builder;},
 eq(c,v){if(check(c))q.append(c,'eq.'+value(v));return builder;},
 neq(c,v){if(check(c))q.append(c,'neq.'+value(v));return builder;},
 is(c,v){if(check(c)&&[null,true,false].includes(v))q.append(c,'is.'+String(v));else invalid=true;return builder;},
 in(c,vs){if(check(c)&&Array.isArray(vs)&&vs.length<=300&&vs.every(v=>typeof v==='string'&&/^[A-Za-z0-9_-]+$/.test(v)))q.append(c,'in.('+vs.join(',')+')');else invalid=true;return builder;},
 order(c,{ascending=true}={}){if(check(c))q.set('order',[q.get('order'),c+(ascending?'.asc':'.desc')].filter(Boolean).join(','));return builder;},
 limit(n){if(Number.isInteger(n)&&n>=1&&n<=500)q.set('limit',String(n));else invalid=true;return builder;},
 range(a,b){if(Number.isInteger(a)&&Number.isInteger(b)&&a>=0&&b>=a&&b-a<500){q.set('offset',String(a));q.set('limit',String(b-a+1));}else invalid=true;return builder;},
 single(){cardinality='single';return builder;},maybeSingle(){cardinality='maybe';return builder;},
 insert(){invalid=true;return builder;},update(){invalid=true;return builder;},upsert(){invalid=true;return builder;},delete(){invalid=true;return builder;},
 async execute(){
 if(invalid||!selected)return fail('Unsupported Neon V2 table operation');
 try{const token=await getAccessToken();if(typeof token!=='string'||!/^[\w-]+\.[\w-]+\.[\w-]+$/.test(token))return fail('Neon sign-in required');
 const params=new URLSearchParams(q);if(!params.has('limit'))params.set('limit','500');
 const res=await request(ENDPOINT+'/'+table+'?'+params,{method:head?'HEAD':'GET',credentials:'omit',cache:'no-store',headers:{Authorization:'Bearer '+token,Accept:'application/json',...(count?{Prefer:'count=exact'}:{})}});
 if(!res.ok)return fail('Neon table read denied',res.status);
 const total=res.headers.get('content-range')?.split('/')[1],n=count&&/^\d+$/.test(total||'')?Number(total):null;
 if(head)return {data:null,error:null,count:n};
 const rows=await res.json();if(!Array.isArray(rows))return fail('Unexpected Neon response');
 if(cardinality!=='many'){if(rows.length>1||(!rows.length&&cardinality==='single'))return fail('Unexpected row count',406);return {data:rows[0]??null,error:null,count:n};}
 return {data:rows,error:null,count:n};
 }catch{return fail('Neon table read could not complete');}},
 then(resolve,reject){return builder.execute().then(resolve,reject);}
 };return Object.freeze(builder);
 }return Object.freeze({from});
}
