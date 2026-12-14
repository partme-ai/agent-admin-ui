import {useEffect} from 'react';
import {currentReturnLocation,getAuth} from './auth';
import {PublicSite} from './PublicSite';
import {SandboxCenter,StorageEngines} from './pages/StationAssets';
import {AgentTools} from './pages/AgentTools';
import {AgentArtifacts} from './pages/AgentArtifacts';
import {AgentMemoryPage,PersonalProfile,ModelDefaults,ModelApi,KnowledgeMcp,SystemCli} from './pages/SettingsIntegration';
import {OnboardingProvider} from './onboarding_provider';
import {OnboardingFrame} from './GuidanceUI';
import {GatewayRules} from './pages/GatewayRules';
import {ProductAnalytics} from './pages/ProductAnalytics';
import {SharedSpaces} from './pages/SharedSpaces';
import {KnowledgeMarket} from './pages/KnowledgeMarket';
import {SkillsCenter,PluginCenter,McpConnections} from './pages/AgentAssets';
import {ResourceInfo,ResourceSpaces} from './pages/ResourceCenter';
import {SystemInfo,SystemRoles,SystemUsers,SecurityAudit,SystemConfiguration} from './pages/SystemCenter';
import {createRoot} from 'react-dom/client';
import {App as AntApp,Button,Result} from 'antd';
import {ConsoleProvider,useConsole} from './context';
import {Shell} from './Shell';
import {Home,Setup} from './pages/Home';
import {Chat} from './pages/Chat';
import {Agents,Templates,AgentEditor} from './pages/Agents';
import {Models,ConnectionEditor,VoicePipeline} from './pages/Models';
import {Knowledge,KnowledgeDetail,DocumentDetail,Retrieval} from './pages/Knowledge';
import {Tasks,TaskDetail,Runs,RunDetail} from './pages/Operations';
import {Extensions,ExtensionDetail} from './pages/Extensions';
import {Voices,Speakers,History,Media} from './pages/Media';
import {Preferences,Members,Storage,Diagnostics} from './pages/Settings';
import 'animate.css';
import {SystemThemeProvider} from './system_theme_provider';
import './styles.css';
import './shell_polish.css';
import './page_polish.css';
import './feature_completion.css';
import './density.css';
import './system_theme.css';
import './overlay_layout.css';
import './product_pages.css';
import './control_station.css';
import './host_layout.css';
import './glass_console.css';
import './theme_layout.css';
import './surfaces.css';
import './console_motion.css';
import {UiLanguageProvider,useUiLanguage} from './UiLanguageProvider';
const screens:Record<string,React.ComponentType>={'64':SandboxCenter,'65':AgentTools,'66':AgentArtifacts,'60':AgentMemoryPage,'54':PersonalProfile,'55':ModelDefaults,'57':ModelApi,'58':KnowledgeMcp,'59':SystemCli,'00':Setup,'01':Home,'02':Chat,'03':Agents,'04':AgentEditor,'05':Templates,'06':Models,'07':ConnectionEditor,'08':Knowledge,'09':KnowledgeDetail,'10':DocumentDetail,'11':Retrieval,'16':Tasks,'17':TaskDetail,'18':Runs,'19':RunDetail,'20':Extensions,'21':ExtensionDetail,'22':Voices,'23':Speakers,'24':History,'27':SystemUsers,'28':StorageEngines,'29':Diagnostics,'30':Preferences,'32':Media,'33':VoicePipeline,'35':GatewayRules,'36':GatewayRules,'37':GatewayRules,'38':GatewayRules,'39':ProductAnalytics,'40':KnowledgeMarket,'41':PluginCenter,'42':McpConnections,'43':SkillsCenter,'44':ProductAnalytics,'46':ResourceInfo,'47':ResourceSpaces,'48':SystemInfo,'49':SystemRoles,'50':SystemUsers,'51':SecurityAudit,'52':SystemConfiguration,'53':SharedSpaces};
function SessionIdentity(){
 const {setStore}=useConsole();
 useEffect(()=>{
  const session=getAuth().readSession();
  if(session?.kind!=='account'||!session.displayName)return;
  setStore(store=>{
   if(store.members[0]?.id!=='u1'||store.members[0].name===session.displayName)return store;
   return {...store,members:store.members.map((member,index)=>index===0?{...member,name:session.displayName}:member)};
  });
 },[setStore]);
 return null;
}

// 从未登录过的浏览器按演示访客进入；登录过或退出过之后，没有有效会话就回到登录页并记住来源页面。
function App(){const {t}=useUiLanguage();const c=useConsole();const Screen=screens[c.page];
 // 在当前窗口退出时保留工作空间内存。重新登录后挂载工作台，不清空用户配置。
 if(!c.product.sessionActive)return <PublicSite brand={c.branding} signingIn reason="signout" onEnter={()=>{
  c.setProduct(s=>({...s,sessionActive:true}));
  c.go('01');
 }}/>;
 return <><SessionIdentity/><Shell><OnboardingFrame>{Screen?<Screen key={c.page+c.selected}/>:<Result status="404" title={t('找不到这个页面')} subTitle={t('请检查地址或返回工作台。')} extra={<Button onClick={()=>c.go('01')}>{t('返回工作台')}</Button>}/>}</OnboardingFrame></Shell></>;}
const entry=getAuth().gate();
if(!entry.allowed){
 const base=document.documentElement.dataset.consoleHost?'../':'./';
 const target=currentReturnLocation(location.pathname,location.search,location.hash);
 location.replace(base+'sign-in.html?reason='+entry.reason+'&return='+encodeURIComponent(target));
}else createRoot(document.getElementById('root')!).render(<UiLanguageProvider><SystemThemeProvider><AntApp><ConsoleProvider><OnboardingProvider><App/></OnboardingProvider></ConsoleProvider></AntApp></SystemThemeProvider></UiLanguageProvider>);
