import test from 'node:test';
import assert from 'node:assert/strict';
import {consoleSessionActive,createAuth,currentReturnLocation,passwordStrength,safeReturnTarget,validateAccount,validatePassword} from '../src/auth.ts';

const PASSWORD='Correct-Horse9',ACCOUNTS='agent-admin.auth.v1.accounts',SESSION='agent-admin.auth.v1.session';
function storage(){const map=new Map<string,string>();return{getItem:(key:string)=>map.get(key)??null,setItem:(key:string,value:string)=>{map.set(key,value)},removeItem:(key:string)=>{map.delete(key)}}}
function setup(){let time=1_700_000_000_000;const local=storage(),tab=storage();return{local,tab,options:{local,session:tab,iterations:1_000,now:()=>time},tick:(ms:number)=>{time+=ms}}}
async function registered(s:ReturnType<typeof setup>){const auth=createAuth(s.options),sent=auth.requestCode({account:'ming',purpose:'register'});assert.ok(sent.ok);const result=await auth.register({account:'Ming ',displayName:' 明 ',password:PASSWORD,code:sent.code});assert.ok(result.ok);return auth}
const other=(code:string)=>code==='000000'?'000001':'000000';

test('注册后能用原密码登录，存储里只保存密码的派生值而不保存明文',async()=>{
 const s=setup(),auth=await registered(s),raw=s.local.getItem(ACCOUNTS)||'';
 assert.ok(raw.length>0&&!raw.includes(PASSWORD),'账号记录不能包含明文密码');
 assert.ok(JSON.parse(raw)[0].verifier&&JSON.parse(raw)[0].salt,'账号记录应保存盐与派生值');
 assert.equal(auth.rememberedAccount(),'Ming','注册后记住去掉首尾空格的账号');
 const ok=await auth.authenticate({account:'ming',password:PASSWORD});assert.ok(ok.ok);assert.equal(ok.session.kind,'account');assert.equal(ok.session.displayName,'明');
 assert.deepEqual(createAuth(s.options).readSession()?.displayName,'明');
});

test('密码错误五次后锁定并给出等待秒数；锁定期内正确密码也被拒绝，到期后恢复',async()=>{
 const s=setup(),auth=await registered(s);
 for(let i=0;i<4;i++)assert.deepEqual(await auth.authenticate({account:'ming',password:'wrong-pass-1'}),{ok:false,error:'invalid'});
 const locked=await auth.authenticate({account:'ming',password:'wrong-pass-1'});assert.deepEqual(locked,{ok:false,error:'locked',retryAfterSec:60});
 assert.equal((await auth.authenticate({account:'ming',password:PASSWORD})).ok,false);
 s.tick(61_000);
 const ok=await auth.authenticate({account:'ming',password:PASSWORD});assert.ok(ok.ok);
 // 登录成功会清空失败计数：再错一次只是普通失败。
 assert.deepEqual(await auth.authenticate({account:'ming',password:'wrong-pass-1'}),{ok:false,error:'invalid'});
});

test('不同账号的失败次数互不影响：其他账号被锁定不妨碍本账号登录',async()=>{
 const s=setup(),auth=await registered(s);
 for(let i=0;i<5;i++)assert.equal((await auth.authenticate({account:'someone-else',password:'wrong-pass-1'})).ok,false);
 const ok=await auth.authenticate({account:'ming',password:PASSWORD});assert.ok(ok.ok&&ok.session);
});

test('默认会话只存在标签页存储；保持登录的会话写入本地存储，过期后门禁报告登录已过期',async()=>{
 const s=setup(),auth=await registered(s);
 assert.equal(s.tab.getItem(SESSION)!==null,true);assert.equal(s.local.getItem(SESSION),null);
 auth.signOut();
 const kept=await auth.authenticate({account:'ming',password:PASSWORD,remember:true});assert.ok(kept.ok);
 assert.equal(s.local.getItem(SESSION)!==null,true);
 assert.equal(s.tab.getItem(SESSION),null,'改用保持登录后，旧的标签页会话必须清掉');
 assert.equal(createAuth(s.options).readSession()?.kind,'account');
 s.tick(8*24*60*60*1000);
 assert.equal(auth.readSession(),null);assert.deepEqual(auth.gate(),{allowed:false,reason:'expired'});
});

test('从未登录过的浏览器直接放行；退出后门禁关闭，登录或演示入口重新放行',async()=>{
 const s=setup();assert.deepEqual(createAuth(s.options).gate(),{allowed:true});assert.equal(consoleSessionActive(),true);
 const auth=await registered(s);auth.signOut();assert.deepEqual(auth.gate(),{allowed:false,reason:'signout'});
 assert.equal(auth.readSession(),null,'退出后不再保留会话');
 assert.equal(auth.startDemo().ok,true);assert.deepEqual(auth.gate(),{allowed:true});
});

test('用账号登录过之后，关闭标签页再打开需要重新登录，且账号仍被记住',async()=>{
 const s=setup();await registered(s);
 const reopened=createAuth({...s.options,session:storage()});
 assert.deepEqual(reopened.gate(),{allowed:false,reason:'required'});assert.equal(reopened.rememberedAccount(),'Ming');
});

test('演示验证码：冷却期内重复获取返回同一个码；错误或过期的码不能完成注册',async()=>{
 const s=setup(),auth=createAuth(s.options);
 const first=auth.requestCode({account:'new',purpose:'register'});assert.ok(first.ok);
 const again=auth.requestCode({account:'new',purpose:'register'});assert.ok(again.ok);assert.equal(again.code,first.code);assert.equal(again.cooldownSec,30);
 assert.deepEqual(await auth.register({account:'new',password:PASSWORD,code:other(first.code)}),{ok:false,error:'code'});
 const ok=await auth.register({account:'new',password:PASSWORD,code:first.code});assert.ok(ok.ok);
 s.tick(31_000);const next=auth.requestCode({account:'new',purpose:'register'});assert.ok(next.ok);
 assert.deepEqual(await auth.register({account:'new',password:PASSWORD,code:next.code}),{ok:false,error:'exists'});
 s.tick(11*60_000);
 const expired=auth.requestCode({account:'late',purpose:'register'});assert.ok(expired.ok);s.tick(11*60_000);
 assert.deepEqual(await auth.register({account:'late',password:PASSWORD,code:expired.code}),{ok:false,error:'code'});
});

test('找回密码：不存在的账号与错误的码分别报错；重置后旧密码失效，新密码可用',async()=>{
 const s=setup(),auth=await registered(s);
 assert.deepEqual(await auth.resetPassword({account:'nobody',code:'123456',password:PASSWORD}),{ok:false,error:'unknown'});
 const sent=auth.requestCode({account:'ming',purpose:'reset'});assert.ok(sent.ok);
 assert.deepEqual(await auth.resetPassword({account:'ming',code:other(sent.code),password:'Another-Pass-7'}),{ok:false,error:'code'});
 const ok=await auth.resetPassword({account:'ming',code:sent.code,password:'Another-Pass-7'});assert.ok(ok.ok);
 assert.deepEqual(await auth.authenticate({account:'ming',password:PASSWORD}),{ok:false,error:'invalid'});
 const fresh=await auth.authenticate({account:'ming',password:'Another-Pass-7'});assert.ok(fresh.ok);
});

test('浏览器持久存储不可用时，登录与注册报存储错误，演示入口仍可使用',async()=>{
 const denied={getItem:()=>null,setItem:()=>{throw new Error('denied')},removeItem:()=>{}};
 const auth=createAuth({local:denied,session:storage(),iterations:1_000});
 assert.deepEqual(await auth.authenticate({account:'ming',password:PASSWORD}),{ok:false,error:'storage'});
 // 注册先校验验证码，取码时就要写入存储，所以存储错误在取码这一步暴露。
 assert.deepEqual(auth.requestCode({account:'ming',purpose:'register'}),{ok:false,error:'storage'});
 assert.equal(auth.startDemo().ok,true);
 const missing=createAuth({local:null,session:storage(),iterations:1_000});assert.equal(missing.persistent,false);
 assert.deepEqual(await missing.authenticate({account:'ming',password:PASSWORD}),{ok:false,error:'storage'});
});

test('账号、密码规则与密码强度',()=>{
 assert.deepEqual(['','ab','a b','  user_01  '].map(validateAccount),['required','length','whitespace',null]);
 assert.deepEqual(['','Ab1',' Abcd123!','Abcd1234!'].map(validatePassword),['required','length','edge-space',null]);
 assert.equal(passwordStrength('').score,0);
 assert.equal(passwordStrength('abcd1234').level,'weak');assert.equal(passwordStrength('Abcd1234').level,'medium');assert.equal(passwordStrength('Abcd1234!Extra-Long').level,'strong');
});

test('返回地址只接受本应用内的入口、显示参数与 #/w/ 路由，其余一律回退',()=>{
 const own=currentReturnLocation('/a/b/desktop/index.html','?device=desktop&host=desktop','#/w/demo/agents');
 assert.equal(own,'desktop/index.html?device=desktop&host=desktop#/w/demo/agents');assert.equal(safeReturnTarget(own),own);
 assert.equal(safeReturnTarget('web/index.html#/w/demo/home?item=a1'),'web/index.html#/w/demo/home?item=a1');
 for(const bad of ['https://evil.example/#/w/demo/home','javascript:alert(1)','../secret.html#/w/demo/home','web/index.html#javascript:alert(1)','evil.html#/w/demo/home','web/index.html#/etc/passwd'])assert.equal(safeReturnTarget(bad),'web/index.html#/w/demo/home',bad);
 assert.equal(safeReturnTarget('web/index.html?device=desktop&redirect=https://evil.example&_n=3#/w/demo/home'),'web/index.html?device=desktop#/w/demo/home');
 assert.equal(safeReturnTarget(null,'index.html#/w/demo/home'),'index.html#/w/demo/home');
});

test('四个独立入口返回原来的页面和子选项，拒绝未知目录和跳出应用的地址',()=>{
 for(const host of ['desktop','web','tablet','mobile']){
  const page=host+'/index.html#/w/demo/system/settings?item=general';
  assert.equal(safeReturnTarget(currentReturnLocation('/preview/'+host+'/index.html','','#/w/demo/system/settings?item=general')),page);
 }
 for(const path of ['//evil/web/index.html','web/../index.html','mobile.html','web/other.html','bot/index.html','sign-in.html']){
  assert.equal(safeReturnTarget(path),'web/index.html#/w/demo/home');
 }
});
