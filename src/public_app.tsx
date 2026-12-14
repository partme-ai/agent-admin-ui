import 'antd/dist/reset.css';
import {createRoot} from 'react-dom/client';
import {UiLanguageProvider,useUiLanguage} from './UiLanguageProvider';
import {SystemThemeProvider} from './system_theme_provider';
import {useSystemBrand} from './useSystemBrand';
import {safeReturnTarget} from './auth';
import {PublicSite} from './PublicSite';

function PublicApp(){
 const signingIn=location.pathname.endsWith('/sign-in.html');
 const {t}=useUiLanguage();
 const {branding}=useSystemBrand(signingIn?t('欢迎回来'):'');
 const query=new URLSearchParams(location.search);
 const target=safeReturnTarget(query.get('return'));
 return <PublicSite brand={branding} signingIn={signingIn} reason={query.get('reason')}
  onEnter={()=>location.assign('./'+target)}/>;
}

createRoot(document.getElementById('root')!).render(
 <UiLanguageProvider><SystemThemeProvider><PublicApp/></SystemThemeProvider></UiLanguageProvider>
);
