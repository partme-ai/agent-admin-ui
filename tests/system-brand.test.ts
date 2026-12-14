import test from 'node:test';
import assert from 'node:assert/strict';
import {browserIcon,defaultSystemBrand,parseSystemBrand,readSystemBrand,writeSystemBrand,systemBrandKey,validateBrandLogo} from '../src/system_brand.ts';
const png='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg==';
test('默认标识保持现状，空配置不写入存储',()=>{
 assert.deepEqual(defaultSystemBrand(),{schema_version:1,name:'Agent Admin UI',slogan:'智能体管理控制台',logo:''});
 assert.deepEqual(readSystemBrand({getItem:()=>null}).settings,defaultSystemBrand());
 const a=defaultSystemBrand();a.name='另一个名字';assert.equal(defaultSystemBrand().name,'Agent Admin UI');
});
test('名称口号规范化、合法Logo保留；空白、超长、未知版本拒绝',()=>{
 const settings={...defaultSystemBrand(),name:' 星河 ',slogan:' 一起探索 ',logo:png};
 assert.deepEqual(parseSystemBrand(JSON.stringify(settings)),{...settings,name:'星河',slogan:'一起探索'});
 for(const patch of [{name:' '},{slogan:''},{name:'字'.repeat(25)},{slogan:'字'.repeat(49)},{schema_version:2}])assert.throws(()=>parseSystemBrand(JSON.stringify({...settings,...patch})));
 for(const raw of ['null','[]','{}','broken'])assert.throws(()=>parseSystemBrand(raw));
});
test('只接收受限本地图片，拒绝远程、SVG、伪造格式及超限内容',()=>{
 assert.doesNotThrow(()=>validateBrandLogo(png));assert.doesNotThrow(()=>validateBrandLogo(''));
 for(const logo of ['https://example.com/logo.png','javascript:alert(1)','data:image/svg+xml;base64,PHN2Zy8+','data:image/jpeg;base64,iVBORw0KGgo=','data:image/png;base64,!!!!','data:image/png;base64,'+Buffer.alloc(256*1024+1).toString('base64')])assert.throws(()=>validateBrandLogo(logo));
});
test('保存、恢复仅操作标识键，损坏值和其他配置不被覆盖',()=>{
 const map=new Map([['tinybot.system-theme.v1','theme'],['tinybot.character-presets.v1','robot']]);const accesses:string[]=[];
 const storage={getItem:(key:string)=>{accesses.push(key);return map.get(key)||null;},setItem:(key:string,value:string)=>{accesses.push(key);map.set(key,value);}};
 const settings={...defaultSystemBrand(),name:'星河',logo:png};writeSystemBrand(storage,settings);assert.deepEqual(readSystemBrand(storage).settings,settings);
 writeSystemBrand(storage,defaultSystemBrand());assert.equal(map.get('tinybot.system-theme.v1'),'theme');assert.equal(map.get('tinybot.character-presets.v1'),'robot');assert.ok(accesses.every(key=>key===systemBrandKey));
 map.set(systemBrandKey,'corrupt');const result=readSystemBrand(storage);assert.ok(result.error);assert.equal(result.settings.name,'Agent Admin UI');assert.equal(map.get(systemBrandKey),'corrupt');
});
test('存储拒绝和不合法配置不会报告保存成功',()=>{
 const storage={setItem:()=>{throw Error('quota');}};assert.throws(()=>writeSystemBrand(storage,defaultSystemBrand()),/quota/);
 let writes=0;assert.throws(()=>writeSystemBrand({setItem:()=>{writes++;}},{...defaultSystemBrand(),name:''}));assert.equal(writes,0);
 assert.ok(readSystemBrand({getItem:()=>{throw Error('denied');}}).error);
});

test('旧标识兼容，浏览器图标优先自定义，其次系统 Logo，最后使用内置图标',()=>{
 const old={...defaultSystemBrand(),logo:png};
 const favicon='data:image/x-icon;base64,'+Buffer.from([0,0,1,0,1,0,16,16,0,0,1,0,32,0,8,0,0,0,22,0,0,0,137,80,78,71,13,10,26,10]).toString('base64');
 assert.deepEqual(parseSystemBrand(JSON.stringify(old)),old);
 assert.equal(browserIcon(defaultSystemBrand()),'./images/agent-admin-icon.svg');
 assert.equal(browserIcon(old),png);
 let raw='';
 writeSystemBrand({setItem:(key,value)=>{assert.equal(key,systemBrandKey);raw=value;}},{...old, favicon});
 const saved=readSystemBrand({getItem:()=>raw}).settings;
 assert.deepEqual(saved,{...old,favicon});
 assert.equal(browserIcon(saved),favicon);
 assert.equal(browserIcon({...saved,logo:''}),favicon);
 assert.deepEqual(parseSystemBrand(JSON.stringify({...saved,favicon:''})),old);
 assert.throws(()=>validateBrandLogo(favicon));
});

test('两份图片分别执行格式、签名和容量检查，旧版记录大小上限不截断合法组合',()=>{
 const data=Buffer.alloc(256*1024);
 Buffer.from('89504e470d0a1a0a','hex').copy(data);
 const large='data:image/png;base64,'+data.toString('base64');
 const brand={...defaultSystemBrand(),logo:large,favicon:large};
 const parsed=parseSystemBrand(JSON.stringify(brand));
 assert.ok(parsed.logo===large&&parsed.favicon===large);
 for(const favicon of [null,12,'https://example.com/favicon.ico','data:image/svg+xml;base64,PHN2Zy8+','data:image/x-icon;base64,AAAA','data:image/jpeg;base64,iVBORw0KGgo=','data:image/png;base64,'+Buffer.concat([data,Buffer.alloc(1)]).toString('base64')]){
  assert.throws(()=>parseSystemBrand(JSON.stringify({...defaultSystemBrand(),favicon})));
 }
});
