import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultSystemTheme,matchSystemTheme,parseSystemTheme,type SystemThemeCustom} from '../src/system_theme.ts';
const custom:SystemThemeCustom=matchSystemTheme({name:'我的主题',primary:'#1E5A8F',background:'#F1F4F7',sidebar:'#1E5A8F',sidebar_style:'dark',appearance:{font_size:16,density:'comfortable'}},'#1E5A8F');
test('边框按当前模式编辑，换主色或恢复自动不破坏另一模式和边框样式',async()=>{
 const {editThemeTargetColor,resetThemeBorderColor,themeColorTargets}=await import('../src/theme_color_targets.ts');
 assert.ok(themeColorTargets.some(option=>option.value==='border'));
 const source={...custom,appearance:{...custom.appearance,border_width:2,border_style:'dotted' as const}};
 const light=editThemeTargetColor(source,'border','#A24017','light');
 const both=editThemeTargetColor(light,'border','#69A8D1','dark');
 assert.deepEqual(light.appearance?.colors,{light:{border:'#A24017'}});
 const changed=editThemeTargetColor(both,'primary','#245998');
 assert.deepEqual(changed.appearance?.colors,{light:{border:'#A24017'},dark:{border:'#69A8D1'}});
 const auto=resetThemeBorderColor(changed,'dark');
 assert.deepEqual(auto.appearance?.colors,light.appearance?.colors);
 assert.equal(auto.appearance?.border_width,2);
 assert.equal(auto.appearance?.border_style,'dotted');
 assert.deepEqual(resetThemeBorderColor(auto,'light').appearance,source.appearance);
 assert.throws(()=>editThemeTargetColor(light,'border','url(x)','dark'));
});
test('只改边框保留完整的明暗配方引用',async()=>{
 const {editThemeTargetColor}=await import('../src/theme_color_targets.ts');
 const {systemThemes}=await import('../src/system_theme.ts');
 const original=systemThemes.find(p=>p.id==='interface-claude')!.palette!;
 const next=editThemeTargetColor(original,'border','#806654','dark');
 assert.equal(next.ui_reference,original.ui_reference);
 assert.equal(next.appearance?.colors?.dark?.border,'#806654');
 assert.deepEqual(parseSystemTheme(JSON.stringify({...defaultSystemTheme(),preset_id:'custom',custom:next})).custom,next);
});
test('三个目标分别编辑，不串改已有颜色或快捷设置',async()=>{
 const {editThemeTargetColor}=await import('../src/theme_color_targets.ts');
 const bg=editThemeTargetColor(custom,'background','#FFF7E6');assert.equal(bg.background,'#FFF7E6');assert.equal(bg.primary,custom.primary);assert.equal(bg.sidebar,custom.sidebar);assert.deepEqual(bg.appearance,custom.appearance);
 const side=editThemeTargetColor(bg,'sidebar','#14532D');assert.equal(side.sidebar,'#14532D');assert.equal(side.background,bg.background);assert.equal(side.primary,bg.primary);
 assert.notEqual(custom.background,bg.background);assert.throws(()=>editThemeTargetColor(custom,'sidebar','url(x)'));
 assert.deepEqual(parseSystemTheme(JSON.stringify({...defaultSystemTheme(),preset_id:'custom',custom:side})).custom,side);
});
test('默认主色仍自动搭配，已有独立底色/侧栏改主色后保留，一键可重新自动搭配',async()=>{
 const {editThemeTargetColor}=await import('../src/theme_color_targets.ts');
 assert.deepEqual(editThemeTargetColor(custom,'primary','#22A2C3'),matchSystemTheme(custom,'#22A2C3'));
 const manual=editThemeTargetColor(editThemeTargetColor(custom,'background','#FFF7E6'),'sidebar','#14532D');
 const changed=editThemeTargetColor(manual,'primary','#D2357D');assert.equal(changed.primary,'#D2357D');assert.equal(changed.background,'#FFF7E6');assert.equal(changed.sidebar,'#14532D');assert.deepEqual(changed.appearance,custom.appearance);
 const automatic=matchSystemTheme(changed,changed.primary);assert.notEqual(automatic.background,changed.background);assert.equal(automatic.sidebar,changed.primary);assert.deepEqual(automatic.appearance,custom.appearance);
});

test('精选v3主题手动改主色仍保留侧栏层级与独立底色，随机跟随新色系',async()=>{
 const {editThemeTargetColor}=await import('../src/theme_color_targets.ts');
 const {randomizeSystemTheme}=await import('../src/theme_palette_rules.ts');
 const original={name:'我的主题',primary:'#3F72AF',background:'#F9F7F7',sidebar:'#DBE2EF',sidebar_style:'light' as const,palette_version:3 as const,palette_family:'blue' as const};
 const next=editThemeTargetColor(original,'primary','#D92121');
 assert.equal(next.palette_version,3);assert.equal(next.palette_family,'red');assert.equal(next.background,original.background);assert.equal(next.sidebar,original.sidebar);
 assert.equal(randomizeSystemTheme(next,undefined,()=>.5).palette_family,'red');
});
