import {classifyColorFamily} from './color_family.ts';
import {matchSystemTheme,type SystemThemeCustom} from './system_theme.ts';
import {parseThemeAppearance,patchThemeColor} from './theme_customization.ts';
/** 配色目标共用同一个色库和选色器。边框沿用已有的分模式颜色字段。 */
export const themeColorTargets=[{value:'primary',label:'主色'},{value:'background',label:'页面底色'},{value:'sidebar',label:'侧栏基色'},{value:'border',label:'边框'}] as const;
export type ThemeColorTargetKey=typeof themeColorTargets[number]['value'];
/** 只取消当前模式的手动边框色，保留线型、宽度和另一模式的颜色。 */
export function resetThemeBorderColor(custom:SystemThemeCustom,mode:'light'|'dark'):SystemThemeCustom{
 if(!custom.appearance?.colors?.[mode]?.border)return custom;
 const next=structuredClone(custom);
 delete next.appearance?.colors?.[mode]?.border;
 const appearance=parseThemeAppearance(next.appearance);
 if(appearance)next.appearance=appearance;else delete next.appearance;
 return next;
}
/** 明确选底色只改对应字段；改主色时保留之前单独定制的底色。 */
export function editThemeTargetColor(custom:SystemThemeCustom,target:ThemeColorTargetKey,color:string,mode:'light'|'dark'='light'):SystemThemeCustom{
 if(!/^#[\da-f]{6}$/i.test(color))throw Error('请选择六位HEX颜色。');
 if(target==='border')return patchThemeColor(custom,target,color,mode);
 const manual={...custom};delete manual.ui_reference;
 if(target!=='primary')return {...manual,[target]:color};
 const previous=matchSystemTheme(custom,custom.primary),next=matchSystemTheme(custom,color);
 return {...next,...(custom.appearance?{appearance:custom.appearance}:{}),...(custom.palette_version?{palette_version:custom.palette_version,palette_family:classifyColorFamily(color)}:{}),
  background:custom.background.toLowerCase()===previous.background.toLowerCase()?next.background:custom.background,
  sidebar:custom.sidebar.toLowerCase()===previous.sidebar.toLowerCase()?next.sidebar:custom.sidebar
 };
}
