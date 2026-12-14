/** 风格只决定材质和图形语言，主题和布局独立保存。 */
export const consoleStyles=[
 {id:'minimal',label:'经典多彩',scene:'outline',chart:'curve'},
 {id:'frosted',label:'磨砂玻璃',scene:'landscape',chart:'curve'},
 {id:'tech',label:'数字矩阵',scene:'radar',chart:'bars'}
] as const;
export type ConsoleScene=typeof consoleStyles[number]['scene'];
export type ConsoleStyle=typeof consoleStyles[number]['id'];
export const defaultConsoleStyle:ConsoleStyle='minimal';

export function resolveConsoleStyle(value:unknown=defaultConsoleStyle){
 // 兼容 Agent Admin UI 早期草稿，选择器和持久化始终使用正式标识。
 const id=value==='glass'?'frosted':value==='geek'?'tech':value;
 const definition=consoleStyles.find(option=>option.id===id);
 if(!definition)throw Error('界面风格不受支持。');
 return definition;
}
