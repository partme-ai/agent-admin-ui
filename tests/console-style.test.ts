import test from 'node:test';
import assert from 'node:assert/strict';
import {consoleStyles,defaultConsoleStyle,defaultSystemTheme,parseSystemTheme,readSystemTheme,writeSystemTheme,systemThemeKey,buildSystemTheme} from '../src/system_theme.ts';
import {selectQuickTheme,resetQuickSettings,setQuickAppearance} from '../src/theme_quick_settings.ts';
import {updateThemeLayout} from '../src/theme_layout.ts';
import {systemThemeConfig} from '../src/antd_theme.ts';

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

test('三风格都保留图文设备展台，只区分装饰与图表，缺省为极简专业',()=>{
 assert.equal(defaultConsoleStyle,'minimal');
 assert.deepEqual(consoleStyles.map(s=>[s.id,s.label,s.scene,s.chart]),[
  ['minimal','极简专业','outline','curve'],
  ['frosted','毛玻璃','landscape','curve'],
  ['tech','科技极客','radar','bars']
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
