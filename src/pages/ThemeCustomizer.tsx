import {useUiLanguage} from '../UiLanguageProvider';
import {useState} from 'react';
import {codeFontOptions,codeFontFamily,themeFontFamily,themeFontOptions,themeFontGroups} from '../theme_fonts';
import {themeColorTargets,editThemeTargetColor,resetThemeBorderColor,type ThemeColorTargetKey} from '../theme_color_targets';
import type {CSSProperties} from 'react';
import {themeQuickOptions,themeQuickValue,setThemeQuickOption,resetThemeQuickOptions,type ThemeQuickKey} from '../theme_customization';
import {Alert,Button,Card,ConfigProvider,Input,Radio,Segmented,Select,Switch,Tag,theme} from 'antd';
import {CheckOutlined,ReloadOutlined} from '@ant-design/icons';
import {systemThemeConfig,themePanelBorder} from '../antd_theme';
import {randomizeInterfaceTheme,interfaceThemeChoices} from '../theme_palette_rules';
import {type SystemThemeCustom,type SystemThemeSettings,type SystemThemeMode,type SystemThemeColors} from '../system_theme';
import {classifyColorFamily} from '../color_family';
import {resolveCharacterColor} from '../character_colors';
import {CharacterPalette} from './CharacterPalette';
import {ThemeThumbnail} from './ThemeThumbnail';

type Props={t:(value:string)=>string;custom:SystemThemeCustom;settings:SystemThemeSettings;previewSettings:SystemThemeSettings;previewMode:'light'|'dark';mode:'light'|'dark';colors:SystemThemeColors;device:'desktop'|'tablet'|'mobile';live:boolean;initialPalette:string;error:string;onLive:(live:boolean)=>void;onMode:(mode:SystemThemeMode)=>void;onChange:(custom:SystemThemeCustom)=>void};
/** 面向用户的选配流程：一色成套，保留旧配置直到明确重新选择。 */
export function ThemeCustomizer(p:Props){
 const {t:ui}=useUiLanguage();
 const [target,setTarget]=useState<ThemeColorTargetKey>('primary');
 const targetLabel=themeColorTargets.find(t=>t.value===target)!.label;
 const border=p.custom.appearance?.colors?.[p.mode]?.border;
 const values={...p.custom,border:themePanelBorder(p.colors,border)};
 const choose=(color:string)=>p.onChange(editThemeTargetColor(p.custom,target,color,p.mode));
 const paletteTitle=target==='border'?`选择${p.mode==='dark'?'深色':'浅色'}模式边框色`:`选择${targetLabel}`;
 const colorOptions=themeColorTargets.map(({value,label})=>({
  value,label:<span className="theme-color-target-content">
   <span>{p.t(label)}</span>
   <span><i style={{background:values[value]}}/><code>{value==='border'&&!border?p.t('自动'):values[value].toUpperCase()}</code></span>
  </span>
 }));
 return <><div className="theme-editor-toolbar"><Segmented size="medium" aria-label={ui("定制颜色模式")} value={p.settings.mode} onChange={v=>p.onMode(v as SystemThemeMode)} options={[{value:'light',label:ui('浅色')},{value:'dark',label:ui('深色')},{value:'system',label:ui('跟随系统')}]}/><label><Switch aria-label={ui("抽屉实时预览")} size="small" checked={p.live} onChange={p.onLive}/>{ui("实时预览")}</label></div>
 <div className="theme-custom-layout theme-choice-layout"><aside className="theme-custom-settings theme-choice-settings">
  <ThemeThumbnail colors={p.colors}/>
  <ThemeQuickSettings custom={p.custom} onChange={p.onChange}/>
  <section className="theme-choice-preview" aria-label={ui("主题效果预览")}><div className="theme-editor-preview-heading"><strong>{ui("效果预览")}</strong><span>{p.live?ui('实时更新'):ui('预览已暂停')}</span></div><ConfigProvider theme={{...systemThemeConfig(p.previewSettings,p.previewMode,p.device),inherit:false}}><ThemePreview shadow={p.previewSettings.preset_id==='custom'&&!!p.previewSettings.custom?.appearance?.shadow&&!['none','default'].includes(p.previewSettings.custom.appearance.shadow)}/></ConfigProvider></section>
  {p.error&&<Alert type="error" title={p.error} showIcon/>}
 </aside><div className="theme-custom-colors"><label className="theme-name-field">{ui("主题名称")}<Input size="medium" aria-label={ui("自定义主题名称")} value={p.custom.name} maxLength={30} onChange={e=>p.onChange({...p.custom,name:e.target.value})}/></label><section className="theme-color-choices" data-device={p.device} aria-label={ui("独立配色")}><div className="theme-palette-columns"><section className="theme-sidebar-panel" aria-label={ui("侧栏样式分组")}><div className="theme-palette-panel-heading"><strong>{ui("侧栏样式")}</strong></div><Radio.Group size="medium" className="theme-sidebar-options" aria-label={ui("侧栏样式")} value={p.custom.sidebar_style} onChange={e=>{const next={...p.custom,sidebar_style:e.target.value};delete next.ui_reference;p.onChange(next);}} optionType="button" options={[{value:'light',label:ui('清浅')},{value:'tinted',label:ui('柔和')},{value:'dark',label:ui('深色')}]}/></section>
   <section className="theme-color-panel" aria-label={ui("配色分组")}>
    <div className="theme-palette-panel-heading"><strong>{p.t('配色')}</strong>
     {target==='border'?<Button type="text" size="small" icon={<ReloadOutlined/>} disabled={!border}
      onClick={()=>p.onChange(resetThemeBorderColor(p.custom,p.mode))}>{p.t('恢复自动边框')}</Button>:
     <Button type="text" size="small" icon={<ReloadOutlined/>} disabled={!interfaceThemeChoices(classifyColorFamily(p.custom.primary)).some(r=>r.id!==p.custom.ui_reference)} title={ui("选择本色系完整界面配方；未收录的色系不使用随机三色凑数")} onClick={()=>{const next=randomizeInterfaceTheme(p.custom);if(next)p.onChange(next);}}>{p.t('自动搭配')}</Button>}
    </div>
    <Radio.Group size="medium" className="theme-color-targets" aria-label={p.t('配色目标')} value={target}
     optionType="button" options={colorOptions} onChange={e=>setTarget(e.target.value)}/>
   </section>
  </div></section>
  <CharacterPalette usage="theme" title={p.t(paletteTitle)} initialPalette={p.initialPalette} themeTarget={target}
   value={values[target]} onChange={id=>choose(resolveCharacterColor(id)[2])}/>
 </div></div></>;
}
/** 五种快捷外观统一点选，恢复不影响右侧配色与侧栏样式。 */
function ThemeQuickSettings({custom,onChange}:{custom:SystemThemeCustom;onChange:(custom:SystemThemeCustom)=>void}){
 const {t:ui}=useUiLanguage();
 return <section className="theme-quick-settings" aria-label={ui("主题外观快捷设置")}><div><strong>{ui("快捷设置")}</strong><Button type="text" size="small" icon={<ReloadOutlined/>} onClick={()=>onChange(resetThemeQuickOptions(custom))}>{ui("恢复")}</Button></div>{(['font_family','code_font_family','font_size','density','border_radius','shadow'] as ThemeQuickKey[]).map(key=><div className="theme-quick-row" key={key}><span>{ui(themeQuickOptions[key].label)}</span>{(key==='font_family'||key==='code_font_family')?<Select<string,import('antd/es/select').DefaultOptionType> size="medium" className="theme-font-select" aria-label={key==='font_family'?ui('主题字体'):ui('主题代码字体')} value={String(themeQuickValue(custom,key))} onChange={value=>onChange(setThemeQuickOption(custom,key,value))} showSearch optionFilterProp="searchText" popupMatchSelectWidth={280} listHeight={320} options={key==='code_font_family'?codeFontOptions.map(f=>({value:f.value,label:ui(f.label),searchText:f.label})):themeFontGroups.map(group=>({label:group,options:themeFontOptions.filter(f=>f.group===group).map(f=>({value:f.value,searchText:f.label,label:<span style={{fontFamily:themeQuickValue(custom,key)===f.value?f.family:undefined}}>{ui(f.label)}</span>}))}))}/>:<Radio.Group size="medium" aria-label={ui("主题{0}",themeQuickOptions[key].label)} optionType="button" value={themeQuickValue(custom,key)} onChange={e=>onChange(setThemeQuickOption(custom,key,e.target.value))} options={[...themeQuickOptions[key].options]}/>}</div>)}<p className="theme-font-note" style={{fontFamily:themeFontFamily(custom.appearance?.font_family)}}>{ui("示例 Sample 字体 Font — Aa Gg Oo 0123")}</p><code className="theme-font-note" style={{fontFamily:codeFontFamily(custom.appearance?.code_font_family)}}>{"const msg = 'Hello'; // 0O1l"}</code><p className="theme-font-note">{ui("使用统一网页字库，按需加载。")} <a href="./fonts/NOTICE.html" target="_blank" rel="noreferrer">{ui("来源与授权")}</a></p></section>;
}
/** 左栏中用真实组件预览成套效果，无须填写测试表单。 */
function ThemePreview({shadow}:{shadow:boolean}){
 const {t:ui}=useUiLanguage();
 const {token}=theme.useToken();
 return <div className="theme-choice-sample" style={{fontFamily:token.fontFamily,background:token.colorBgLayout,color:token.colorText,borderRadius:token.borderRadius,padding:8,'--sample-font':token.fontSize+'px','--sample-small-font':Math.max(10,token.fontSize-2)+'px','--sample-row-font':Math.max(10,token.fontSize-1)+'px','--sample-gap':token.paddingSM+'px','--sample-row-padding':Math.round(token.paddingSM*.7)+'px'} as CSSProperties}><Card size="small" title={ui("你的控制中心")} extra={<Tag color="success">{ui("就绪")}</Tag>} style={{borderColor:'var(--panel-border)',borderRadius:token.borderRadiusLG,boxShadow:shadow?token.boxShadowTertiary:'none'}} styles={{body:{padding:Math.round(token.paddingLG*.6)}}}>
  <strong className="theme-choice-sample-title">{ui("连接你的智能伙伴")}</strong><p aria-label={ui("字体效果示例")} style={{color:token.colorTextSecondary}}>{ui("智能体、知识与工具 · Aa 123")}</p>
  <code style={{fontFamily:token.fontFamilyCode,fontSize:token.fontSize}}>{"const msg = 'Hello'; // 0O1l"}</code><div className="theme-choice-sample-row"><span>{ui("知识助手")}</span><Tag color="success">{ui("在线")}</Tag></div><div className="theme-choice-sample-row"><span>{ui("研究助理")}</span><span style={{color:token.colorTextSecondary}}>{ui("待连接")}</span></div>
  <Button block type="primary" size="medium" icon={<CheckOutlined/>}>{ui("开始体验")}</Button>
 </Card></div>;
}
