import test from 'node:test';
import assert from 'node:assert/strict';
import {shellGroups,shellTarget,shellEntries,shellSelection,shellRootIcons,shellSubmenuIcons} from '../src/shell_layout.ts';
import {initialStation,toolAdapters,toolCategories,validateTool,validateSandbox,validateStorage,createArtifact} from '../src/station.ts';
test('通用管理菜单移除设备与本地安装，模型默认和工具归属明确',()=>{
 assert.deepEqual(shellGroups[0].items.map(x=>x.label),['工作台','模型','知识库','智能体','资源','系统']);
 for(const key of ['models/gateway/defaults','agents/sandbox','resources/storage'])assert.ok(shellTarget(key),key);
 assert.equal(shellTarget('agents/memory'),undefined);assert.equal(shellTarget('system/cli'),undefined);
});
test('一级导航折叠后各项图标仍可区分，通用菜单无硬件入口',()=>{
 const icons=shellGroups[0].items.map(item=>shellRootIcons[item.key]);
 assert.deepEqual(icons,['home','chip-outlined','read','agents','folder','settings']);
 assert.equal(shellRootIcons.devices,undefined);
});
test('工具菜单、适配器和选中状态仅保留四个支持的分类',()=>{
 const categories=[['search','网页搜索'],['fetch','网页抓取'],['documents','文档处理'],['ocr','OCR']];
 const children=shellEntries().filter(entry=>entry.key.startsWith('agents/tools/'));
 assert.deepEqual(children.map(({node})=>[node.item,node.label]),categories);
 assert.deepEqual(toolCategories,categories);
 assert.deepEqual(Object.keys(toolAdapters),categories.map(([id])=>id));
 assert.equal(shellTarget('agents/tools')?.item,'search');
 for(const [id] of categories){
  const key='agents/tools/'+id;
  assert.equal(shellTarget(key)?.page,'65');
  assert.equal(shellSelection('65',id,'agents'),key);
  assert.ok(shellSubmenuIcons[key]);
  assert.ok(toolAdapters[id].length);
 }
});
test('旧工具入口回到网页搜索，不能再保存已下线的配置',()=>{
 for(const id of ['','computer','browser'])assert.equal(shellSelection('65',id,'agents'),'agents/tools/search');
 for(const [category,adapter] of [['computer','Tauri 电脑操控'],['browser','Playwright']]){
  assert.equal(shellTarget('agents/tools/'+category),undefined);
  assert.equal(shellSubmenuIcons['agents/tools/'+category],undefined);
  assert.ok(validateTool({id:'old',name:'旧配置',category,adapter,target:'desktop',endpoint:'',credentialRef:'',modelId:'',languages:[],enabled:true}));
 }
 assert.ok(toolAdapters.search.includes('浏览器搜索'));
 assert.ok(toolAdapters.fetch.includes('Playwright → Markdown'));
});
test('沙箱与存储校验，产物严格保存来源',()=>{
 const s=initialStation();assert.equal(validateSandbox(s.sandboxes[0]),'');
 assert.ok(validateSandbox({...s.sandboxes[0],timeout:0}));assert.ok(validateStorage({...s.storage[0],id:'x',name:''}));
 const a=createArtifact('a1','s1','会话.md','你好');assert.equal(a.agentId,'a1');assert.equal(a.sessionId,'s1');assert.equal(a.content,'你好');assert.throws(()=>createArtifact('a1','','a.md',''));
});
test('沙箱或工具配置改变后旧调试资格失效；停用阻止调试',async()=>{
 const {initialStore}=await import('../src/state.ts');const {initialProduct}=await import('../src/product_state.ts');const {linkageIssues,resourceFingerprint,simulateAgentTurn}=await import('../src/agent_linkage.ts');
 const store=initialStore(),p=initialProduct(),station=initialStation();station.tools=[{id:'search1',name:'搜索',category:'search',adapter:'Tavily',target:'server',endpoint:'https://example.com',credentialRef:'demo',modelId:'',languages:[],enabled:true}];
 const agent={...store.agents[0],runtime:{...store.voiceDefaults,sandboxId:station.sandboxes[0].id,stationTools:['search1']}};const env={store,skills:p.skills,host:'web' as const,station};
 assert.equal(linkageIssues(agent,env).length,0);const before=resourceFingerprint(agent,env);station.tools[0].endpoint='https://new.example.com';assert.notEqual(resourceFingerprint(agent,env),before);
 const run=simulateAgentTurn(agent,'/builtin search1',env);assert.equal(run.blocked,false);assert.ok(run.events.some(x=>x.kind==='tools'));
 station.tools[0].enabled=false;assert.ok(linkageIssues(agent,env).some(x=>x.kind==='tools'));assert.equal(simulateAgentTurn(agent,'你好',env).blocked,true);
});
test('对话保存触发资格回收时保留当前沙箱依赖，停用后撤销且不自动恢复',async()=>{
 const {initialStore}=await import('../src/state.ts');const {initialProduct}=await import('../src/product_state.ts');const {simulateAgentTurn,settleAgentTurn,retainCurrentAgentChecks}=await import('../src/agent_linkage.ts');
 const store=initialStore(),p=initialProduct(),station=initialStation();store.agents[0]={...store.agents[0],runtime:{...store.voiceDefaults,sandboxId:'server-default'}};const a=store.agents[0],env={store,skills:p.skills,host:'web' as const,station};const run=simulateAgentTurn(a,'你好',env),settled=settleAgentTurn(run,true),checks={[a.id]:settled.check!};
 assert.equal(Object.keys(retainCurrentAgentChecks(env,checks)).length,1);station.sandboxes[0].enabled=false;const removed=retainCurrentAgentChecks(env,checks);assert.equal(Object.keys(removed).length,0);station.sandboxes[0].enabled=true;assert.equal(Object.keys(retainCurrentAgentChecks(env,removed)).length,0);
});

test('常规设置的无参数和旧入口都高亮实际设置项',()=>{
 for(const [page,item] of [['52',''],['52','general'],['30','basic-general']]){
  assert.equal(shellSelection(page,item,'system'),'system/configuration/general');
 }
});
