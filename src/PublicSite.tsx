import {useUiLanguage} from './UiLanguageProvider';
import type {SystemBrand} from './system_brand';
import {ArrowRightOutlined,ApiOutlined,BookOutlined,GlobalOutlined,MoonOutlined,SunOutlined,DeploymentUnitOutlined,ThunderboltOutlined} from '@ant-design/icons';
import {getAuth} from './auth';
import {AuthCard} from './SignInCard';
import {useSystemTheme} from './system_theme_provider';
import {BrandLogo} from './BrandLogo';
import './public_app.css';

const copy={
 'zh-CN':{navProduct:'产品能力',navExperience:'体验方式',navDocs:'控制台',signIn:'登录',eyebrow:'智能体控制平台',titleA:'让智能体',titleB:'融入日常工作。',intro:'接入模型，整理知识，调试并发布你的智能体。',explore:'探索产品',demo:'进入演示控制台',visualTitle:'一处管理，多端协同',visualSub:'从模型配置到对话调试，在不同终端沿用同一套工作流程。',model:'模型服务',knowledge:'知识库',agents:'智能体',tools:'工具',live:'工作空间预览',small:'连接、编排与运行，在同一界面中完成。',feature1:'统一模型接入',feature1Text:'按能力配置文本、图像、视频和语音模型。',feature2:'知识与记忆',feature2Text:'组织文档、共享知识，让回答有据可查。',feature3:'智能体协作',feature3Text:'把智能体能力送到 Web、桌面、平板与手机。',signInTitle:'欢迎回来',back:'返回首页',publicTag:'公开页面',demoTag:'演示环境 · 不发送登录请求',footer:'为连接而设计，为创造而生。'},
 en:{navProduct:'Product',navExperience:'Experience',navDocs:'Console',signIn:'Sign in',eyebrow:'Agent control platform',titleA:'Bring agents',titleB:'into everyday work.',intro:'Connect models, organize knowledge, and test and publish your agents.',explore:'Explore the platform',demo:'Open demo console',visualTitle:'One workspace, every screen',visualSub:'Configure models and test conversations across all four interfaces.',model:'Model services',knowledge:'Knowledge',agents:'Agents',tools:'Tools',live:'Workspace preview',small:'Connect, orchestrate, and operate in one place.',feature1:'Unified model access',feature1Text:'Configure text, image, video, and speech models by capability.',feature2:'Knowledge and memory',feature2Text:'Organize documents and shared knowledge with traceable answers.',feature3:'Agent collaboration',feature3Text:'Bring agent capabilities to web, desktop, tablet, and mobile.',signInTitle:'Welcome back',back:'Back to home',publicTag:'Public site',demoTag:'Demo environment · No sign-in request sent',footer:'Built to connect. Made to create.'},
};

export function PublicSite({brand,signingIn,reason,onEnter}:{brand:SystemBrand;signingIn:boolean;reason:string|null;onEnter:()=>void}){
 const base=document.documentElement.dataset.consoleHost?'../':'./';
 const {language,setPreference,t:label}=useUiLanguage();
 const {theme,setThemeMode,themeStorageError}=useSystemTheme();
 const dark=theme==='dark';
 const t=copy[language];
 const subtitle=brand.slogan==='智能体管理控制台'?label(brand.slogan):brand.slogan;
 return <main className={`public-site ${dark?'public-dark':'public-light'}`}>
  <header className="public-header"><a className="public-brand" href={base+'welcome.html'} aria-label={label('{0} 首页',brand.name)}><span className="public-brand-symbol"><BrandLogo logo={brand.logo}/></span><span className="public-brand-copy"><strong title={brand.name}>{brand.name}</strong><small title={subtitle}>{subtitle}</small></span></a><nav aria-label={label('主导航')}><a href={signingIn?base+'welcome.html#features':'#features'}>{t.navProduct}</a><a href={signingIn?base+'welcome.html#experience':'#experience'}>{t.navExperience}</a><a href={base+'web/index.html#/w/demo/home'}>{t.navDocs}</a></nav><div className="public-header-actions"><button className="public-language" type="button" onClick={()=>setPreference(language==='zh-CN'?'English':'简体中文')} aria-label={language==='zh-CN'?'Switch to English':'切换为简体中文'}><GlobalOutlined/> {language==='zh-CN'?'EN':'中文'}</button><button className="public-mode" type="button" onClick={()=>setThemeMode(dark?'light':'dark')} aria-label={language==='en'?(dark?'Light mode':'Dark mode'):(dark?'浅色模式':'深色模式')}>{dark?<SunOutlined/>:<MoonOutlined/>}</button><a className="public-sign-in" href={base+(signingIn?'welcome.html':'sign-in.html')}>{signingIn?t.back:t.signIn} <ArrowRightOutlined/></a></div></header>
  {signingIn?<section className="public-auth-wrap">
   <div className="public-auth-story">
    <h1>{t.titleA}<br/><span>{t.titleB}</span></h1>
    <p>{t.intro}</p>
    <div className="public-auth-flow" aria-hidden="true">
     <span><ApiOutlined/>{t.model}</span><i/><span><BookOutlined/>{t.knowledge}</span><i/><span><DeploymentUnitOutlined/>{t.agents}</span>
    </div>
   </div>
   <div className="public-auth-card"><AuthCard language={language} onEnter={onEnter} reason={reason}/>{themeStorageError&&<p role="alert">{label(themeStorageError)}</p>}</div>
  </section>:<>
   <section className="public-hero"><div className="public-hero-copy"><span className="public-kicker"><span className="public-kicker-dot"/>{brand.name} · {t.eyebrow}</span><h1>{t.titleA}<br/><span>{t.titleB}</span></h1><p>{t.intro}</p><div className="public-hero-actions"><a className="public-primary" href={base+'web/index.html#/w/demo/home'} onClick={()=>{
     const auth=getAuth();
     if(!auth.readSession())auth.startDemo();
    }}>{t.demo}<ArrowRightOutlined/></a><a className="public-secondary" href="#features">{t.explore}</a></div><div className="public-proof"><span><span className="public-proof-dot"/>{t.publicTag}</span><span>Web / Desktop / Tablet / Mobile</span></div></div><div className="public-hero-visual" id="experience"><div className="public-preview"><div className="public-preview-head"><span><i/><i/><i/></span><strong>{t.live}</strong><span>● ● ●</span></div><div className="public-preview-body"><aside><div className="public-preview-logo"><BrandLogo logo={brand.logo}/></div>{[<ThunderboltOutlined/>,<ApiOutlined/>,<BookOutlined/>,<DeploymentUnitOutlined/>].map((icon,index)=><span key={index} className={index===1?'active':''}>{icon}</span>)}</aside><div className="public-preview-content"><small>OVERVIEW / {brand.name}</small><h3>{t.visualTitle}</h3><p>{t.visualSub}</p><div className="public-mini-grid">{[[t.model,<ApiOutlined/>],[t.knowledge,<BookOutlined/>],[t.agents,<DeploymentUnitOutlined/>],[t.tools,<ThunderboltOutlined/>]].map(([label,icon],index)=><div key={index}><span>{icon}</span><strong>{label}</strong><i/></div>)}</div><div className="public-mini-flow"><span/><span/><span/><span/></div><small>{t.small}</small></div></div></div></div></section>
   <section className="public-features" id="features"><div className="public-section-heading"><h2>{t.visualTitle}</h2><p>{t.visualSub}</p></div><div className="public-feature-grid"><article><ApiOutlined/><h3>{t.feature1}</h3><p>{t.feature1Text}</p></article><article><BookOutlined/><h3>{t.feature2}</h3><p>{t.feature2Text}</p></article><article><ThunderboltOutlined/><h3>{t.feature3}</h3><p>{t.feature3Text}</p></article></div></section>
  </>}
  <footer className="public-footer"><strong>{brand.name}</strong><span>{subtitle}</span><span>© 2026 {brand.name}</span></footer>
 </main>;
}
