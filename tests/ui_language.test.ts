import test from 'node:test';
import {readdirSync,readFileSync} from 'node:fs';
import ts from 'typescript';
import {englishMessages} from '../src/i18n/en.ts';
import assert from 'node:assert/strict';
import {readLanguagePreference,readUiLanguage,resolveUiLanguage,translateUi,writeUiLanguage,UI_LANGUAGE_KEY} from '../src/ui_language.ts';

test('定制边框按明暗模式显示当前语言的操作提示',()=>{
 for(const label of ['边框','自动','恢复自动边框','选择深色模式边框色','选择浅色模式边框色']){
  assert.equal(translateUi(label,'zh-CN'),label);
  assert.doesNotMatch(translateUi(label,'en'),/[\u4e00-\u9fff]/);
 }
});

test('界面语言沿用用户选择并可在公开页与控制台之间共享',()=>{
 const data=new Map<string,string>();
 const storage={getItem:(key:string)=>data.get(key)||null,setItem:(key:string,value:string)=>{data.set(key,value);}};
 assert.equal(readUiLanguage(storage,'zh-CN'),'zh-CN');
 assert.equal(writeUiLanguage(storage,'en'),true);
 assert.equal(data.get(UI_LANGUAGE_KEY),'en');
 assert.equal(readUiLanguage(storage,'zh-CN'),'en');
 assert.equal(resolveUiLanguage('English','zh-CN'),'en');
 assert.equal(resolveUiLanguage('系统默认','en-US'),'en');
});

test('控制台主导航翻译为英文，未知业务文案保留原文',()=>{
 assert.equal(translateUi('知识库管理','en'),'Knowledge bases');
 assert.equal(translateUi('模型服务','en'),'Model services');
 assert.equal(translateUi('未收录的业务状态','en'),'未收录的业务状态');
 assert.equal(translateUi('知识库管理','zh-CN'),'知识库管理');
});

test('系统默认只保存偏好，重读时使用当前浏览器语言，兼容旧值及禁用存储',()=>{
 let stored:string|null='en';
 const storage={getItem:()=>stored,setItem:(_:string,v:string)=>{stored=v;}};
 assert.equal(readLanguagePreference(storage),'English');
 assert.equal(writeUiLanguage(storage,'系统默认'),true);
 assert.equal(stored,'system');
 assert.equal(readLanguagePreference(storage),'系统默认');
 assert.equal(readUiLanguage(storage,'en-GB'),'en');
 assert.equal(readUiLanguage(storage,'zh-CN'),'zh-CN');
 writeUiLanguage(storage,'简体中文');
 assert.equal(stored,'zh-CN');
 assert.equal(readUiLanguage(storage,'en-US'),'zh-CN');
 stored='bad';
 assert.equal(readLanguagePreference(storage),'系统默认');
 assert.equal(readLanguagePreference({getItem(){throw Error();}}),'系统默认');
 assert.equal(writeUiLanguage({setItem(){throw Error();}},'English'),false);
});

test('界面操作和设置使用英文，插值保留业务数据与特殊字符',()=>{
 assert.equal(translateUi('保存常规设置','en'),'Save general settings');
 assert.equal(translateUi('工作空间与会话','en'),'Workspace and session');
 assert.equal(translateUi('服务离线提醒','en'),'Service offline alerts');
 assert.equal(translateUi('查看 {0}','en','知识 $& {1}'),'View 知识 $& {1}');
 assert.equal(translateUi('查看 {0}','zh-CN','小白'),'查看 小白');
 assert.equal(translateUi('constructor','en'),'constructor');
});

test('英文词条保留各插值槽，避免切换语言后丢失数值和名称',()=>{
 const slots=(text:string)=>text.match(/\{\d+\}/g)?.sort()??[];
 for(const [source,text] of Object.entries(englishMessages)){
  assert.ok(text.trim(),source);
  assert.doesNotMatch(text,/[\u3400-\u9fff]/,source);
  assert.deepEqual(slots(text),slots(source),source);
 }
});

test('页面静态文案均经翻译入口，新增的固定中文词条有英文对应项',()=>{
 const missing=new Set<string>();
 const chinese=/[\u3400-\u9fff]/;
 const files=readdirSync('src',{recursive:true,encoding:'utf8'}).filter(path=>path.endsWith('.tsx'));
 assert.ok(files.length);
 for(const path of files){
  const tree=ts.createSourceFile(path,readFileSync('src/'+path,'utf8'),ts.ScriptTarget.Latest,true);
  function visit(node:ts.Node){
   if(ts.isCallExpression(node)&&['ui','t','tr','p.t'].includes(node.expression.getText(tree))){
    const first=node.arguments[0];
    if(first&&ts.isStringLiteralLike(first)&&chinese.test(first.text)&&translateUi(first.text,'en')===first.text){
     missing.add(path+' '+first.text);
    }
   }
   if(ts.isJsxText(node)&&chinese.test(node.text))missing.add(path+' '+node.text.trim());
   ts.forEachChild(node,visit);
  }
  visit(tree);
 }
 assert.deepEqual([...missing],[]);
});

test('英文动态选项包括五种模型说明、能力卡片、市场分类和内置界面配色',async()=>{
 const {modelServices,providerServiceDescription}=await import('../src/model_services.ts');
 const {roleAbilitySlots}=await import('../src/role_profile.ts');
 const {roleMarketTemplates}=await import('../src/role_market.ts');
 const {interfaceSystemThemes}=await import('../src/system_theme.ts');
 const en=(text:string)=>translateUi(text,'en');
 const labels=[
  ...modelServices.flatMap(m=>[en(m.title),en(m.description),providerServiceDescription('Example',m.key,en)]),
  ...roleAbilitySlots.flatMap(s=>[en(s.name),en(s.desc)]),
  ...roleMarketTemplates.map(r=>en(r.category)),
  ...interfaceSystemThemes.flatMap(t=>[en(t.name),en(t.description)])
 ];
 assert.deepEqual([...new Set(labels.filter(label=>/[一-龥]/u.test(label)))],[]);
});

test('能力卡片只翻译界面状态，同名的模型 ID 与连接名称保留原文',async()=>{
 const {roleAbilitySummary}=await import('../src/role_loadout.ts');
 const {initialStore}=await import('../src/state.ts');
 const {agents,voiceAssets}=initialStore();
 const agent=agents[0],en=(text:string)=>translateUi(text,'en');
 const configured=roleAbilitySummary(agent,'LLM',[{id:agent.model,name:'待配置',model:'模型服务'}],voiceAssets,en);
 assert.deepEqual(configured,{value:'模型服务',state:'待配置'});
 const empty=roleAbilitySummary(agent,'LLM',[],voiceAssets,en);
 assert.doesNotMatch(empty.value+empty.state,/[一-龥]/u);
});
