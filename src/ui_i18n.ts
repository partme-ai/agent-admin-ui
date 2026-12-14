import {resolveUiLanguage,translateUi} from './ui_language.ts';

// 兼容原有非组件调用，统一使用控制台语言解析和词表。
export function isEnglish(preference:string,browserLanguage='zh-CN'):boolean{
 return resolveUiLanguage(preference,browserLanguage)==='en';
}

export function uiText(source:string,preference:string,browserLanguage=typeof navigator==='undefined'?'zh-CN':navigator.language):string{
 return translateUi(source,resolveUiLanguage(preference,browserLanguage));
}
