import {colorFamilies,type ColorFamily} from '../color_family';
import {themeFilterFamily,type ThemeFilterTarget} from '../theme_classification';
import {ThemeStylePicker} from './ThemeStylePicker';
import {ThemeThumbnail} from './ThemeThumbnail';
import {ThemeCustomizer} from './ThemeCustomizer';
import {defaultThemeCustom} from '../theme_customization';
import {resolveThemeColors} from '../antd_theme';
import {useEffect,useMemo,useRef,useState} from 'react';
import {Alert,Button,Drawer,Empty,Pagination,Radio,Segmented,Switch} from 'antd';
import {CheckOutlined,EditOutlined,PlusOutlined,ReloadOutlined} from '@ant-design/icons';
import {useConsole} from '../context';
import {PageHeader} from '../components';
import {defaultSystemTheme,parseSystemTheme,resolveSystemMode,systemThemeName,systemThemes,interfaceSystemThemes,recommendedSystemThemes,classicSystemTheme,systemThemeAppearance,themeAnchor,type SystemThemeMode,type SystemThemeSettings} from '../system_theme';
import {characterPalettes} from '../character_palettes';
import {useUiLanguage} from '../UiLanguageProvider';
import {selectQuickTheme} from '../theme_quick_settings';
import './theme_center.css';

const copy=(value:SystemThemeSettings)=>parseSystemTheme(JSON.stringify(value));
export function ThemeCenter(){
 const c=useConsole(),[draft,setDraft]=useState(()=>copy(c.savedSystemTheme)),[live,setLive]=useState(true),[customOpen,setCustomOpen]=useState(false),[error,setError]=useState(''),[colorLibrary,setColorLibrary]=useState('all'),[family,setFamily]=useState<ColorFamily|'all'>('all'),[collection,setCollection]=useState<'interface'|'previous'>('interface'),[filterTarget,setFilterTarget]=useState<ThemeFilterTarget>('primary');
 const {t:tr}=useUiLanguage();
 const beforeCustomize=useRef<SystemThemeSettings|null>(null);
 const clear=c.clearSystemThemePreview,preview=c.previewSystemTheme;
 useEffect(()=>()=>clear(),[clear]);
 useEffect(()=>{setDraft(copy(c.savedSystemTheme));},[c.savedSystemTheme]);
 useEffect(()=>{if(live)preview(draft.custom&&!draft.custom.name.trim()?{...draft,custom:{...draft.custom,name:'我的主题'}}:draft);else clear();},[draft,live,preview,clear]);
 const [page,setPage]=useState(1);
 const dirty=JSON.stringify(draft)!==JSON.stringify(c.savedSystemTheme),mode=resolveSystemMode(draft.mode,c.systemDark),colors=resolveThemeColors(draft,mode,c.device);
 const catalog=useMemo(()=>[...recommendedSystemThemes.filter(t=>t.id==='jilan'),classicSystemTheme,...(collection==='interface'?interfaceSystemThemes:recommendedSystemThemes).filter(t=>t.id!=='jilan')].map(theme=>({theme,colors:resolveThemeColors({...defaultSystemTheme(),preset_id:theme.id},mode,c.device)})),[mode,c.device,collection]);
 const familyCounts=Object.fromEntries(colorFamilies.map(f=>[f.id,catalog.filter(t=>themeFilterFamily(t.colors,filterTarget)===f.id).length]));
 const choices=catalog.filter(t=>family==='all'||themeFilterFamily(t.colors,filterTarget)===family).map(t=>t.theme);
 if(!catalog.some(t=>t.theme.id===draft.preset_id)&&draft.preset_id!=='custom'){const legacy=systemThemes.find(t=>t.id===draft.preset_id);if(legacy&&(family==='all'||themeFilterFamily(colors,filterTarget)===family))choices.unshift(legacy);}
 const pageSize=12,visibleChoices=choices.slice((page-1)*pageSize,page*pageSize);
 useEffect(()=>{setPage(1);},[mode]);
 function select(id:string){c.transitionSystemTheme(()=>{setDraft(d=>selectQuickTheme(d,id));setError('');},id!==draft.preset_id);}
 function changeMode(mode:SystemThemeMode){c.transitionSystemTheme(()=>setDraft(d=>({...d,mode})),mode!==draft.mode);}
 function restore(){c.transitionSystemTheme(()=>setDraft({...defaultSystemTheme(),mode:draft.mode}));}
 function cancel(){c.transitionSystemTheme(()=>{setDraft(copy(c.savedSystemTheme));clear();setError('');});}
 function apply(viewHome=false){const save=()=>{if(c.applySystemTheme(draft)){setError('');c.notify(tr('主题已应用，下次打开继续使用。'));if(viewHome)c.go('01');}};if(live)save();else c.transitionSystemTheme(save);}
 function customize(source:SystemThemeSettings){
  beforeCustomize.current=copy(draft);
  const custom=(source.preset_id==='custom'?source.custom:undefined)||systemThemes.find(t=>t.id===source.preset_id)?.palette||{name:'我的传统色主题',primary:themeAnchor(source),background:colors.bg,sidebar:themeAnchor(source),sidebar_style:systemThemes.find(t=>t.id===source.preset_id)?.sidebar_style||'dark'};
  setColorLibrary(characterPalettes.find(p=>p.colors.some(color=>color.hex.toLowerCase()===custom.primary.toLowerCase()))?.id||'all');
  const {quick_appearance,...settings}=source;
  const appearance=systemThemeAppearance(source);
  setDraft({...settings,preset_id:'custom',custom:{...custom,...(appearance?{appearance}:{})}});
  setError('');setCustomOpen(true);
 }
 function cancelCustom(){if(beforeCustomize.current)setDraft(beforeCustomize.current);setCustomOpen(false);setError('');}
 function finishCustom(){try{setDraft(copy(draft));setError('');setFamily('all');setPage(1);setCustomOpen(false);}catch(e){setError((e as Error).message);}}
 // 名称留空仍允许即时编辑；送入预览的配置由上次有效名称兜底，完成/应用时严格校验。
 const custom=draft.custom;
 return <div className="theme-center"><PageHeader title="系统主题" desc="独立选择界面风格和主题配色，应用后在本机保存。"/>
  {(error||c.themeStorageError||c.quickThemesError)&&<Alert className="theme-error" type="error" showIcon title={error||c.themeStorageError||c.quickThemesError} closable onClose={()=>setError('')}/>}
  <section className="theme-toolbar" aria-label={tr("主题显示设置")}><div><strong>{tr("颜色模式")}</strong><Segmented size="medium" aria-label={tr("主题颜色模式")} value={draft.mode} onChange={v=>changeMode(v as SystemThemeMode)} options={[{value:'light',label:tr('浅色')},{value:'dark',label:tr('深色')},{value:'system',label:tr('跟随系统')}]}/>{draft.mode==='system'&&<small role="status">{tr("系统当前为")}{c.systemDark?tr('深色'):tr('浅色')}</small>}</div><label className="theme-live"><Switch aria-label={tr("实时预览主题")} size="small" checked={live} onChange={setLive}/><span>{tr("实时预览")}</span></label></section>
  <section className="theme-style-row">
   <strong>{tr('风格')}</strong>
   <ThemeStylePicker value={draft.visual_style} t={tr} onChange={visual_style=>c.transitionSystemTheme(()=>setDraft(d=>({...d,visual_style})),live)}/>
   <Button type="link" onClick={()=>dirty?apply(true):c.go('01')}>{tr(dirty?'应用并查看工作台':'查看工作台')} →</Button>
  </section>
  <div className="theme-section-title"><div><strong>{tr("精选主题")}</strong><span>{tr("30 套界面参考配方 · 保留已有搭配")}</span></div><Button icon={<PlusOutlined/>} onClick={()=>customize(draft)}>{tr("自定义主题")}</Button></div>
  <Segmented size="medium" className="theme-filter-target" aria-label={tr("主题合集")} value={collection} onChange={v=>{setCollection(v as 'interface'|'previous');setFamily('all');setPage(1);}} options={[{value:'interface',label:tr('界面主题')},{value:'previous',label:tr('既有搭配')}]}/>
  <Segmented size="medium" className="theme-filter-target" aria-label={tr("色系筛选依据")} value={filterTarget} onChange={v=>{setFilterTarget(v as ThemeFilterTarget);setPage(1);}} options={[{value:'primary',label:tr('按主题色')},{value:'sidebar',label:tr('按侧栏色')}]}/>
  <Radio.Group size="medium" className="theme-family-tabs" aria-label={tr("内置主题色系")} value={family} onChange={e=>{setFamily(e.target.value);setPage(1);}} optionType="button" options={[{value:'all',label:tr("全部 {0}",catalog.length)},...colorFamilies.map(f=>({value:f.id,label:`${tr(f.name)} ${familyCounts[f.id]}`,disabled:familyCounts[f.id]===0}))]}/>
  <div className="theme-grid" role="group" aria-label={tr("系统主题风格")}>{visibleChoices.map(t=>{const value=selectQuickTheme(draft,t.id),v=resolveThemeColors(value,mode,c.device),selected=draft.preset_id===t.id;return <div key={t.id} data-theme-id={t.id} className={`theme-card ${selected?'is-selected':''}`}><button type="button" className="theme-card-select" aria-label={tr("选择主题 {0}",tr(t.name))}  aria-pressed={selected} onClick={()=>select(t.id)}><ThemeThumbnail colors={v}/><div className="theme-card-info"><div><strong>{tr(t.name)}{t.id===defaultSystemTheme().preset_id&&<small className="theme-default-badge">{tr("默认")}</small>}</strong><span>{tr(t.description)}</span></div><i className="theme-check">{selected&&<CheckOutlined/>}</i></div><div className="theme-card-palette" aria-hidden="true">{[v.anchor,v.sidebar,v.bg,v.surface,v.primary].map((hex,i)=><i key={i} style={{background:hex}}/>)}</div></button><label className="theme-quick-toggle">{tr('快捷设置')}<Switch size="small" aria-label={`${tr('快捷设置')} ${tr(t.name)}`} checked={c.quickThemeIds.includes(t.id)} onChange={enabled=>c.setQuickTheme(t.id,enabled)}/></label></div>;})}
   {choices.length===0&&<Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={tr("暂无匹配的内置主题")}/>}
   {custom&&(family==='all'||themeFilterFamily(resolveThemeColors(selectQuickTheme(draft,'custom'),mode,c.device),filterTarget)===family)&&<div className={`theme-card theme-custom-card ${draft.preset_id==='custom'?'is-selected':''}`}><button type="button" className="theme-custom-select" aria-label={tr("选择主题 {0}",custom.name||'我的主题')} aria-pressed={draft.preset_id==='custom'} onClick={()=>select('custom')}><ThemeThumbnail colors={resolveThemeColors(selectQuickTheme(draft,'custom'),mode,c.device)}/><div className="theme-card-info"><div><strong>{custom.name||tr('我的主题')}</strong><span>{tr("我的配色 ·")} {custom.primary.toUpperCase()}</span></div><i className="theme-check">{draft.preset_id==='custom'&&<CheckOutlined/>}</i></div></button><Button type="text" size="small" icon={<EditOutlined/>} onClick={()=>customize(selectQuickTheme(draft,'custom'))}>{tr("编辑自定义主题")}</Button><label className="theme-quick-toggle" title={!c.savedSystemTheme.custom?tr('应用主题后可加入快捷设置'):undefined}>{tr('快捷设置')}<Switch size="small" aria-label={tr('快捷设置 自定义主题')} disabled={!c.savedSystemTheme.custom} checked={c.quickThemeIds.includes('custom')} onChange={enabled=>c.setQuickTheme('custom',enabled)}/></label></div>}
  </div>
  <Pagination className="theme-catalog-pagination" aria-label={tr("主题搭配分页")} current={page} pageSize={pageSize} total={choices.length} showSizeChanger={false} size="small" showTotal={total=>`${tr(filterTarget==='primary'?'主题色':'侧栏色')} · ${tr(family==='all'?'全部':colorFamilies.find(f=>f.id===family)?.name||'')} · ${tr('{0} 套',total)}`} onChange={setPage}/>
  <div className="theme-apply-bar"><div><span className="theme-active-dot" style={{background:colors.primary}}/><div><strong>{systemThemeName(draft,tr)}</strong><small>{dirty?(live?tr('正在预览 · 尚未应用'):tr('尚未应用 · 预览已关闭')):tr('已应用')} · {draft.mode==='system'?tr('跟随系统'):mode==='dark'?tr('深色'):tr('浅色')}</small></div></div><div className="theme-actions"><Button size="medium" className="theme-restore" icon={<ReloadOutlined/>} onClick={restore}>{tr("恢复默认")}</Button><Button size="medium" disabled={!dirty} onClick={cancel}>{tr("取消预览")}</Button><Button size="medium" type="primary" disabled={!dirty} onClick={()=>apply()}>{tr("应用主题")}</Button></div></div>
  <p className="theme-scope-note">{tr("主题只影响控制台外观，已保存的智能体配置保持不变。")}</p>
  <Drawer className="theme-custom-drawer" title={tr("定制系统主题")} open={customOpen} onClose={cancelCustom} size={c.device==='desktop'?920:'100%'} destroyOnHidden footer={<div className="theme-drawer-footer"><Button size="medium" icon={<ReloadOutlined/>} onClick={()=>c.transitionSystemTheme(()=>{setDraft(d=>({...d,preset_id:'custom',custom:defaultThemeCustom(d.custom?.name||'我的传统色主题')}));setError('');})}>{tr("恢复默认")}</Button><div><Button size="medium" onClick={cancelCustom}>{tr("取消定制")}</Button><Button size="medium" type="primary" onClick={finishCustom}>{tr("完成定制")}</Button></div></div>}>
   {choices.length===0&&<Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={tr("暂无匹配的内置主题")}/>}
   {custom&&<ThemeCustomizer t={tr} custom={custom} settings={draft} previewSettings={live?draft:c.savedSystemTheme} previewMode={live?mode:resolveSystemMode(c.savedSystemTheme.mode,c.systemDark)} mode={mode} colors={colors} device={c.device} live={live} initialPalette={colorLibrary} error={error} onLive={setLive} onMode={changeMode} onChange={custom=>setDraft(d=>({...d,preset_id:'custom',custom}))}/>}

  </Drawer>
 </div>;
}
