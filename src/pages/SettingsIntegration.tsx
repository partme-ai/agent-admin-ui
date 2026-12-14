import {RoleMemory} from './RoleMemory';
import {cloneAgentRuntime} from '../feature_state';
import {patchAgentDraft} from '../product_state';
import {useState} from 'react';
import {Alert,Avatar,Button,Collapse,Form,Input,InputNumber,Modal,Select,Space,Switch,Table,Tag,Upload} from 'antd';
import {useConsole} from '../context';
import {PageHeader,Section,KeyValue} from '../components';
import {defaultSlots,resolveDefaultModel,validateEndpoint,createProbe,prepareModelForSimulation,type ModelDefaults,type IntegrationEndpoint} from '../settings_integration';
import {connectionMatchesCategory} from '../model_categories';
import {downloadJson} from '../feature_state';
import type {Connection} from '../state';
import './settings_integration.css';
import './model_defaults.css';
import {useUiLanguage} from '../UiLanguageProvider';

/** 只选择中央模型连接；缺失的历史引用保留且明确标记。 */
export function ConfiguredModelChoice({category,value,onChange,label}:{category:string;value?:string;onChange:(id:string)=>void;label:string}){
 const {t:ui}=useUiLanguage();
 const c=useConsole(),rows=c.store.connections.filter(m=>m.enabled!==false&&connectionMatchesCategory(m,category));
 return <Select className="full-width" aria-label={ui(label)} allowClear showSearch optionFilterProp="label" placeholder={ui("选择已配置的 {0} 模型",ui(category))} value={value||undefined} onChange={id=>onChange(id||'')} options={[...(value&&!rows.some(m=>m.id===value)?[{value,label:ui('原引用不可用 · 请重新选择'),disabled:true}]:[]),...rows.map(m=>({value:m.id,label:`${m.name} · ${m.model}`}))]} notFoundContent={<span>{ui('暂无已配连接')} <Button type="link" size="small" onClick={()=>c.go('06')}>{ui('前往模型服务')}</Button></span>}/>;
}
export function PersonalProfile(){
 const {t:ui}=useUiLanguage();
 const c=useConsole(),self=c.store.members.find(m=>m.id==='u1')||c.store.members[0],[form]=Form.useForm(),[avatar,setAvatar]=useState(self?.avatar||'');
 return <><PageHeader title="个人主页" desc="管理你的头像、昵称和联系方式。"/><div className="integration-columns"><Section title="个人资料"><Form form={form} layout="vertical" initialValues={self} onFinish={v=>{c.setStore(s=>({...s,members:s.members.map(m=>m.id===self?.id?{...m,...v,name:v.name.trim(),avatar}:m)}));c.notify(ui('个人资料已保存'));}}><Form.Item label={ui("头像")}><Space><Avatar src={avatar||undefined} size={48}>{self?.name.slice(0,1)}</Avatar><Upload accept="image/png,image/jpeg,image/webp" showUploadList={false} beforeUpload={file=>{if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>2*1024*1024){c.notify(ui('请选择不超过 2 MB 的 PNG、JPG 或 WebP 图片'));return false;}const reader=new FileReader();reader.onload=()=>setAvatar(String(reader.result));reader.readAsDataURL(file);return false;}}><Button>{ui("更换头像")}</Button></Upload><Button disabled={!avatar} onClick={()=>setAvatar('')}>{ui("移除")}</Button></Space></Form.Item><Form.Item name="name" label={ui("昵称")} rules={[{required:true,whitespace:true,message:ui('请填写昵称')}]}><Input aria-label={ui("个人昵称")} maxLength={32}/></Form.Item><Form.Item name="email" label={ui("邮箱")} rules={[{type:'email',message:ui('请输入有效邮箱')}]}><Input aria-label={ui("个人邮箱")}/></Form.Item><Form.Item name="bio" label={ui("个人简介")}><Input.TextArea aria-label={ui("个人简介")} maxLength={200} showCount rows={3}/></Form.Item><Button type="primary" htmlType="submit">{ui("保存资料")}</Button></Form></Section><Section title="账户信息"><KeyValue items={[["用户 ID",self?.id||'—'],["系统角色",self?.role?ui(self.role):'—'],["状态",self?.enabled===false?ui('已停用'):ui('启用')],["工作空间",c.store.preferences.name]]}/><p className="muted">{ui("资料与系统用户共用一份记录。密码和登录安全将在认证服务接入后提供。")}</p></Section></div></>;
}
export function ModelDefaults(){
 const {t:ui}=useUiLanguage();
 const c=useConsole(),[draft,setDraft]=useState<ModelDefaults>({...c.product.integration.defaults}),[error,setError]=useState('');
 function save(){for(const slot of defaultSlots)if(draft[slot.key]&&!resolveDefaultModel(c.store.connections,draft,slot.key)){setError(`${slot.label}引用已停用、分类不匹配或被删除`);return;}c.setProduct(p=>({...p,integration:{...p.integration,defaults:{...draft}}}));setError('');c.notify(ui('默认配置已保存，供新建对象使用'));}
 return <div className="model-defaults-page">
   <PageHeader title="默认模型" desc={ui('为新建智能体和知识库选择各项能力使用的模型。')}
     actions={<Button onClick={()=>c.go('06')}>{ui('模型服务')}</Button>}/>
   <Section title={ui('模型默认值')}>
     <p className="defaults-hint">{ui('未指定时，沿用已有的兼容连接。')}</p>
     <Form layout="vertical">
       <div className="defaults-grid">{defaultSlots.map(slot => {
         const label = ui(slot.label);
         return <Form.Item key={slot.key} label={label}>
           <ConfiguredModelChoice label={label} category={slot.category} value={draft[slot.key]}
             onChange={id => setDraft(previous => ({...previous,[slot.key]:id}))}/>
         </Form.Item>;
       })}</div>
       {error && <Alert type="error" title={error}/>}
       <div className="defaults-actions">
         <Button type="primary" onClick={save}>{ui('保存默认配置')}</Button>
         <Button onClick={()=>{setDraft({...c.product.integration.defaults});setError('');}}>{ui('撤销修改')}</Button>
       </div>
     </Form>
   </Section>
   <Section title={ui('使用范围')} className="defaults-scope">
     <KeyValue translateValues items={[
       ['新智能体','默认对话模型，可在人物面板按能力调整'],
       ['新知识库','摘要、嵌入、图像与音频处理模型'],
       ['长期记忆','提取任务与语义召回的候选默认值'],
       ['已有配置','保留已指定的模型连接']
     ]}/>
   </Section>
 </div>;
}
export function ModelProbe({connectionId}:{connectionId:string}){
 const {t:ui}=useUiLanguage();
 const c=useConsole(),m=c.store.connections.find(m=>m.id===connectionId),[input,setInput]=useState('你好，请简短介绍你自己。'),[result,setResult]=useState<ReturnType<typeof createProbe>|null>(null),[error,setError]=useState('');
 return <Section title="模型测试">{m?<><KeyValue items={[["连接",m.name],["模型",m.model],["分类",m.role||'LLM']]}/><Form layout="vertical"><Form.Item label={['ASR','VAD'].includes(m.role||'')?ui('音频输入说明'):ui('测试输入')}><Input.TextArea aria-label={ui("模型测试输入")} rows={3} value={input} onChange={e=>{setInput(e.target.value);setResult(null);}}/></Form.Item>{['ASR','VAD'].includes(m.role||'')&&<Upload accept="audio/*" showUploadList={false} beforeUpload={file=>{setInput(`${file.name} · ${file.size} bytes · ${file.type}`);return false;}}><Button>{ui("选择音频文件")}</Button></Upload>}<Button type="primary" disabled={m.enabled===false} onClick={()=>{try{setResult(createProbe(m,input));setError('');}catch(e){setError((e as Error).message);}}}>{ui("运行本地模拟测试")}</Button></Form>{error&&<Alert type="error" title={error}/ >}{result&&result.connectionId===m.id&&<div className="margin-top"><Alert type="info" title={ui("本地请求校验完成，未调用真实模型，不代表连接可用")}/><pre className="integration-code">{JSON.stringify(result,null,2)}</pre><Button disabled={m.status==='演示可用'} onClick={()=>{try{const ready=prepareModelForSimulation(m,input);c.setStore(s=>({...s,connections:s.connections.map(x=>x.id===m.id?ready:x)}));c.notify(ui('已允许本地演练，未检测真实服务'));}catch(e){setError((e as Error).message);}}}>{m.status==='演示可用'?ui('已用于本地演练'):ui('用于本地演练')}</Button></div>}</>:<Alert type="info" title={ui("请先在模型服务中保存并选择一个模型连接")}/>}</Section>;
}
/** API 与知识库 MCP 共用访问范围编辑，但分开保存，避免误授模型权限。 */
export function AccessEndpointCenter({kind}:{kind:'api'|'mcp'}){
 const {t:ui}=useUiLanguage();
 const c=useConsole(),state=c.product.integration,[editing,setEditing]=useState<IntegrationEndpoint|null>(null),[error,setError]=useState(''),[view,setView]=useState<IntegrationEndpoint|null>(null);
 const rows=kind==='mcp'?state.mcp:state.api.keys,resources=kind==='mcp'?c.store.knowledge:c.store.connections;
 const update=(next:IntegrationEndpoint[])=>c.setProduct(p=>({...p,integration:{...p.integration,...(kind==='mcp'?{mcp:next}:{api:{...p.integration.api,keys:next}})}}));
 const title=kind==='mcp'?'知识库 MCP 服务':'模型 API';
 function save(){if(!editing)return;const addressError=validateEndpoint(state.api.baseUrl);if(addressError){setError(addressError);return;}if(!editing.name.trim()||!editing.scope.length||!editing.tools.length){setError('请填写名称，并选择资源范围和允许的接口');return;}if(editing.scope.some(id=>!resources.some(r=>r.id===id))){setError('范围中有已移除资源，请重新选择');return;}if(rows.some(r=>r.id!==editing.id&&r.name===editing.name.trim())){setError('名称不能重复');return;}update([...rows.filter(r=>r.id!==editing.id),{...editing,name:editing.name.trim()}]);setEditing(null);}
 function open(row?:IntegrationEndpoint){setError('');setEditing(row?structuredClone(row):{id:crypto.randomUUID(),name:'',enabled:true,token:'demo_'+crypto.randomUUID(),scope:[],tools:kind==='mcp'?['knowledge_search']:['chat.completions']});}
 const tools=kind==='mcp'?['knowledge_search','knowledge_get_document']:['chat.completions','responses','embeddings','audio.speech','audio.transcriptions'];
 const url=kind==='mcp'?`${state.api.baseUrl}/mcp/${view?.id||''}`:`${state.api.baseUrl}/v1`;
 return <><PageHeader title={title} desc={kind==='mcp'?ui('把选定知识库作为只读 MCP 工具提供给客户端。'):ui('配置兼容模型 API 的访问入口与调用范围。')} actions={<Button type="primary" onClick={()=>open()}>{kind==='mcp'?ui('创建 MCP 服务'):ui('创建访问令牌')}</Button>}/>{kind==='api'&&<Section title="网关入口"><Form layout="vertical"><div className="integration-form-grid"><Form.Item label={ui("服务基础地址")}><Input aria-label={ui("模型 API 基础地址")} value={state.api.baseUrl} onChange={e=>c.setProduct(p=>({...p,integration:{...p.integration,api:{...p.integration.api,baseUrl:e.target.value}}}))}/></Form.Item><Form.Item label={ui("兼容协议")}><Select aria-label={ui("模型 API 协议")} value={state.api.protocol} options={['OpenAI','Anthropic'].map(value=>({value,label:value}))} onChange={protocol=>c.setProduct(p=>({...p,integration:{...p.integration,api:{...p.integration.api,protocol}}}))}/></Form.Item></div><Switch aria-label={ui("模型 API 启用方案")} checked={state.api.enabled} onChange={enabled=>{const err=validateEndpoint(state.api.baseUrl);if(err){c.notify(err);return;}c.setProduct(p=>({...p,integration:{...p.integration,api:{...p.integration.api,enabled}}}));}}/> {ui("启用方案")}</Form></Section>}<Section title={kind==='mcp'?ui('服务列表'):ui('访问令牌')} className="margin-top"><Table rowKey="id" size="small" pagination={{pageSize:8,showSizeChanger:false}} scroll={{x:540}} dataSource={rows} columns={[{title:ui('名称'),dataIndex:'name'},{title:ui('范围'),render:(_,r)=>r.scope.map(id=>resources.find(x=>x.id===id)?.name||'已移除资源').join('、')},{title:ui('状态'),render:(_,r)=><Tag>{r.enabled?ui('方案启用'):ui('已停用')}</Tag>},{title:ui('操作'),render:(_,r)=><Space><Button onClick={()=>open(r)}>{ui("编辑")}</Button><Button onClick={()=>setView(r)}>{ui("客户端配置")}</Button><Button danger onClick={()=>c.confirm('删除'+title,ui("仅删除当前本地方案「{0}」。",r.name),()=>update(rows.filter(x=>x.id!==r.id)))}>{ui("删除")}</Button></Space>}]}/></Section><p className="muted small-text">{ui("当前仅保存前端方案，令牌以 demo_ 开头，不是有效服务凭据；未启动监听，不向外暴露资源。")}</p><Modal title={title+' · 配置'} open={!!editing} onCancel={()=>setEditing(null)} onOk={save} okText={ui("保存方案")} cancelText={ui("取消")}>{editing&&<Form layout="vertical"><Form.Item label={ui("名称")} required><Input aria-label={ui("访问方案名称")} maxLength={40} value={editing.name} onChange={e=>setEditing({...editing,name:e.target.value})}/></Form.Item><Form.Item label={kind==='mcp'?ui('允许访问的知识库'):ui('允许访问的模型连接')} required><Select mode="multiple" aria-label={ui("访问资源范围")} value={editing.scope} options={resources.map(r=>({value:r.id,label:r.name}))} onChange={scope=>setEditing({...editing,scope})}/></Form.Item><Form.Item label={ui("允许的接口")} required><Select mode="multiple" aria-label={ui("允许的接口")} value={editing.tools} options={tools.map(value=>({value,label:value}))} onChange={tools=>setEditing({...editing,tools})}/></Form.Item><Form.Item label={ui("演示令牌")}><Input.Password readOnly value={editing.token}/><Button size="small" onClick={()=>setEditing({...editing,token:'demo_'+crypto.randomUUID()})}>{ui("重新生成")}</Button></Form.Item><Switch aria-label={ui("启用访问方案")} checked={editing.enabled} onChange={enabled=>setEditing({...editing,enabled})}/> {ui("启用")}{error&&<Alert className="margin-top" type="error" title={error}/>}</Form>}</Modal><Modal title={ui("客户端配置预览")} open={!!view} footer={<Button onClick={()=>setView(null)}>{ui("关闭")}</Button>} onCancel={()=>setView(null)}><Alert type="info" title={ui("配置示例尚不能连接真实服务")}/>{view&&<pre className="integration-code">{JSON.stringify(kind==='mcp'?{mcpServers:{[view.name]:{type:'streamable-http',url,headers:{Authorization:'Bearer '+view.token}}}}:{baseURL:url,protocol:state.api.protocol,apiKey:view.token,models:view.scope},null,2)}</pre>}<Button onClick={()=>view&&downloadJson(kind+'-client.demo.json',kind==='mcp'?{url,token:view.token,scope:view.scope,tools:view.tools}:{baseURL:url,apiKey:view.token,models:view.scope})}>{ui("导出配置示例")}</Button></Modal></>;
}
export function ModelApi(){return <AccessEndpointCenter kind="api"/>;}
export function KnowledgeMcp(){return <AccessEndpointCenter kind="mcp"/>;}
export function SystemCli(){
 const {t:ui}=useUiLanguage();
 const c=useConsole(),[url,setUrl]=useState(c.product.integration.api.baseUrl),[scope,setScope]=useState('models'),[error,setError]=useState('');const command=`curl --fail --header 'Authorization: Bearer <TOKEN>' '${url.replace(/\/$/,'')}/${scope==='models'?'v1/models':'api/knowledge'}'`;return <><PageHeader title="CLI" desc="从终端访问服务，查看配置与命令示例。"/><Section title="连接参数"><Form layout="vertical"><Form.Item label={ui("服务地址")}><Input aria-label={ui("CLI 服务地址")} value={url} onChange={e=>setUrl(e.target.value)}/></Form.Item><Form.Item label={ui("示例场景")}><Select aria-label={ui("CLI 示例场景")} value={scope} onChange={setScope} options={[{value:'models',label:ui('列出模型')},{value:'knowledge',label:ui('列出知识库')}]}/></Form.Item><Button onClick={()=>{setError(validateEndpoint(url));}}>{ui("检查参数")}</Button></Form>{error&&<Alert type="error" title={error}/>}</Section><Section className="margin-top" title="终端命令预览"><pre className="integration-code">{command}</pre><Button onClick={()=>{const err=validateEndpoint(url);if(err){setError(err);return;}downloadJson('tinybot-cli.demo.json',{server:url,tokenEnv:'TINYBOT_API_KEY',scope});}}>{ui("导出连接示例")}</Button><p className="muted small-text">{ui("Agent Admin UI CLI 尚未发布；这里借鉴终端接入流程，仅提供计划中的接口示例，不执行命令。真实地址与接口以服务端接入版本为准。")}</p></Section><Collapse items={[{key:'platform',label:ui('各平台使用方式'),children:<KeyValue items={[["Web",'配置与复制命令；浏览器不执行 shell'],["Desktop",'后续由本机 CLI 连接 Server 或本地服务'],["Android Tablet / iPad",'配置远程服务；不提供通用本机 shell']]}/>} ]}/></>;}

export function AgentMemoryPage(){
 const {t:ui}=useUiLanguage();
 const c=useConsole(),[agentId,setAgentId]=useState(c.store.agents.some(a=>a.id===c.selected)?c.selected:c.store.agents[0]?.id||'');const agent=c.store.agents.find(a=>a.id===agentId);return <><PageHeader title="智能体记忆" desc="每个智能体独立管理长期记忆，只有生效记录进入对话。"/><Select className="full-width margin-bottom" aria-label={ui("选择记忆智能体")} value={agentId||undefined} onChange={setAgentId} options={c.store.agents.map(a=>({value:a.id,label:a.name}))}/>{agent?<RoleMemory key={agent.id} agentId={agent.id} name={agent.name} autoSavePolicy runtime={cloneAgentRuntime(agent.runtime)} onChange={runtime=>{c.setStore(s=>({...s,agents:s.agents.map(a=>a.id===agent.id?patchAgentDraft(a,{runtime}):a)}));}}/>:<Alert type="info" title={ui("请先创建一个智能体")}/>}</>;}
