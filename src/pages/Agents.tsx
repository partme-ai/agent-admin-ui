import {useUiLanguage} from '../UiLanguageProvider';
import {cloneRoleProfile} from '../role_profile';
import {AgentVoiceSettings,AgentModelBindings,AgentContextSources,AgentMemorySettings} from './AgentCapabilities';
import {cloneAgentRuntime,validateAgentRuntime} from '../feature_state';
import {useState,useRef,useEffect} from 'react';
import {Button,Card,Tag,Segmented,Form,Input,Select,Slider,Switch,Tabs,Checkbox,Alert,Space,Modal,Avatar} from 'antd';
import {PlusOutlined,ArrowRightOutlined,CopyOutlined,DeleteOutlined,CheckOutlined} from '@ant-design/icons';
import {useConsole} from '../context';
import {CollectionStats,PageHeader,TileIcon,Toolbar,Nothing,Status,Section} from '../components';
import {templateNames} from '../catalog';
import {canPublish,reviseAgent,type Agent} from '../state';
import {ChatPanel} from './Chat';
import {AgentVersions} from './AgentLibrary';
export {Templates} from './AgentLibrary';
import {canUseConnection} from '../capability';
export function Agents(){
 const {t:ui}=useUiLanguage();
 const c=useConsole();const [q,setQ]=useState(''),[filter,setFilter]=useState('全部');const list=c.store.agents.filter(a=>(a.name+a.desc).includes(q)&&(filter==='全部'||a.published===(filter==='已发布')));return <><PageHeader title="我的智能体" desc="配置人格、能力、声音与记忆，管理调试和发布" actions={<Space><Button onClick={()=>c.go('05')}>{ui("角色市场")}</Button><Button type="primary" icon={<PlusOutlined/>} onClick={()=>c.go('05')}>{ui("创建角色")}</Button></Space>}/><CollectionStats items={[{label:ui('全部角色'),value:c.store.agents.length},{label:ui('已发布'),value:c.store.agents.filter(a=>a.published).length},{label:ui('待完善草稿'),value:c.store.agents.filter(a=>!a.published).length}]}/><Toolbar value={q} onChange={setQ} placeholder="搜索智能体…"><Segmented value={filter} onChange={setFilter} options={['全部','已发布','草稿'].map(value=>({value,label:ui(value)}))}/></Toolbar><div className="asset-grid">{list.map(a=><Card className="agent-card" key={a.id}><div className="card-top agent-identity"><span>{a.avatar?<Avatar src={a.avatar} shape="square" size={32}/>:<TileIcon name={a.icon} color={a.color}/>}</span><h3><button className="title-link" onClick={()=>c.go('04',a.id)}>{a.name}</button></h3><Status text={a.published?'已发布':'草稿'}/></div><p className="card-description">{a.desc}</p><div className="tag-row">{a.publishedRevision&&a.revision>a.publishedRevision&&<Tag>{ui("草稿 v")}{a.revision} {ui("· 发布 v")}{a.publishedRevision}</Tag>}{cloneRoleProfile(a.profile).traits.map(tag=><Tag key={tag}>{tag}</Tag>)}{a.runtime?.tags.map(tag=><Tag key={tag}>{tag}</Tag>)}<Tag>{c.store.connections.find(m=>m.id===a.model)?.model||ui('未配置模型')}</Tag>{a.knowledge.length>0&&<Tag>{a.knowledge.length} {ui("个知识库")}</Tag>}</div><div className="agent-related-links">{c.store.defaultAgentId===a.id?<Tag>{ui("默认角色")}</Tag>:<Button type="text" size="small" disabled={!a.published} onClick={()=>c.setStore(s=>({...s,defaultAgentId:a.id}))}>{ui("设为默认")}</Button>}<Button type="text" size="small" onClick={()=>c.go('24',a.id)}>{ui("对话记录")}</Button></div><div className="card-bottom"><Button onClick={()=>c.go('02',a.id)}>{ui("对话调试")}</Button><Space><Button type="text" icon={<CopyOutlined/>} aria-label={ui("复制{0}",a.name)} onClick={()=>{const id=crypto.randomUUID();c.setStore(s=>({...s,agents:[...s.agents,{...a,id,name:a.name+' 副本',profile:cloneRoleProfile(a.profile),runtime:cloneAgentRuntime(a.runtime),published:false,publishedRevision:undefined,revision:1,versions:[],publishedConfig:undefined}]}));c.go('04',id);}}/><Button type="text" onClick={()=>c.go('04',a.id)}>{ui("智能体配置")} <ArrowRightOutlined/></Button></Space></div></Card>)}</div>{!list.length&&<Nothing/>}</>;}
export {AgentEditor} from './RolePanel';
