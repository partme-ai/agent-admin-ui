import {OnboardingPageTip} from './GuidanceUI';
import type {ReactNode} from 'react';
import {useUiLanguage} from './UiLanguageProvider';
import {Button,Card,Tag,Input,Empty,Space} from 'antd';
import {FileImageOutlined,PictureOutlined,VideoCameraOutlined,AppstoreOutlined,MessageOutlined,RobotOutlined,ApiOutlined,BookOutlined,DesktopOutlined,CheckSquareOutlined,HistoryOutlined,AppstoreAddOutlined,AudioOutlined,SettingOutlined,SearchOutlined,BulbOutlined,StarOutlined,ThunderboltOutlined,FileTextOutlined,LinkOutlined,ToolOutlined} from '@ant-design/icons';
import {ClusterOutlined,ApartmentOutlined,SwapOutlined,DashboardOutlined,SafetyCertificateOutlined,ShopOutlined,BugOutlined,CloudUploadOutlined,InfoCircleOutlined,DatabaseOutlined,SkinOutlined,TeamOutlined,UserOutlined,LoginOutlined,ControlOutlined,CodeOutlined,PieChartOutlined,BarChartOutlined,LineChartOutlined,DollarOutlined,ReadOutlined,FolderOpenOutlined} from '@ant-design/icons';
export function Icon({name,className}:{name:string;className?:string}){
 if(name==='chip-outlined')return <svg className={className} width="1em" height="1em" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} viewBox="0 0 24 24" data-icon={name} aria-hidden="true"><><rect x="5" y="5" width="14" height="14" rx="3"/><rect x="9" y="9" width="6" height="6" rx="1"/><path d="M9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3"/></></svg>;
 const icons:Record<string,typeof AppstoreOutlined>={read:ReadOutlined,folder:FolderOpenOutlined,'message-outlined':MessageOutlined,'photo-outlined':PictureOutlined,'movie-outlined':VideoCameraOutlined,'microphone-outlined':AudioOutlined,'chart-column-outlined':BarChartOutlined,search:SearchOutlined,image:FileImageOutlined,home:AppstoreOutlined,chat:MessageOutlined,agents:RobotOutlined,models:ApiOutlined,knowledge:BookOutlined,devices:DesktopOutlined,tasks:CheckSquareOutlined,runs:HistoryOutlined,extensions:AppstoreAddOutlined,voices:AudioOutlined,settings:SettingOutlined,book:BookOutlined,robot:RobotOutlined,star:StarOutlined,spark:BulbOutlined,bolt:ThunderboltOutlined,file:FileTextOutlined,link:LinkOutlined,tool:ToolOutlined,gateway:ClusterOutlined,balance:ApartmentOutlined,fallback:SwapOutlined,rate:DashboardOutlined,safety:SafetyCertificateOutlined,market:ShopOutlined,debug:BugOutlined,upgrade:CloudUploadOutlined,info:InfoCircleOutlined,storage:DatabaseOutlined,theme:SkinOutlined,roles:TeamOutlined,users:UserOutlined,login:LoginOutlined,controls:ControlOutlined,code:CodeOutlined,reports:PieChartOutlined,usage:BarChartOutlined,analysis:LineChartOutlined,cost:DollarOutlined};const C=icons[name]||AppstoreOutlined;return <C className={className}/>;
}
/** 页面标题统一横排；旧页面传入的装饰英文与返回参数仅保留类型兼容，不再显示。 */
export function PageHeader({title,desc,actions}:{title:string;eyebrow?:string;desc?:string;actions?:ReactNode;back?:string}){const {t}=useUiLanguage();return <><header className="page-header"><div className="page-heading"><h1>{t(title)}</h1>{desc&&<p>{t(desc)}</p>}</div>{actions&&<div className="page-actions">{actions}</div>}</header><OnboardingPageTip/></>;}
export function TileIcon({name,large=false}:{name:string;color?:string;large?:boolean}){return <span className={`tile-icon ${large?'large':''}`}><Icon name={name}/></span>;}
export function Status({text}:{text:string}){const {t}=useUiLanguage();const color=/完成|可用|在线|已发布|已索引|允许/.test(text)?'success':/失败|离线|拒绝|取消$/.test(text)?'default':/待|草稿|请求/.test(text)?'warning':'processing';return <Tag color={color} className="status-tag">{t(text)}</Tag>;}
export function Section({title,extra,children,className='',hoverable=false}:{title?:ReactNode;extra?:ReactNode;children:ReactNode;className?:string;hoverable?:boolean}){const {t}=useUiLanguage();return <Card size="small" hoverable={hoverable} title={typeof title==='string'?t(title):title} extra={extra} className={`section-card ${className}`}>{children}</Card>;}
export function Toolbar({value,onChange,placeholder='搜索名称…',children}:{value:string;onChange:(s:string)=>void;placeholder?:string;children?:ReactNode}){const {t}=useUiLanguage();return <div className="toolbar"><Input size="medium" prefix={<SearchOutlined/>} allowClear placeholder={t(placeholder)} aria-label={t(placeholder)} value={value} onChange={e=>onChange(e.target.value)}/><Space wrap>{children}</Space></div>;}
export function Nothing({title='没有匹配的内容',description,kind='generic',action}:{title?:string;description?:string;kind?:'knowledge'|'search'|'generic';action?:ReactNode}){
 const {t}=useUiLanguage();
 const content=description?<span className="empty-copy"><strong>{t(title)}</strong><small>{t(description)}</small></span>:t(title);
 return <div className="empty-area"><Empty image={kind==='generic'?undefined:<span className="empty-illustration"><Icon name={kind==='knowledge'?'book':'search'}/></span>} description={content}>{action}</Empty></div>;
}
export function ServiceDetails({workspace}:{workspace:string}){
 const {t}=useUiLanguage();
 return <KeyValue items={[
  ['连接状态',<Tag color="warning">{t('尚未连接服务')}</Tag>],['服务地址',t('尚未配置')],
  ['工作空间',workspace],['数据来源',t('本地演示')],['最近同步',t('暂无服务数据')]
 ]}/>;
}
export function KeyValue({items,translateValues=false}:{items:[string,ReactNode][];translateValues?:boolean}){const {t}=useUiLanguage();return <dl className="key-values">{items.map(([k,v])=><div key={k}><dt>{t(k)}</dt><dd>{translateValues&&typeof v==='string'?t(v):v}</dd></div>)}</dl>;}
export function CollectionStats({items}:{items:{label:string;value:number|string;note?:string}[]}){
 const {t:ui}=useUiLanguage();
 return <div className="collection-stats">{items.map(item=><div className="collection-stat stat-tile" key={item.label}><span>{ui(item.label)}</span><strong>{item.value}</strong>{item.note&&<small>{ui(item.note)}</small>}</div>)}</div>;}
