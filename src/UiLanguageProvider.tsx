import {createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useState, type ReactNode} from 'react';
import {ConfigProvider} from 'antd';
import enUS from 'antd/locale/en_US';
import zhCN from 'antd/locale/zh_CN';
import dayjs from 'dayjs';
import 'dayjs/locale/zh-cn';
import {readLanguagePreference, resolveUiLanguage, translateUi, UI_LANGUAGE_KEY, writeUiLanguage, type LanguagePreference, type UiLanguage} from './ui_language';

type LanguageContext = {
 preference: LanguagePreference;
 language: UiLanguage;
 setPreference: (value: LanguagePreference) => void;
 t: (message: string, ...args: unknown[]) => string;
};

const Context = createContext<LanguageContext | null>(null);

function currentPreference():LanguagePreference {
 try { return readLanguagePreference(window.localStorage); }
 catch { return '系统默认'; }
}

/** 公开页、管理端和对比页共用偏好。只有主动选择才写入，跟随系统时不固化当前语言。 */
export function UiLanguageProvider({children}:{children:ReactNode}) {
 const [preference,select]=useState(currentPreference);
 const [browser,setBrowser]=useState(()=>navigator.language);
 const language=resolveUiLanguage(preference,browser);
 const setPreference=useCallback((value:LanguagePreference)=>{
  select(value);
  try { writeUiLanguage(window.localStorage,value); }
  catch { /* 浏览器禁用本地存储时仍可在当前页面切换。 */ }
 },[]);
 useEffect(()=>{
  const onStorage=(e:StorageEvent)=>{
   if(e.key===UI_LANGUAGE_KEY||e.key===null)select(currentPreference());
  };
  const onLanguage=()=>setBrowser(navigator.language);
  window.addEventListener('storage',onStorage);
  window.addEventListener('languagechange',onLanguage);
  return ()=>{
   window.removeEventListener('storage',onStorage);
   window.removeEventListener('languagechange',onLanguage);
  };
 },[]);
 useLayoutEffect(()=>{
  document.documentElement.lang=language;
  dayjs.locale(language==='en'?'en':'zh-cn');
 },[language]);
 const t=useCallback((message:string,...args:unknown[])=>translateUi(message,language,...args),[language]);
 const value=useMemo(()=>({preference,language,setPreference,t}),[preference,language,setPreference,t]);
 return <Context.Provider value={value}>
  <ConfigProvider locale={language==='en'?enUS:zhCN}>{children}</ConfigProvider>
 </Context.Provider>;
}

export function useUiLanguage() {
 const value=useContext(Context);
 if(!value)throw Error('Missing UiLanguageProvider');
 return value;
}
