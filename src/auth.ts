/**
 * 本机演示身份服务。
 * 账号、会话、验证码和登录限流只保存在当前浏览器，不发送网络请求，也不构成真实访问控制。
 * 接入身份服务时沿用这组函数签名，替换实现即可，登录页与控制台入口无需改动。
 */
export type StorageLike=Pick<Storage,'getItem'|'setItem'|'removeItem'>;
export type SessionKind='account'|'demo';
export interface AuthSession{kind:SessionKind;accountId:string;displayName:string;expiresAt:number;remember:boolean}
export type AuthError='invalid'|'locked'|'exists'|'unknown'|'code'|'storage';
export type AuthResult={ok:true;session?:AuthSession}|{ok:false;error:AuthError;retryAfterSec?:number};
export type GateReason='signout'|'expired'|'required';
export type AccountProblem='required'|'length'|'whitespace';
export type PasswordProblem='required'|'length'|'edge-space';
export interface AuthOptions{local?:StorageLike|null;session?:StorageLike|null;iterations?:number;now?:()=>number}
export interface RegisterInput{account:string;displayName?:string;password:string;code:string;remember?:boolean}
export type CodePurpose='register'|'reset';
export type CodeResult={ok:true;code:string;expiresInSec:number;cooldownSec:number}|{ok:false;error:'storage'};

const KEYS={accounts:'agent-admin.auth.v1.accounts',session:'agent-admin.auth.v1.session',attempts:'agent-admin.auth.v1.attempts',lastAccount:'agent-admin.auth.v1.last-account',gate:'agent-admin.auth.v1.gate',lastEnd:'agent-admin.auth.v1.last-end',codes:'agent-admin.auth.v1.codes'};
const TAB_SESSION_MS=12*60*60*1000,REMEMBERED_SESSION_MS=7*24*60*60*1000,LOCK_MS=60*1000,MAX_ATTEMPTS=5,CODE_TTL_MS=10*60*1000,CODE_RESEND_MS=30*1000,DEFAULT_ITERATIONS=60_000;
const ENTRIES=['index.html','web/index.html','desktop/index.html','tablet/index.html','mobile/index.html'],ENTRY_PARAMS=['device','host','theme','ui'],DEFAULT_TARGET='web/index.html#/w/demo/home';
const PROBE='__agent_admin_auth_probe__';

type AccountRecord={id:string;account:string;displayName:string;createdAt:number;salt:string;verifier:string};
type Attempt={count:number;lockedUntil:number};
type CodeRecord={code:string;expiresAt:number;nextAt:number};
type Store={ok:boolean;get<T>(key:string,fallback:T):T;set(key:string,value:unknown):void;remove(key:string):void};

function memoryStorage():StorageLike{const map=new Map<string,string>();return{getItem:key=>map.get(key)??null,setItem:(key,value)=>{map.set(key,value)},removeItem:key=>{map.delete(key)}}}
function browserStorage(kind:'localStorage'|'sessionStorage'):StorageLike|null{
 if(typeof window==='undefined')return null;
 try{const source=(window as unknown as Record<string,StorageLike|undefined>)[kind];if(!source)return null;source.setItem(PROBE,'1');source.removeItem(PROBE);return source}catch{return null}
}
function createStore(source:StorageLike):Store{
 return{ok:true,get<T>(key:string,fallback:T):T{try{const raw=source.getItem(key);return raw==null?fallback:JSON.parse(raw) as T}catch{return fallback}},set(key:string,value:unknown){source.setItem(key,JSON.stringify(value))},remove(key:string){source.removeItem(key)}}
}
const toBase64=(bytes:ArrayBuffer|Uint8Array)=>btoa(String.fromCharCode(...new Uint8Array(bytes as ArrayBufferLike)));
const normalize=(value:string)=>value.trim().toLowerCase();
const secondsLeft=(until:number,now:number)=>Math.max(1,Math.ceil((until-now)/1000));

export function createAuth(options:AuthOptions={}){
 const now=options.now??(()=>Date.now()),iterations=options.iterations??DEFAULT_ITERATIONS;
 const localSource=options.local===undefined?browserStorage('localStorage'):options.local,tabSource=options.session===undefined?browserStorage('sessionStorage'):options.session;
 const local=createStore(localSource??memoryStorage()),tab=createStore(tabSource??localSource??memoryStorage());
 // 持久存储不可用时账号无法跨页面保留，登录与注册直接报错，只保留演示入口。
 const persistent=!!localSource;
 const accounts=()=>local.get<AccountRecord[]>(KEYS.accounts,[]);
 const attempts=()=>local.get<Record<string,Attempt>>(KEYS.attempts,{});
 const codes=()=>local.get<Record<string,CodeRecord>>(KEYS.codes,{});
 async function verifier(password:string,salt:string){
  const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveBits']);
  const bits=await crypto.subtle.deriveBits({name:'PBKDF2',salt:new TextEncoder().encode(salt),iterations,hash:'SHA-256'},key,256);
  return toBase64(bits);
 }
 const random=(bytes:number)=>toBase64(crypto.getRandomValues(new Uint8Array(bytes)));
 const codeKey=(purpose:CodePurpose,account:string)=>`${purpose}:${account}`;
 function issue(session:Omit<AuthSession,'expiresAt'>):AuthSession{
  // 新会话只落在一处存储，另一处的旧会话一并清掉，否则先前的标签页会话会盖过后来“保持登录”的会话。
  const target=session.remember?local:tab;(session.remember?tab:local).remove(KEYS.session);
  const record={...session,expiresAt:now()+(session.remember?REMEMBERED_SESSION_MS:TAB_SESSION_MS)};
  target.set(KEYS.session,record);local.remove(KEYS.lastEnd);return record;
 }
 const guard=async(action:()=>Promise<AuthResult>):Promise<AuthResult>=>{try{return await action()}catch{return{ok:false,error:'storage'}}};

 async function register({account,displayName,password,code,remember=false}:RegisterInput):Promise<AuthResult>{
  return guard(async()=>{
   if(!persistent)return{ok:false,error:'storage'};
   const id=normalize(account);
   if(accounts().some(item=>item.account===id))return{ok:false,error:'exists'};
   if(!consumeCode('register',id,code))return{ok:false,error:'code'};
   const salt=random(16),record:AccountRecord={id:random(8),account:id,displayName:displayName?.trim()||account.trim(),createdAt:now(),salt,verifier:await verifier(password,salt)};
   local.set(KEYS.accounts,[...accounts(),record]);local.set(KEYS.lastAccount,account.trim());local.set(KEYS.gate,'1');
   return{ok:true,session:issue({kind:'account',accountId:record.id,displayName:record.displayName,remember})};
  });
 }
 async function authenticate({account,password,remember=false,rememberAccount=true}:{account:string;password:string;remember?:boolean;rememberAccount?:boolean}):Promise<AuthResult>{
  return guard(async()=>{
   if(!persistent)return{ok:false,error:'storage'};
   const id=normalize(account),record=accounts().find(item=>item.account===id),history=attempts(),state=history[id];
   if(state?.lockedUntil&&state.lockedUntil>now())return{ok:false,error:'locked',retryAfterSec:secondsLeft(state.lockedUntil,now())};
   if(record&&(await verifier(password,record.salt))===record.verifier){
    delete history[id];local.set(KEYS.attempts,history);
    if(rememberAccount)local.set(KEYS.lastAccount,account.trim());else local.remove(KEYS.lastAccount);
    local.set(KEYS.gate,'1');
    return{ok:true,session:issue({kind:'account',accountId:record.id,displayName:record.displayName,remember})};
   }
   const count=(state?.count||0)+1,locked=count>=MAX_ATTEMPTS;
   history[id]={count:locked?0:count,lockedUntil:locked?now()+LOCK_MS:0};local.set(KEYS.attempts,history);
   return locked?{ok:false,error:'locked',retryAfterSec:secondsLeft(now()+LOCK_MS,now())}:{ok:false,error:'invalid'};
  });
 }
 function startDemo():AuthResult{
  try{return{ok:true,session:issue({kind:'demo',accountId:'',displayName:'',remember:false})}}catch{return{ok:false,error:'storage'}}
 }
 function requestCode({account,purpose}:{account:string;purpose:CodePurpose}):CodeResult{
  try{
   const key=codeKey(purpose,normalize(account)),all=codes(),current=all[key];
   // 冷却期内重复请求返回同一个码，界面上可以直接显示。
   if(current&&current.nextAt>now())return{ok:true,code:current.code,expiresInSec:secondsLeft(current.expiresAt,now()),cooldownSec:secondsLeft(current.nextAt,now())};
   const code=String(crypto.getRandomValues(new Uint32Array(1))[0]%1_000_000).padStart(6,'0');
   all[key]={code,expiresAt:now()+CODE_TTL_MS,nextAt:now()+CODE_RESEND_MS};local.set(KEYS.codes,all);
   return{ok:true,code,expiresInSec:CODE_TTL_MS/1000,cooldownSec:CODE_RESEND_MS/1000};
  }catch{return{ok:false,error:'storage'}}
 }
 function consumeCode(purpose:CodePurpose,account:string,code:string):boolean{
  const key=codeKey(purpose,account),all=codes(),record=all[key];
  if(!record||record.expiresAt<=now()||record.code!==code.trim())return false;
  delete all[key];local.set(KEYS.codes,all);return true;
 }
 async function resetPassword({account,code,password}:{account:string;code:string;password:string}):Promise<AuthResult>{
  return guard(async()=>{
   if(!persistent)return{ok:false,error:'storage'};
   const list=accounts(),index=list.findIndex(item=>item.account===normalize(account));
   if(index<0)return{ok:false,error:'unknown'};
   if(!consumeCode('reset',list[index].account,code))return{ok:false,error:'code'};
   const salt=random(16);list[index]={...list[index],salt,verifier:await verifier(password,salt)};
   local.set(KEYS.accounts,list);
   const history=attempts();delete history[list[index].account];local.set(KEYS.attempts,history);
   return{ok:true};
  });
 }
 function readSession():AuthSession|null{
  // 标签页会话优先于“保持登录”的长期会话；遇到过期记录时记下原因，供入口页说明。
  for(const [store,slot] of [[tab,'tab'],[local,'local']] as const){
   const record=store.get<AuthSession|null>(KEYS.session,null);
   if(!record||typeof record!=='object')continue;
   if(!(record.expiresAt>now())){store.remove(KEYS.session);if(persistent)local.set(KEYS.lastEnd,'expired');return null}
   if(slot==='local'&&!record.remember)continue;
   return record;
  }
  return null;
 }
 /** 控制台入口的门禁：从未登录过的浏览器按演示访客放行，之后必须有有效会话。 */
 function gate():{allowed:true}|{allowed:false;reason:GateReason}{
  if(readSession())return{allowed:true};
  if(!local.get<string>(KEYS.gate,''))return{allowed:true};
  const end=local.get<string>(KEYS.lastEnd,'');
  return{allowed:false,reason:end==='signout'?'signout':end==='expired'?'expired':'required'};
 }
 function signOut():void{
  tab.remove(KEYS.session);local.remove(KEYS.session);local.set(KEYS.gate,'1');local.set(KEYS.lastEnd,'signout');
 }
 return{persistent,register,authenticate,startDemo,requestCode,resetPassword,readSession,gate,signOut,
  rememberedAccount:()=>local.get<string>(KEYS.lastAccount,''),
  setRememberedAccount(account:string|null){if(account)local.set(KEYS.lastAccount,account);else local.remove(KEYS.lastAccount)}};
}
export type Auth=ReturnType<typeof createAuth>;
let shared:Auth|undefined;
export function getAuth(){return shared??=createAuth()}
export const consoleSessionActive=()=>getAuth().gate().allowed;

export function validateAccount(value:string):AccountProblem|null{
 const account=value.trim();
 if(!account)return 'required';if(account.length<3||account.length>64)return 'length';if(/\s/.test(account))return 'whitespace';
 return null;
}
export function validatePassword(value:string):PasswordProblem|null{
 if(!value)return 'required';if(value.length<8)return 'length';if(/^\s|\s$/.test(value))return 'edge-space';
 return null;
}
export function passwordStrength(value:string):{score:number;level:'weak'|'medium'|'strong'}{
 let score=0;
 if(value.length>=8)score++;if(value.length>=12)score++;if(/[a-z]/.test(value)&&/[A-Z]/.test(value))score++;if(/\d/.test(value))score++;if(/[^A-Za-z0-9]/.test(value))score++;
 return{score,level:score<=2?'weak':score<=4?'medium':'strong'};
}

/** 把当前地址压成“入口文件 + 查询参数 + 路由”形式，登录成功后原样返回。 */
export function currentReturnLocation(pathname:string,search:string,hash:string){
 const entry=ENTRIES.find(name=>name.includes('/')&&(pathname===name||pathname.endsWith('/'+name)))||'index.html';
 return entry+search+hash;
}
/**
 * 只接受本应用内的入口与路由：入口限定五个控制台页面，查询参数只保留视口、宿主与主题，路由必须以 #/w/ 开头。
 * 其余一律回退，避免把外部地址或脚本带进跳转。
 */
export function safeReturnTarget(value:string|null|undefined,fallback=DEFAULT_TARGET):string{
 if(!value)return fallback;
 const match=/^((?:[a-z]+\/)?index\.html)(?:\?([^#]*))?(#.*)?$/.exec(value);
 if(!match||!ENTRIES.includes(match[1]))return fallback;
 const params=[...new URLSearchParams(match[2]||'')].filter(([key,data])=>ENTRY_PARAMS.includes(key)&&/^[a-z0-9_-]{0,32}$/.test(data)).map(([key,data])=>`${key}=${data}`).join('&');
 const route=match[3]||'';
 if(route&&(!route.startsWith('#/w/')||/[\s:\\]|javascript:/i.test(route)||route.length>512))return fallback;
 return `${match[1]}${params?`?${params}`:''}${route}`;
}
