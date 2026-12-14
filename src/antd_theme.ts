import {theme,type ThemeConfig,type GlobalToken,type MappingAlgorithm} from 'antd';
import {buildSystemTheme,systemThemeAppearance,systemThemes,contrastRatio,mixThemeColor,systemThemeVariables,type SystemThemeSettings,type SystemThemeColors} from './system_theme.ts';

import {codeFontFamily,themeFontFamily} from './theme_fonts.ts';
import type {ThemeAppearance} from './theme_customization.ts';

type Device='desktop'|'tablet'|'mobile';
/** 已有明暗成套配方的主色不再被深色算法二次压暗，派生悬停层级仍由antd负责。 */
const preserveReferencePrimary:MappingAlgorithm=(seed,map)=>({...map!,colorPrimary:seed.colorPrimary,colorInfo:seed.colorInfo});

/** 传统色只定义配色意图；组件梯度、尺寸和交互状态由 antd 算法派生。 */
export function systemThemeConfig(settings:SystemThemeSettings,mode:'light'|'dark',device:Device,reduceMotion=false):ThemeConfig{
 const c=buildSystemTheme(settings,mode),touch=device!=='desktop',a=systemThemeAppearance(settings);
 const reference=settings.preset_id==='custom'?settings.custom?.ui_reference:systemThemes.find(t=>t.id===settings.preset_id)?.palette?.ui_reference;
 const density=a?.density||'compact',font=a?.font_size??13;
 const control=touch?(density==='spacious'?44:density==='comfortable'?42:40):(density==='spacious'?36:density==='comfortable'?32:28);
 const base=mode==='dark'?theme.darkAlgorithm:theme.defaultAlgorithm;
 const algorithm:MappingAlgorithm[]=[base];
 if(reference)algorithm.push(preserveReferencePrimary);
 // 普通控件与行内控件各用官方尺寸档位；只在主题层派生，页面不覆盖控件高度。
 const typography=theme.defaultAlgorithm({...theme.defaultSeed,fontSize:font});
 const inlineHeight=Math.max(touch?36:24,Math.ceil(Math.round(typography.lineHeight*typography.fontSize)+(a?.border_width??1)*2));
 const regularHeight=Math.max(touch?((device==='mobile'?44:40)+(density==='spacious'?4:density==='comfortable'?2:0)):(density==='spacious'?32:density==='comfortable'?30:28),inlineHeight+4);
 const panelPadding=density==='spacious'?20:density==='comfortable'?16:12;
 const tablePadding=density==='spacious'?10:density==='comfortable'?8:6;

 const colors=a?.colors?.[mode],radius=a?.border_radius??7,largeRadius=radius===0?0:Math.min(24,radius+5);
 const textOverrides=colors?{...(colors.text?{colorText:readableText(colors.text,c.surface)}:{}),...(colors.heading?{colorTextHeading:readableText(colors.heading,c.surface)}:{}),...(colors.secondary?{colorTextSecondary:readableText(colors.secondary,c.surface),colorTextDescription:readableText(colors.secondary,c.surface),colorTextPlaceholder:readableText(colors.secondary,c.surface)}:{}),...(colors.border?{colorBorder:colors.border,colorBorderSecondary:colors.border}:{})}:{};
 // 单色配方把亮主色留给操作和读数。用户指定的正文与辅助色仍优先。
 const mono=c.text.toLowerCase()===c.primary.toLowerCase();
 const body=mono?readableText(mixThemeColor(c.text,mode==='dark'?'#f1f4f6':'#1b2127',.84),c.surface):c.text;
 const muted=mono?readableText(mixThemeColor(c.muted,body,.48),c.surface):c.muted;
 const shadow=a?.shadow&&a.shadow!=='default'?shadowValue(a.shadow,mode):undefined;
 return {algorithm,token:{
  colorPrimary:c.primary,colorInfo:c.primary,colorTextLightSolid:c.primaryText,
  colorBgLayout:c.bg,colorBgContainer:c.surface,colorBgElevated:c.surface,colorText:body,colorTextSecondary:muted,colorTextPlaceholder:muted,colorBorder:c.line,
  ...(reference?{colorPrimaryBg:c.soft,colorFillAlter:c.surface2,colorBorderSecondary:c.line}:{}),
  colorSuccess:'#36805c',colorWarning:'#a76b13',colorError:'#c63838',
  fontFamily:themeFontFamily(a?.font_family),fontFamilyCode:codeFontFamily(a?.code_font_family),fontSize:font,borderRadius:radius,borderRadiusLG:largeRadius,controlHeight:regularHeight,controlHeightSM:inlineHeight,controlHeightLG:Math.max(36,regularHeight+8),motion:!reduceMotion,
  ...textOverrides,...(a?.border_width!==undefined?{lineWidth:a.border_width,...(a.border_width===0?{lineWidthFocus:2,controlOutlineWidth:2}:{})}:{}),...(a?.border_style?{lineType:a.border_style}:{}),...(shadow!==undefined?{boxShadow:shadow,boxShadowSecondary:shadow,boxShadowTertiary:shadow}:{})
 },components:{
  Menu:{fontSize:font+1,itemHeight:touch?Math.max(40,control):control+6,itemBorderRadius:radius,itemMarginBlock:2,itemMarginInline:0,itemPaddingInline:9,groupTitleFontSize:10,groupTitleLineHeight:'18px',iconSize:15,collapsedWidth:64},
  Button:{defaultShadow:'none',primaryShadow:'none'},
  // 焦点沿控件原边框表达，不在外面再叠加一圈阴影。
  Input:{activeBorderColor:c.primary,activeShadow:'none',errorActiveShadow:'none',warningActiveShadow:'none'},
  InputNumber:{activeBorderColor:c.primary,activeShadow:'none',errorActiveShadow:'none',warningActiveShadow:'none'},
  Select:{activeBorderColor:c.primary,activeOutlineColor:'transparent',controlOutlineWidth:0},
  Table:{headerBorderRadius:radius,cellPaddingBlockSM:tablePadding},
  Card:{borderRadiusLG:largeRadius,bodyPaddingSM:panelPadding},
  Form:{itemMarginBottom:panelPadding},
  Modal:{borderRadiusLG:largeRadius}
 }};
}
/** 只调整屏幕实际文字的可读性，持久化仍保留用户选择的原始HEX。 */
function readableText(color:string,bg:string):string{
 if(contrastRatio(color,bg)>=4.5)return color;
 const end=contrastRatio('#000000',bg)>contrastRatio('#ffffff',bg)?'#000000':'#ffffff';
 for(let i=1;i<=100;i++){const value=mixThemeColor(color,end,i/100);if(contrastRatio(value,bg)>=4.5)return value;}return end;
}
function shadowValue(value:Exclude<NonNullable<ThemeAppearance['shadow']>,'default'>,mode:'light'|'dark'):string{
 if(value==='none')return 'none';const rgb=mode==='dark'?'0, 0, 0':'15, 23, 42';
 return value==='soft'?`0 2px 8px rgba(${rgb}, 0.08)`:value==='standard'?`0 4px 16px rgba(${rgb}, 0.14)`:`0 8px 28px rgba(${rgb}, 0.24)`;
}
/** 使用实际全局 Token 映射自有壳和主题预览，避免两套全局色值并存。 */
export function colorsFromToken(t:GlobalToken,palette:SystemThemeColors):SystemThemeColors{
 return {...palette,bg:t.colorBgLayout,surface:t.colorBgContainer,surface2:t.colorFillAlter,text:t.colorText,muted:t.colorTextSecondary,line:t.colorBorder,soft:t.colorPrimaryBg,primary:t.colorPrimary,primaryText:t.colorTextLightSolid,topbar:t.colorBgLayout};
}
export function resolveThemeColors(settings:SystemThemeSettings,mode:'light'|'dark',device:Device):SystemThemeColors{
 return colorsFromToken(theme.getDesignToken(systemThemeConfig(settings,mode,device)),buildSystemTheme(settings,mode));
}
export function sidebarIsDark(c:SystemThemeColors):boolean{return contrastRatio('#ffffff',c.sidebar)>contrastRatio('#111111',c.sidebar);}
/** 侧栏可深于正文；触控抽屉使用内容区主题，不继承深色侧栏的文字色。 */
export function navigationThemeConfig(c:SystemThemeColors,mode:'light'|'dark',device:Device,region:'sidebar'|'drawer',appearance?:ThemeAppearance):ThemeConfig{
 const density=appearance?.density||'compact',font=appearance?.font_size||13,control=device==='desktop'?(density==='spacious'?36:density==='comfortable'?32:28):(density==='spacious'?44:density==='comfortable'?42:40);
 const sidebar=region==='sidebar',dark=sidebar?sidebarIsDark(c):mode==='dark';
 const bg=sidebar?c.sidebar:c.surface,ink=sidebar?c.sidebarInk:c.text;
 const t=theme.getDesignToken({algorithm:dark?theme.darkAlgorithm:theme.defaultAlgorithm,token:{colorPrimary:c.primary,colorBgContainer:bg,colorText:ink,colorTextSecondary:ink}});
 const selectedBg=sidebar?c.sidebarSelected:t.colorPrimaryBg;
 const hoverBg = sidebar ? t.colorFillQuaternary : t.colorFillSecondary;
 const selectedBase=sidebar?c.sidebarSelectedInk||ink:ink;
 const selectedInk=contrastRatio(selectedBase,selectedBg)>=4.5?selectedBase:contrastRatio('#ffffff',selectedBg)>contrastRatio('#000000',selectedBg)?'#ffffff':'#000000';
 // 选中态沿用本区域可读文字，避免将浅页面文字误用到深侧栏。
 return {components:{Menu:{fontSize:font+1,
  colorBgContainer:bg,colorText:ink,colorTextSecondary:ink,
  itemBg:bg,itemColor:ink,itemHoverBg:hoverBg,itemHoverColor:ink,itemActiveBg:selectedBg,itemSelectedBg:selectedBg,itemSelectedColor:selectedInk,itemDisabledColor:t.colorTextDisabled,
  subMenuItemBg:sidebar?'transparent':bg,subMenuItemSelectedColor:ink,groupTitleColor:ink,
  darkItemBg:bg,darkItemColor:ink,darkItemHoverBg:hoverBg,darkItemHoverColor:ink,darkItemSelectedBg:selectedBg,darkItemSelectedColor:selectedInk,darkItemDisabledColor:t.colorTextDisabled,darkSubMenuItemBg:sidebar?'transparent':bg,darkGroupTitleColor:ink,darkPopupBg:bg,
  itemHeight:device==='desktop'?control+6:control,itemBorderRadius:appearance?.border_radius??7,itemMarginBlock:2,itemMarginInline:0,itemPaddingInline:9,groupTitleFontSize:10,groupTitleLineHeight:'18px',iconSize:device==='tablet'&&sidebar?17:15,iconMarginInlineEnd:8,collapsedIconSize:24,collapsedWidth:40
 }}};
}
/** 手动边框优先。自动边框按主题线色与主色混合，预览和实际面板使用同一个值。 */
export function themePanelBorder(colors:SystemThemeColors,override?:string):string{
 return override??mixThemeColor(colors.line,colors.primary,.26);
}
/** 旧 CSS 变量仅作为 Token 的适配出口，不接触机器人资产或持久化。 */
export function themeVariablesFromToken(t:GlobalToken,palette:SystemThemeColors,appearance?:ThemeAppearance,mode:'light'|'dark'='light'):Record<string,string>{
 const colors=colorsFromToken(t,palette);
 return {...systemThemeVariables(colors),
  '--panel-border':themePanelBorder(colors,appearance?.colors?.[mode]?.border),'--highlight':t.colorWhite,'--shade':t.colorBgMask,
  '--surface-2':t.colorFillAlter,'--soft':t.colorPrimaryBg,'--on-soft':readableText(t.colorPrimary,t.colorPrimaryBg),'--focus':t.colorPrimaryBorder,'--border-hover':t.colorPrimaryHover,
  '--text-disabled':t.colorTextDisabled,'--line-secondary':t.colorBorderSecondary,'--popup-surface':t.colorBgElevated,
  '--status-success':t.colorSuccess,'--status-warning':t.colorWarning,'--status-error':t.colorError,
  '--console-font-family':t.fontFamily,'--console-code-font-family':t.fontFamilyCode,'--console-font-size':t.fontSize+'px','--console-line-height':String(appearance?.line_height??t.lineHeight),'--console-radius':t.borderRadius+'px','--console-card-radius':t.borderRadiusLG+'px','--console-line-width':t.lineWidth+'px','--console-line-style':t.lineType,'--console-card-padding':t.paddingLG+'px','--console-table-padding':t.paddingSM+'px','--console-card-shadow':t.boxShadowTertiary,'--heading':t.colorTextHeading,
  '--sidebar-divider':'color-mix(in srgb, var(--sidebar-ink) 12%, transparent)','--console-control-height':t.controlHeight+'px','--console-control-height-sm':t.controlHeightSM+'px',
  '--motion-feedback':t.motion?t.motionDurationFast:'0s','--motion-enter':t.motion?t.motionDurationMid:'0s','--motion-reveal':t.motion?t.motionDurationSlow:'0s',
  '--motion-ease-out':t.motionEaseOut,'--motion-ease-in-out':t.motionEaseInOut,
  '--sidebar-motion':t.motion?t.motionDurationMid:'0s','--sidebar-ease':t.motionEaseInOut
 };
}
