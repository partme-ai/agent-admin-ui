import {useState} from 'react';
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
 return <svg viewBox="0 0 620 134" className="traces" fill="none" stroke="currentColor" aria-hidden="true">
   <g className="code-stream">
    {Array.from({length:30},(_,i)=><text key={i} x={i*14} y={-32+(i*31)%88}
      opacity={.36+(i%4)*.17}>
      {['01A110','10010110','0F13','1100101','100E0'][i%5]}
    </text>)}
   </g>
   {[0,1,2,3,4].map(i=><g key={i} transform={`translate(${i*14},${-i*8})`}>
    <path d="M0 130H150l55-55h144l60-60h160"/><circle cx="205" cy="75" r="2.6"/>
   </g>)}
   <path d="M280 131l13-13h187l42-42h95M320 127h165l42-42h95"/><circle cx="522" cy="76" r="3"/>
  </svg>;
}

// 与 TinyBot 共用展台布局。内容取自工作空间，入口始终指向当前智能体。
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
 return <div className="workbench-scene" data-scene={scene}>
  {scene==='radar'?<Circuit/>:<><div className="sun"/><Landscape/></>}
  <button type="button" className="pod" title={title} aria-label={title} onClick={open}>
   <span className="pad" aria-hidden="true"/>
   <span className="agent-emblem" aria-hidden="true">
    {agent.avatar?<img src={agent.avatar} alt=""/>:art>=0?<Art index={art}/>:<Icon name={agent.icon}/>}
   </span>
  </button>
  <div className="telemetry">
   <button type="button" className="agent-summary" onClick={open} title={title}>
    <strong>{agent.name} ↗</strong>
    <small>{store.connections.find(m=>m.id===agent.model)?.model||tr('待配置模型')}</small>
    <span><i className={agent.published?'online':''}/>{tr(agent.published?'已发布':'草稿')}</span>
   </button>
   <div>{featured.map(a=><button key={a.id} type="button" title={tr('展示')+a.name} aria-label={tr('展示')+a.name} aria-pressed={agent.id===a.id} onClick={()=>select(a.id)}/>)}</div>
  </div>
 </div>;
}
