import test from 'node:test';
import assert from 'node:assert/strict';
import {consoleStyles,defaultConsoleStyle,defaultSystemTheme,parseSystemTheme,readSystemTheme,writeSystemTheme,systemThemeKey,buildSystemTheme,systemThemeAppearance,type SystemThemeSettings} from '../src/system_theme.ts';
import {selectQuickTheme,resetQuickSettings,setQuickAppearance} from '../src/theme_quick_settings.ts';
import {updateThemeLayout} from '../src/theme_layout.ts';
import {theme} from 'antd';
import {systemThemeConfig,themeVariablesFromToken} from '../src/antd_theme.ts';

function renderedColors(settings:SystemThemeSettings,mode:'light'|'dark'){
 const token=theme.getDesignToken(systemThemeConfig(settings,mode,'desktop'));
 return themeVariablesFromToken(token,buildSystemTheme(settings,mode),systemThemeAppearance(settings),mode);
}

test('边线随同一主题的主色变化，三种材质下颜色一致',()=>{
 for(const mode of ['light','dark'] as const){
  const borders=new Set<string>();
  for(const preset_id of ['interface-elegant-luxury','interface-nature','jilan','interface-graphite']){
   const settings={...defaultSystemTheme(),preset_id};
   const vars=renderedColors(settings,mode);
   const edge=vars['--panel-border'];
   assert.match(edge,/^#[0-9a-f]{6}$/i);
   assert.notEqual(edge,vars['--line']);
   assert.notEqual(edge,vars['--accent']);
   if(preset_id==='interface-graphite')assert.equal(new Set(edge.match(/\w\w/g)).size,1);
   borders.add(edge);
   for(const {id} of consoleStyles)assert.deepEqual(renderedColors({...settings,visual_style:id},mode),vars);
  }
  assert.equal(borders.size,4);
 }
});

test('自定义明暗边框优先，切换预设释放颜色覆盖，回切恢复原值',()=>{
 const custom={name:'双模式',primary:'#c55014',background:'#fffafa',sidebar:'#422310',sidebar_style:'dark' as const,
  appearance:{font_size:14,density:'compact' as const,colors:{light:{border:'#913701',text:'#443300'},dark:{border:'#f8a95f',text:'#f2efe1'}}}};
 const initial=selectQuickTheme({...defaultSystemTheme(),visual_style:'tech',custom},'custom');
 const selected=selectQuickTheme(initial,'jilan');
 assert.equal(selected.visual_style,'tech');
 assert.equal(selected.quick_appearance?.font_size,14);
 assert.equal(selected.quick_appearance?.density,'compact');
 const restored=selectQuickTheme(parseSystemTheme(JSON.stringify(selected)),'custom');
 for(const mode of ['light','dark'] as const){
  const wanted=custom.appearance.colors[mode].border;
  for(const {id} of consoleStyles){
   const vars=renderedColors({...restored,visual_style:id},mode);
   assert.equal(vars['--line'],wanted);
   assert.equal(vars['--panel-border'],wanted);
  }
  for(const role of ['--panel-border','--text','--line','--accent']){
   assert.equal(renderedColors(selected,mode)[role],renderedColors({...defaultSystemTheme(),preset_id:'jilan'},mode)[role]);
  }
 }
});

test('三种风格跨主题、明暗模式和重载保留，配色和紧凑控件尺寸独立',()=>{
 const values=new Map<string,string>();
 const storage={getItem:(key:string)=>values.get(key)??null,setItem:(key:string,value:string)=>{values.set(key,value);}};
 const base=updateThemeLayout(setQuickAppearance(defaultSystemTheme(),'density','compact'),'sidebar','floating');
 for(const visual_style of ['minimal','frosted','tech'] as const){
  const chosen=selectQuickTheme({...base,visual_style},'interface-claude');
  for(const mode of ['dark','light','system'] as const){
   writeSystemTheme(storage,{...chosen,mode});
   const next=readSystemTheme(storage).settings;
   assert.equal(next.visual_style,visual_style);
   assert.deepEqual(next,{...chosen,mode});
   const resolved=mode==='system'?'light':mode;
   assert.deepEqual(buildSystemTheme(next,resolved),buildSystemTheme({...base,preset_id:chosen.preset_id},resolved));
   for(const device of ['desktop','tablet','mobile'] as const){
    const token=systemThemeConfig(next,resolved,device).token!;
    assert.equal(token.controlHeight,device==='desktop'?28:device==='mobile'?44:40);
   }
  }
 }
 assert.deepEqual([...values.keys()],[systemThemeKey]);
});
test('旧记录保持原状，风格白名单不包含预览稿或任意 CSS',()=>{
 const base=defaultSystemTheme();
 assert.deepEqual(parseSystemTheme(JSON.stringify(base)),base);
 for(const visual_style of ['d','glass;','',false,{},null,['tech']])assert.throws(()=>parseSystemTheme(JSON.stringify({...base,visual_style})));
});
test('切换自定义主题、调整圆角不覆盖风格，整体重置保留用户配色定义',()=>{
 const custom={name:'保留',primary:'#123456',background:'#FFFFFF',sidebar:'#123456',sidebar_style:'dark' as const};
 const selected=selectQuickTheme({...defaultSystemTheme(),custom,visual_style:'tech'},'custom');
 const next=parseSystemTheme(JSON.stringify(setQuickAppearance(selected,'border_radius',0)));
 assert.equal(next.visual_style,'tech');
 assert.deepEqual(resetQuickSettings(next),{...defaultSystemTheme(),custom});
});

test('深色青瓷区分正文和主色，仍保留指定的文字颜色',()=>{
 const settings={...defaultSystemTheme(),preset_id:'interface-perpetuity',visual_style:'tech' as const};
 const token=systemThemeConfig(settings,'dark','desktop').token!;
 assert.notEqual(token.colorText,token.colorPrimary);
 const manual=systemThemeConfig({...settings,quick_appearance:{colors:{dark:{text:'#FDFDFD'}}}},'dark','desktop').token!;
 assert.equal(manual.colorText,'#FDFDFD');
});

test('三种风格保留图文展台与图表类型，缺省为经典多彩',()=>{
 assert.equal(defaultConsoleStyle,'minimal');
 assert.deepEqual(consoleStyles.map(s=>[s.id,s.label,s.scene,s.chart]),[
  ['minimal','经典多彩','outline','curve'],
  ['frosted','磨砂玻璃','landscape','curve'],
  ['tech','数字矩阵','radar','bars']
 ]);
});

test('兼容另一端的风格草稿，只在显式保存时规范化，不丢失主题、模式和布局',()=>{
 for(const [old,id] of [['glass','frosted'],['geek','tech']]){
  const base=updateThemeLayout({...defaultSystemTheme(),mode:'dark',preset_id:'interface-claude'},'direction','rtl');
  const original=JSON.stringify({...base,visual_style:old});
  let raw=original;
  const storage={getItem:()=>raw,setItem:(_key:string,value:string)=>{raw=value;}};
  const loaded=readSystemTheme(storage);
  assert.equal(raw,original);
  assert.equal(loaded.error,undefined);
  assert.deepEqual(loaded.settings,{...base,visual_style:id});
  writeSystemTheme(storage,loaded.settings);
  assert.deepEqual(JSON.parse(raw),{...base,visual_style:id});
 }
});
