import {getAuth} from './auth';
import {useEffect,useLayoutEffect,useState,useReducer,useRef,type ReactNode} from 'react';
import {theme as antTheme,Avatar,Badge,Button,ConfigProvider,Drawer,Input,Alert,Empty,Skeleton,Result,Tooltip,Dropdown,Modal,Form,Upload,Space} from 'antd';
import './role_navigation.css';
import {CheckOutlined,RightOutlined,SearchOutlined,BellOutlined,MenuOutlined,ArrowRightOutlined,ArrowLeftOutlined,MenuFoldOutlined,MenuUnfoldOutlined,ClockCircleOutlined,DesktopOutlined,DownOutlined,SettingOutlined} from '@ant-design/icons';
import {useConsole} from './context';
import {navItems,pages} from './catalog';
import {resolvePage,normalizePreview} from './state';
import {Icon,ServiceDetails} from './components';
import {accordionKeys} from './menu_behavior';
import {resolveToolCategory} from './station';
import {shellOwner,shellAncestors,settingsAncestors,nativeSettingsMode,terminalEntry} from './shell_layout';
import {ShellNavigation} from './ShellNavigation';
import {sidebarReducer} from './sidebar_behavior';
import {systemThemeName} from './system_theme';
import {resolveThemeLayout} from './theme_layout';
import {BrandLogo} from './BrandLogo';
import {ThemeQuickSettings} from './pages/ThemeQuickSettings';
import {useUiLanguage} from './UiLanguageProvider';
export function Shell({children}:{children:ReactNode}){
 const c=useConsole();const {token}=antTheme.useToken();const [sidebar,dispatchSidebar]=useReducer(sidebarReducer,{collapsed:false});const {collapsed}=sidebar;const [now,setNow]=useState(()=>new Date()),[more,setMore]=useState(false),[search,setSearch]=useState(false),[notifications,setNotifications]=useState(false),[serviceOpen,setServiceOpen]=useState(false),[term,setTerm]=useState(''),[compact,setCompact]=useState(false),[settingsMode,setSettingsMode]=useState(()=>c.host!=='web'&&nativeSettingsMode(c.page,c.selected));
 const layout=resolveThemeLayout(c.activeSystemTheme.quick_layout);
 const {language,t,preference,setPreference:setLanguage}=useUiLanguage();
 const english=language==='en';
 const slogan=c.branding.slogan==='智能体管理控制台'?t(c.branding.slogan):c.branding.slogan;
 const sidebarToggleRef=useRef<HTMLButtonElement>(null),focusSidebarToggle=useRef(false);
 function toggleSidebar(){focusSidebarToggle.current=true;dispatchSidebar({type:'toggle'});}
 useEffect(()=>{if(focusSidebarToggle.current){focusSidebarToggle.current=false;sidebarToggleRef.current?.focus({preventScroll:true});}},[collapsed]);
 const current=pages.find(p=>p.id===c.page);const currentTitle=c.page==='65'?resolveToolCategory(c.selected)[1]:c.page==='30'&&['terminals','remote'].includes(c.selected)?terminalEntry.label:c.page==='30'&&c.selected==='basic-appearance'?'外观':c.page==='30'&&c.selected==='basic-notifications'?'通知':c.page==='30'&&c.selected==='about'?'关于':c.page==='33'&&c.selected==='basic-voice'?'语音':c.page==='30'&&['theme','appearance'].includes(c.selected)?'系统主题':c.page==='30'&&c.selected==='guide'?'引导':c.page==='52'&&(!c.selected||c.selected==='general')?'常规设置':current?.title;const active=shellOwner(c.page,current?.nav||'home',c.selected);
 const [expanded,setExpanded]=useState<string[]>([active]),[zoom,setZoom]=useState(100);
 useLayoutEffect(()=>setExpanded(c.host!=='web'&&settingsMode?settingsAncestors(c.page,c.selected,active):shellAncestors(c.page,c.selected,active)),[active,c.host,c.page,c.selected,more,settingsMode]);
 const self=c.store.members.find(m=>m.id==='u1')||c.store.members[0];
 function chooseTheme(value:string){c.setThemeMode(value as 'light'|'dark'|'system');}
 function openSettings(page='30',item='basic-general'){setSettingsMode(true);c.go(page,item);}
 function leaveSettings(){setSettingsMode(false);c.go('01');}
 const avatar=self?.avatar||'';
 function openProfile(){c.go('54');}
 const previewState=useRef({page:c.page,item:c.selected,theme:c.theme,style:compact?'compact':'cards'});previewState.current={page:c.page,item:c.selected,theme:c.theme,style:compact?'compact':'cards'};
 const pendingPreview=useRef<ReturnType<typeof normalizePreview>>(null);
 const postPreview=(type:string)=>{if(window.parent!==window)window.parent.postMessage({type,...previewState.current},location.origin);};
 useEffect(()=>{const receive=(event:MessageEvent)=>{if(event.origin!==location.origin||event.source!==window.parent||event.data?.type!=='agent-admin-preview')return;const v=normalizePreview(event.data);if(v){pendingPreview.current=v;const item=v.item||'';if(c.host!=='web')setSettingsMode(nativeSettingsMode(v.page,item));if(resolvePage(location.hash.slice(1))!==v.page||previewState.current.item!==item)c.go(v.page,item);c.setTheme(v.theme);if(v.style)setCompact(v.style==='compact');const current=previewState.current;if(current.page===v.page&&current.item===item&&current.theme===v.theme&&(!v.style||current.style===v.style)){pendingPreview.current=null;postPreview('agent-admin-preview-applied');}}};addEventListener('message',receive);postPreview('agent-admin-ready');return()=>removeEventListener('message',receive);},[]);
 useEffect(()=>{const target=pendingPreview.current;if(target){if(c.page!==target.page||c.selected!==(target.item||'')||c.theme!==target.theme||(target.style&&previewState.current.style!==target.style))return;pendingPreview.current=null;postPreview('agent-admin-preview-applied');return;}postPreview('agent-admin-navigation');},[c.page,c.selected,c.theme,compact]);
 useEffect(()=>{if(c.host!=='web')setSettingsMode(nativeSettingsMode(c.page,c.selected));},[c.host,c.page,c.selected]);
 useEffect(()=>{const key=(e:KeyboardEvent)=>{if((e.metaKey||e.ctrlKey)&&e.key==='k'){e.preventDefault();setSearch(true);}};addEventListener('keydown',key);return()=>removeEventListener('keydown',key);},[]);
 useEffect(()=>{const timer=setInterval(()=>setNow(new Date()),60000);return()=>clearInterval(timer);},[]);
 const pending=c.store.missions.filter(m=>m.status==='待审批').length;
 const menu=(drawer=false)=><ShellNavigation owner={active} openKeys={expanded} onOpenChange={keys=>setExpanded(previous=>accordionKeys(previous,keys))} onNavigate={()=>setMore(false)} drawer={drawer} collapsed={c.device==='desktop'&&collapsed} mode={c.host!=='web'&&settingsMode?'settings':'main'}/>;
 const currentThemeName=systemThemeName(c.activeSystemTheme,t);
 const accountSelectedKeys=[preference==='系统默认'?'language-system':preference==='English'?'language-en':'language-zh',`theme-${c.activeSystemTheme.mode}`,compact?'mode-config':'mode-daily',zoom===100?'zoom-reset':'zoom-current'];
 const accountChoice=(key:string,label:string,onClick:()=>void,disabled=false)=>({key,label,onClick,disabled,extra:<span className="account-choice-mark" style={{display:'flex',alignItems:'center',width:token.fontSizeIcon,height:token.fontSizeIcon,color:token.colorPrimary}}>{accountSelectedKeys.includes(key)&&<CheckOutlined aria-label={t("当前选中")} style={{fontSize:token.fontSizeIcon}}/>}</span>});
 const accountMenu={className:'account-dropdown-menu',selectable:true,selectedKeys:accountSelectedKeys,items:[{key:'profile',label:<span className="account-menu-identity"><Avatar src={avatar||undefined} size={30}>{self?.name?.slice(0,1)||'A'}</Avatar><span><strong>{self?.name||'Alex'}</strong><small>ID · {self?.id||'u1'}</small></span></span>,onClick:openProfile},{type:'divider' as const},
 {key:'personal-info',label:t('基础信息'),onClick:openProfile},
 {key:'language',label:`${t('界面语言')} · ${preference==='English'?'English':t(preference)}`,children:[accountChoice('language-system',t('系统默认'),()=>setLanguage('系统默认')),accountChoice('language-en','English',()=>setLanguage('English')),accountChoice('language-zh','简体中文',()=>setLanguage('简体中文'))]},
 {key:'theme-center',label:`${t('系统主题')} · ${currentThemeName}`,style:{paddingInlineEnd:token.controlPaddingHorizontal+token.fontSizeSM},extra:<RightOutlined aria-hidden="true" style={{position:'absolute',insetInlineEnd:token.paddingXS,top:'50%',transform:'translateY(-50%)',display:'flex',alignItems:'center',fontSize:token.fontSizeIcon,color:token.colorIcon}}/>,onClick:()=>c.host==='web'?c.go('30','theme'):openSettings('30','theme')},
 {key:'theme',label:`${t('颜色主题')} · ${t(({system:'系统默认',light:'浅色主题',dark:'深色主题'} as const)[c.activeSystemTheme.mode])}`,children:[accountChoice('theme-system',t('系统默认'),()=>chooseTheme('system')),accountChoice('theme-light',t('浅色主题'),()=>chooseTheme('light')),accountChoice('theme-dark',t('深色主题'),()=>chooseTheme('dark'))]},
 {key:'zoom',label:`${t('界面缩放')} · ${zoom}%`,children:[...(zoom!==100?[accountChoice('zoom-current',`${english?'Current':'当前比例'} · ${zoom}%`,()=>setZoom(zoom))]:[]),accountChoice('zoom-out',t('缩小'),()=>setZoom(v=>Math.max(80,v-10)),zoom<=80),accountChoice('zoom-in',t('放大'),()=>setZoom(v=>Math.min(120,v+10)),zoom>=120),accountChoice('zoom-reset',`${t('实际大小')} · 100%`,()=>setZoom(100))]},
 {type:'divider' as const},
 {key:'logout',label:t('注销登录'),danger:true,onClick:()=>c.confirm(english?'Sign out of this session':t('注销当前登录'), english?'Return to sign-in while keeping your configured models, agents and knowledge bases.':t('退出登录界面，保留已配置的模型、角色和知识库。'),()=>{getAuth().signOut();c.setProduct(s=>({...s,sessionActive:false}));})}]};
 const timeLabel=new Intl.DateTimeFormat(english?'en-US':'zh-CN',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false}).format(now);
 if(c.page==='00')return <ConfigProvider button={{autoInsertSpace:false}}><div className="signed-out-layout">{children}</div></ConfigProvider>;
 return <ConfigProvider button={{autoInsertSpace:false}}>
 <div data-density="compact" data-sidebar-variant={layout.sidebar} data-layout-mode={layout.mode} data-content-width={layout.content} className={`app-shell buddy-shell glass-console admin-theme-layout ${c.page==='55'?'defaults-workspace':''} device-${c.device} host-${c.host} ${settingsMode&&c.host!=='web'?'settings-mode':''} ${c.device==='desktop'&&collapsed?'shell-sidebar-collapsed':''} ${compact?'density-compact':''}`}>
  <aside className="sidebar" id="agent-admin-sidebar"><div className="sidebar-brand-row"><a href="#/w/demo/home" className="brand" aria-label={`${c.branding.name} ${t('工作台')}`}><span className="brand-mark"><BrandLogo logo={c.branding.logo}/></span><strong title={c.branding.name}>{c.branding.name}<span title={slogan}>{slogan}</span></strong></a></div>{menu()}{c.host!=='web'&&<div className="sidebar-bottom"><Dropdown menu={accountMenu} trigger={['click']} placement="topLeft"><button className="account" aria-label={t('账户菜单')}><Avatar className="account-avatar" src={avatar||undefined} size={28}>{self?.name?.slice(0,1)||'A'}</Avatar><span><strong>{self?.name||'Alex'}</strong></span><DownOutlined/></button></Dropdown><Tooltip title={t(terminalEntry.label)}><Button type="text" icon={<DesktopOutlined/>} aria-label={t('终端互联')} onClick={()=>c.go(terminalEntry.page,terminalEntry.item)}/></Tooltip><Tooltip title={t('设置')}><Button type="text" icon={<SettingOutlined/>} aria-label={t('打开设置')} aria-pressed={settingsMode} onClick={()=>settingsMode?leaveSettings():openSettings()}/></Tooltip></div>}</aside>
  {c.device==='desktop'&&layout.mode!=='full'&&<Button ref={sidebarToggleRef} type="text" className="desktop-sidebar-toggle" icon={collapsed?<MenuUnfoldOutlined/>:<MenuFoldOutlined/>} aria-label={t(collapsed?'展开侧栏':'收起侧栏')} aria-expanded={!collapsed} aria-controls="agent-admin-sidebar" onClick={toggleSidebar}/>}
  <section className="main-shell"><header className="topbar"><div className="location-label">{c.host!=='web'&&settingsMode&&<Button type="text" icon={<ArrowLeftOutlined/>} aria-label={english?'Back to workspace':t('返回工作区')} onClick={leaveSettings}/>} {(c.device==='tablet'||c.device==='desktop'&&layout.mode==='full')&&<Button type="text" className="header-sidebar-toggle" icon={<MenuUnfoldOutlined/>} aria-label={english?'Open navigation':t('展开导航')} aria-expanded={more} aria-controls="agent-admin-sidebar" onClick={()=>setMore(true)}/>}<span className="mobile-logo brand-mark"><BrandLogo logo={c.branding.logo}/></span><span className="header-product">{c.branding.name} {t('控制中心')}</span><span className="breadcrumb-divider">/</span><strong>{t(currentTitle||'工作台')}</strong></div><div className="topbar-actions"><button className="shell-service-state" aria-label={t('服务连接')} onClick={()=>setServiceOpen(true)}><span/>{t('服务未连接')}</button>{pending>0&&<button className="shell-pending" onClick={()=>c.go('16')}><ClockCircleOutlined/>{pending} {english?'pending approvals':t('项待审批')}</button>}<span className="shell-clock"><ClockCircleOutlined/>{timeLabel}</span><Tooltip title={english?'Search ⌘K':t('搜索 ⌘K')}><Button type="text" icon={<SearchOutlined/>} aria-label={t('全局搜索')} onClick={()=>setSearch(true)}/></Tooltip><ThemeQuickSettings/><Badge dot={pending>0}><Button type="text" icon={<BellOutlined/>} aria-label={t('通知')} onClick={()=>setNotifications(true)}/></Badge>{(c.host==='web'||c.device==='mobile')&&<Dropdown menu={accountMenu} trigger={['click']} placement="bottomRight"><button className="mobile-account-menu" aria-label={t('账户菜单')}><Avatar src={avatar||undefined} size={30}>{self?.name?.slice(0,1)||'A'}</Avatar></button></Dropdown>}</div></header>
  <main className="main-scroll" id="main-content" data-page={`CON-P${c.page}`}><div className="page-content" style={{zoom:zoom/100}}>
   {c.scenario==='loading'?<Skeleton active paragraph={{rows:12}}/>:c.scenario==='empty'?<Empty description={t("当前工作空间还没有数据")}><Button type="primary" onClick={()=>{c.setScenario('normal');c.go('00');}}>{t("开始准备")}</Button></Empty>:c.scenario==='error'?<Result status="warning" title={t("暂时无法读取此页面")} subTitle={t("请求未成功，已有配置不会被覆盖。")} extra={<Button onClick={()=>c.setScenario('normal')}>{t("重新读取")}</Button>}/>:<>{c.scenario==='offline'&&<Alert showIcon type="warning" title={t("当前服务离线")} description={t("展示最后读取的数据；所有写入与控制已暂停。")}/>}{c.scenario==='readonly'&&<Alert showIcon type="info" title={t("只读权限")} description={t("可以查看内容；配置、执行和删除操作不可用。")}/>}<div className={['offline','readonly'].includes(c.scenario)?'read-only-content':''} inert={['offline','readonly'].includes(c.scenario)}>{children}</div></>}
  </div></main>
  <nav className="bottom-nav" aria-label={english?'Mobile navigation':t('移动导航')}>{navItems.filter(n=>['home','models','knowledge','agents'].includes(n.key)).map(n=><button key={n.key} aria-current={(c.page==='02'?'agents':active)===n.key?'page':undefined} className={(c.page==='02'?'agents':active)===n.key?'active':''} onClick={()=>c.go(n.page)}><Icon name={n.key}/><span>{t(n.key==='agents'?'智能体':n.key==='chat'?'调试':n.label)}</span></button>)}<button onClick={()=>setMore(true)}><MenuOutlined/><span>{t('更多')}</span></button></nav>
  </section>
 </div>

 <Drawer title={t('服务连接')} open={serviceOpen} onClose={()=>setServiceOpen(false)} width={c.device==='mobile'?'100%':420}>
  <div className="service-connection-summary"><ServiceDetails workspace={c.store.preferences.name}/><p>{t('当前工作空间使用本地演示数据，尚未连接真实服务。')}</p></div>
  <Button onClick={()=>{setServiceOpen(false);c.go('29');}}>{t('查看诊断')}</Button>
 </Drawer>
 <Drawer className="shell-nav-drawer" title={t("{0} · 全部功能",c.branding.name)} open={more} onClose={()=>setMore(false)} placement="left" size={300}>{menu(true)}</Drawer>
 <Drawer title={t("快速找到想做的事")} open={search} onClose={()=>setSearch(false)} width={c.device==='mobile'?'100%':480}><Input autoFocus prefix={<SearchOutlined/>} placeholder={t("搜索功能、模型、知识库…")} value={term} onChange={e=>setTerm(e.target.value)}/><div className="search-results">{pages.filter(p=>!term||p.title.includes(term)).map(p=><Button block type="text" key={p.id} onClick={()=>{c.go(p.id);setSearch(false);}}>{p.title}<ArrowRightOutlined/></Button>)}</div></Drawer>
 <Drawer title={t("通知与待办")} open={notifications} onClose={()=>setNotifications(false)} width={c.device==='mobile'?'100%':420}>{c.store.missions.filter(m=>['待审批','待核实'].includes(m.status)).map(m=><div className="notification-item" key={m.id}><Icon name="tasks"/><div><strong>{m.name}</strong><p>{t(m.status)} · {m.time}</p><Button size="small" onClick={()=>{c.go('17',m.id);setNotifications(false);}}>{t("查看任务")}</Button></div></div>)}</Drawer>
 </ConfigProvider>;
}
