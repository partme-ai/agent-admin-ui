import './workbench.css';
import {resolveConsoleStyle} from '../console_style';
import {AgentScene,AgentBadge} from './AgentScene';
import {OnboardingChecklist} from '../GuidanceUI';
import {audit} from '../product_state';
import {homeAgentCards,homeGridColumns} from '../home_agents';
import {IdentityPreview} from './IdentityPreview';
import {Button,Card,Tag,Progress,Steps,Form,Input,Select,Alert} from 'antd';
import {ApiOutlined,BookOutlined,FileTextOutlined,DeploymentUnitOutlined,ArrowRightOutlined,CheckCircleFilled,ClockCircleOutlined,MessageOutlined} from '@ant-design/icons';
import {useConsole} from '../context';
import {PageHeader,TileIcon,Section,Status} from '../components';
import {useState,useLayoutEffect,useRef} from 'react';
import {useUiLanguage} from '../UiLanguageProvider';
import {workbenchMetrics} from '../workbench';
import {Chart} from './WorkbenchArt';
const metricIcons = {
 agents: <DeploymentUnitOutlined/>, models: <ApiOutlined/>,
 documents: <FileTextOutlined/>, knowledge: <BookOutlined/>,
};

export function Home(){const {store,go,activeSystemTheme}=useConsole();
 const {scene,chart}=resolveConsoleStyle(activeSystemTheme.visual_style);
 const {t}=useUiLanguage();const gridRef=useRef<HTMLDivElement>(null),[columns,setColumns]=useState(1);
 const available=homeAgentCards(store.agents,Infinity).length;
 useLayoutEffect(()=>{const grid=gridRef.current;if(!grid)return;const resize=()=>setColumns(homeGridColumns(grid.clientWidth,available));resize();const observer=new ResizeObserver(resize);observer.observe(grid);return()=>observer.disconnect();},[available]);
 return <div className="home-workbench">
 <div className="workbench-intro"><OnboardingChecklist intro={<><AgentScene scene={scene} tr={t}/><PageHeader title={t('工作台')} desc={t('查看智能体、模型连接与知识处理进度')}/></>}/></div>
 <div className="overview-row">
  {workbenchMetrics(store).map(m=><button className="overview-tile stat-tile" data-metric={m.icon} key={m.icon} onClick={()=>go(m.page)}>
   <div><span>{metricIcons[m.icon]}{t(m.title)}</span><strong>{m.value}<small>{t(m.unit)}</small></strong></div>
   <Chart bars={chart==='bars'} values={m.samples} label={t('近七天示例走势')}/>
  </button>)}
 </div>
 <div className="section-heading home-agent-heading"><div><h2>{t('智能体与模板')}</h2><p>{t('已有智能体可进入智能体配置，内置模板可查看配置')}</p></div><Button type="text" onClick={()=>go('03')}>{t('全部智能体')} <ArrowRightOutlined/></Button></div>
 <div ref={gridRef} className="asset-grid home-agent-grid" style={{gridTemplateColumns:`repeat(${columns},minmax(0,1fr))`}}>{homeAgentCards(store.agents,columns*2).map(item=>{
  if(item.kind==='template'){const template=item.template;return <Card size="small" hoverable key={`template:${template.id}`} className="agent-card home-agent-card" data-home-agent="template"><div className="card-top agent-identity"><AgentBadge icon={template.icon} illustrated={scene==='landscape'}/><h3 title={template.name}>{template.name}</h3><Tag className="quiet-tag">{t('角色模板')}</Tag></div><p className="card-description">{template.description}</p><div className="card-meta"><span>{t(template.category)}</span><span>·</span><span>{template.profile.traits.slice(0,2).map(v=>t(v)).join(' · ')}</span></div><div className="card-bottom"><span className="muted small-text">{t('尚未添加')}</span><Button type="text" aria-label={`${t('查看模板')}${template.name}`} onClick={()=>go('05',template.id)}>{t('查看模板')} <ArrowRightOutlined/></Button></div></Card>;}
  const a=item.agent;return <Card size="small" hoverable key={a.id} className="agent-card home-agent-card" data-home-agent="agent" data-published={a.published}><div className="card-top agent-identity"><AgentBadge icon={a.icon} illustrated={scene==='landscape'} color={a.color}/><h3 title={a.name}>{a.name}</h3><Tag className="quiet-tag" data-published={a.published}>{t(a.published?'已发布':'草稿')}</Tag></div><p className="card-description">{a.desc}</p><div className="card-meta"><span>{store.connections.find(m=>m.id===a.model)?.model||t('待配置模型')}</span><span>·</span><span>{a.knowledge.length?`${a.knowledge.length} ${t('个知识库')}`:t('基础对话')}</span></div><div className="card-bottom"><Button disabled={!a.published} icon={<MessageOutlined/>} onClick={()=>go('02',a.id)}>{t('对话调试')}</Button><Button type="text" aria-label={`${t('智能体配置')} ${a.name}`} onClick={()=>go('04',a.id)}>{t('智能体配置')} <ArrowRightOutlined/></Button></div></Card>;
 })}</div>
 <div className="home-lower home-records"><Section title={t('最近对话')} extra={<Button type="text" size="small" onClick={()=>go('24')}>{t('对话记录')} <ArrowRightOutlined/></Button>}>{store.conversations.slice(-3).reverse().map(row=><div className="document-row" key={row.id}><span className="grow">{row.title}</span><span className="muted small-text">{store.agents.find(a=>a.id===row.agent)?.name}</span><Button size="small" onClick={()=>go('02',row.id)}>{t('继续调试')}</Button></div>)}{!store.conversations.length&&<p className="muted">{t('选择一个智能体开始对话调试')}</p>}</Section>
 <Section title={t('待办与最近动态')} extra={<Tag color="orange">{store.missions.filter(m=>m.status==='待审批').length} {t('项待处理')}</Tag>}><div className="activity-list">{store.missions.map(m=><button key={m.id} onClick={()=>go('17',m.id)}><span className={`activity-dot ${m.status==='已完成'?'green':''}`}/><strong title={m.name}>{m.name}</strong><time>{m.time}</time><Status text={m.status}/><ArrowRightOutlined/></button>)}</div><Button block onClick={()=>go('16')}>{t('查看全部任务')}</Button></Section></div>
 <div className="home-lower"><Section title={t('待完成配置')}>{store.agents.filter(a=>!a.published).map(a=><div className="document-row" key={a.id}><div className="grow"><strong>{a.name}</strong><p className="muted small-text">{t('草稿待试聊与发布')}</p></div><Button onClick={()=>go('04',a.id)}>{t('继续配置')}</Button></div>)}{store.connections.filter(m=>m.enabled===false||m.status!=='演示可用').map(m=><div className="document-row" key={m.id}><span className="grow">{m.name} · {m.status}</span><Button onClick={()=>go('07',m.id)}>{t('检查连接')}</Button></div>)}<Button className="margin-top" onClick={()=>go('20')}>{t('连接外部智能体平台')}</Button></Section><Section title={t('知识处理任务')}>{store.docs.filter(d=>d.status!=='已索引').map(d=><div className="document-row" key={d.id}><span className="grow">{d.name}</span><Status text={d.status}/><Button onClick={()=>go('10',d.id)}>{t('查看进度')}</Button></div>)}{store.docs.every(d=>d.status==='已索引')&&<p className="muted">{t('示例文档均已索引，暂无处理任务')}</p>}<Button onClick={()=>go('08')}>{t('导入新的知识')}</Button><Button className="margin-left" onClick={()=>go('18')}>{t('最近运行')}</Button></Section></div>
</div>;}
export function Setup(){const {store,setStore,go,setProduct}=useConsole();const {t,preference,setPreference}=useUiLanguage();const [step,setStep]=useState(0);return <><PageHeader title={t('准备工作空间')} desc={t('选择服务、确认身份，再进入工作台')} actions={<Select aria-label={t('界面语言')} value={preference} onChange={setPreference} options={[{value:'系统默认',label:t('系统默认')},{value:'简体中文',label:t('简体中文')},{value:'English',label:'English'}]}/>}/><div className="setup-layout"><Section><Steps current={step} items={[{title:t('选择服务')},{title:t('演示身份')},{title:t('准备空间')}]}/><div className="setup-body">{step===0?<><h2>{t('从哪里开始？')}</h2><p className="muted">{t('独立 Server 或本地控制站，使用相同的工作空间体验。')}</p><Select defaultValue="local" className="full-width" options={[{value:'local',label:t('本地控制站 · 演示')},{value:'server',label:t('管理服务 · 演示')}]}/></>:step===1?<><IdentityPreview/></>:<><h2>{t('工作空间已准备')}</h2><p>{t('已为你放入 4 个角色、2 个模型连接和示例知识库。')}</p><Alert type="warning" title={t('这些是可操作的演示数据，不代表服务已配置。')} showIcon/><Button onClick={()=>go('07','new')}>{t('查看模型配置流程')}</Button></>}</div><div className="form-actions">{step>0&&<Button onClick={()=>setStep(step-1)}>{t('上一步')}</Button>}<Button type="primary" onClick={()=>step<2?setStep(step+1):(()=>{setProduct(s=>({...s,sessionActive:true,audits:[{...audit('进入演示工作空间','Agent Admin UI'),category:'登录日志'},...s.audits]}));go('01');})()}>{t(step<2?'下一步':'进入工作台')}</Button></div></Section></div></>;}
