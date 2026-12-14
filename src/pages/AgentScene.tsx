import {MatrixRain} from '../MatrixRain';
import {useId,useState} from 'react';
import type {ConsoleScene} from '../console_style';
import {Icon,TileIcon} from '../components';
import {useConsole} from '../context';
import {Art,Landscape} from './WorkbenchArt';

const artIcons=['book','robot','star','spark','agents','voices','chat','devices'];
export function AgentBadge({icon,illustrated,color}:{icon:string;illustrated:boolean;color?:string}){
 const index=artIcons.indexOf(icon);
 return illustrated&&index>=0?<span className="tile-icon"><Art index={index}/></span>:<TileIcon name={icon} color={color}/>;
}

function Circuit(){
 return <svg viewBox="0 0 620 134" preserveAspectRatio="xMidYMid slice" className="traces" fill="none" aria-hidden="true">
   <MatrixRain/>
   <g stroke="currentColor" strokeWidth="1.1" opacity=".75">
    <path opacity=".48" d="M0 98H94l21-21h59l34-34h46M25 119H142l23-23h49l34-34h60M345 107h76l48-48h156"/>
    <path opacity=".82" d="M18 111H132l25-25h34l34-34h49M407 63h42l27-27h144"/>
    <path opacity=".5" strokeDasharray="2 5" d="M64 53H182l28-28h78M307 118h144l44-44h89"/>
    <circle cx="174" cy="77" r="3"/><circle cx="421" cy="107" r="3"/>
   </g>
   <g fill="var(--beam)"><circle cx="157" cy="86" r="2.5"/><circle cx="225" cy="52" r="2.5"/><circle cx="449" cy="63" r="2.5"/></g>
  </svg>;
}

/** 山形在读数板后延伸，让磨砂层采样到真实的色带。 */
function GlassLandscape(){
 const id=useId();
 const layers=[
  'M0 68 C92 120 192 40 295 37 S483 95 640 2',
  'M0 118 C150 91 128 30 274 68 S503 16 640 50',
  'M0 95 Q103 66 210 99 T458 84 Q591 36 640 67',
  'M0 128 C177 107 152 55 342 101 S529 58 640 94'
 ];
 const colors=['var(--sun)','var(--accent)','var(--land)','var(--accent)'];
 return <svg className="terrain" viewBox="0 0 640 120" preserveAspectRatio="none" aria-hidden="true">
   {layers.map((line,i)=><g key={i}>
    <linearGradient id={id+i} x1=".35" x2=".56" y2="1">
      <stop stopColor={colors[i]} stopOpacity=".48"/>
      <stop offset="1" stopColor={colors[(i+1)%colors.length]} stopOpacity=".12"/>
    </linearGradient>
    <path d={line+'V136H0Z'} fill={`url(#${id+i})`}/>
    <path d={line} fill="none" stroke="var(--glass-glint)" strokeWidth="1"/>
   </g>)}
 </svg>;
}

// 内容取自工作空间，入口始终指向当前智能体。
export function AgentScene({tr,scene}:{tr:(s:string)=>string;scene:ConsoleScene}){
 const {store,go}=useConsole();
 const [selected,select]=useState<string>();
 const agents=store.agents;
 const agent=agents.find(a=>a.id===selected)??agents[0];
 if(!agent)return null;
 const index=agents.indexOf(agent);
 const nearby=(step:number)=>agents[(index+step+agents.length)%agents.length];
 const featured=agents.length<=4?agents:[nearby(-1),agent,nearby(1)];
 const open=()=>go('04',agent.id);
 const title=agent.name+' · '+tr('智能体配置');
 const art=artIcons.indexOf(agent.icon);
 return <div className="workbench-scene" data-scene={scene} data-switched={selected!==undefined}>
  {scene==='radar'?<Circuit/>:<><div className="sun"/>{scene==='landscape'?<GlassLandscape/>:<Landscape/>}</>}
  <button type="button" className="pod" title={title} aria-label={title} onClick={open}>
   <span className="pad" aria-hidden="true"/>
   <span key={agent.id} className="agent-emblem" aria-hidden="true">
    {agent.avatar?<img src={agent.avatar} alt=""/>:art>=0?<Art index={art}/>:<Icon name={agent.icon}/>}
   </span>
  </button>
  <div className="telemetry">
   <button type="button" className="agent-summary" onClick={open} title={title}>
    <strong key={agent.id}>{agent.name} ↗</strong>
    <small>{store.connections.find(m=>m.id===agent.model)?.model||tr('待配置模型')}</small>
    <span><i className={agent.published?'online':''}/>{tr(agent.published?'已发布':'草稿')}</span>
   </button>
   <div>{featured.map(a=><button key={a.id} type="button" title={tr('展示')+a.name} aria-label={tr('展示')+a.name} aria-pressed={agent.id===a.id} onClick={()=>select(a.id)}/>)}</div>
  </div>
 </div>;
}
