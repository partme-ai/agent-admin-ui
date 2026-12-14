import {englishMessages} from './i18n/en.ts';

export type UiLanguage='zh-CN'|'en';
export const UI_LANGUAGE_KEY='agent-admin.ui-language.v1';
type LanguageStorage={getItem:(key:string)=>string|null;setItem:(key:string,value:string)=>void};

export function resolveUiLanguage(preference:string,browserLanguage='zh-CN'):UiLanguage{
 if(preference==='English'||preference==='en')return 'en';
 if(preference==='简体中文'||preference==='zh-CN')return 'zh-CN';
 return browserLanguage.toLowerCase().startsWith('en')?'en':'zh-CN';
}
export type LanguagePreference='系统默认'|'English'|'简体中文';

export function readLanguagePreference(storage:Pick<LanguageStorage,'getItem'>):LanguagePreference{
 try{
  const value=storage.getItem(UI_LANGUAGE_KEY);
  if(value==='en'||value==='English')return 'English';
  if(value==='zh-CN'||value==='简体中文')return '简体中文';
 }catch{ /* 隐私模式下依然可以使用当前浏览器语言。 */ }
 return '系统默认';
}
export function readUiLanguage(storage:Pick<LanguageStorage,'getItem'>,browserLanguage='zh-CN'):UiLanguage{
 return resolveUiLanguage(readLanguagePreference(storage),browserLanguage);
}
export function writeUiLanguage(storage:Pick<LanguageStorage,'setItem'>,language:UiLanguage|LanguagePreference):boolean{
 const saved=language==='系统默认'?'system':resolveUiLanguage(language);
 try{storage.setItem(UI_LANGUAGE_KEY,saved);return true;}catch{return false;}
}

/** 稳定的导航和公共界面词条；业务记录、模型名称和用户输入原样显示。 */
export function translateUi(value:string,language:UiLanguage,...args:unknown[]):string{
 const text=language==='en'?(Object.hasOwn(englishMessages,value)?englishMessages[value]:value):value;
 // 先选译文再插值，名称、ID、用户输入都不会再次作为词条解释。
 return args.length?text.replace(/\{(\d+)\}/g,(token,index)=>Number(index)<args.length?String(args[Number(index)]):token):text;
}
