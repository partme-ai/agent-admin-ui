import test from 'node:test';
import assert from 'node:assert/strict';
import {theme} from 'antd';
import {buildSystemTheme,defaultSystemTheme,systemThemes,contrastRatio} from '../src/system_theme.ts';
import {systemThemeConfig,colorsFromToken,resolveThemeColors,navigationThemeConfig,themeVariablesFromToken} from '../src/antd_theme.ts';

test('官方算法及组件Token覆盖明暗与触控尺寸，自有壳消费相同Token',()=>{
 for(const mode of ['light','dark'] as const)for(const device of ['desktop','tablet','mobile'] as const){
  const config=systemThemeConfig(defaultSystemTheme(),mode,device);
  assert.deepEqual(config.algorithm,[mode==='dark'?theme.darkAlgorithm:theme.defaultAlgorithm]);
  const t=theme.getDesignToken(config),colors=resolveThemeColors(defaultSystemTheme(),mode,device);
  const vars=themeVariablesFromToken(t,colors);
  assert.equal(vars['--accent'],t.colorPrimary);assert.equal(vars['--surface'],t.colorBgContainer);assert.equal(vars['--text'],t.colorText);
  assert.equal(t.controlHeight,device==='desktop'?28:device==='mobile'?44:40);
  assert.equal(t.controlHeightSM,device==='desktop'?24:36);
  for(const name of ['Button','Input','InputNumber','Select'] as const)assert.equal(config.components?.[name]?.controlHeight??t.controlHeight,t.controlHeight);
  for(const name of ['Menu','Button','Table','Card','Modal','Form'])assert.ok(config.components?.[name]);
  assert.equal(config.components?.Input?.activeShadow,'none');
  assert.equal(config.components?.InputNumber?.activeShadow,'none');
  assert.equal(config.components?.Select?.activeOutlineColor,'transparent');
  assert.equal(config.components?.Input?.paddingBlock,undefined);
  assert.equal(config.components?.Select?.optionHeight,undefined);
  for(const name of ['Menu','Button','Input','Select','Table','Card','Modal'])assert.ok(config.components?.[name]);
 }
});

test('全部主题的侧栏普通、悬停、选中及抽屉颜色独立，菜单状态文字可读',()=>{
 for(const p of systemThemes)for(const mode of ['light','dark'] as const){
  const colors=resolveThemeColors({...defaultSystemTheme(),preset_id:p.id},mode,'desktop');
  for(const region of ['sidebar','drawer'] as const){
   const m=navigationThemeConfig(colors,mode,'desktop',region).components!.Menu!;
   for(const [fg,bg] of [[m.itemColor,m.itemBg],[m.itemSelectedColor,m.itemSelectedBg],[m.darkItemColor,m.darkItemBg],[m.darkItemSelectedColor,m.darkItemSelectedBg]])assert.ok(contrastRatio(String(fg),String(bg))>=4.5,`${p.id}/${mode}/${region}: ${fg}/${bg}`);
   assert.ok(m.itemHoverColor);assert.ok(m.itemHoverBg);assert.ok(m.itemDisabledColor);
  }
 }
 const colors=resolveThemeColors(defaultSystemTheme(),'light','desktop');
 const side=navigationThemeConfig(colors,'light','desktop','sidebar').components!.Menu!;
 const drawer=navigationThemeConfig(colors,'light','desktop','drawer').components!.Menu!;
 assert.notEqual(side.itemBg,drawer.itemBg);
});

test('系统减少动态效果通过官方motion Token关闭菜单及浮层动效',()=>{
 assert.equal(theme.getDesignToken(systemThemeConfig(defaultSystemTheme(),'light','desktop',true)).motion,false);
});

test('三端侧栏与抽屉使用相同图文间距，弹出菜单继承同一组件Token',()=>{
 for(const device of ['desktop','tablet','mobile'] as const)for(const region of ['sidebar','drawer'] as const){
  const colors=resolveThemeColors(defaultSystemTheme(),'light',device);
  const m=navigationThemeConfig(colors,'light',device,region).components!.Menu!;
  assert.equal(m.iconMarginInlineEnd,8);
  assert.equal(m.fontSize,14);
  assert.equal(m.itemHeight,device==='desktop'?34:40);
  assert.equal(m.itemSelectedBg,m.darkItemSelectedBg);
  assert.equal(m.itemSelectedColor,m.darkItemSelectedColor);
 }
});

test('全部内置主题的正文、次要文字、主按钮与主题选中项保持可读',()=>{
 for(const p of systemThemes)for(const mode of ['light','dark'] as const){
  const settings={...defaultSystemTheme(),preset_id:p.id};
  const token=theme.getDesignToken(systemThemeConfig(settings,mode,'desktop'));
  const c=colorsFromToken(token,buildSystemTheme(settings,mode));
  const vars=themeVariablesFromToken(token,c,undefined,mode);
  assert.ok(vars['--on-soft'],'主题选择器应提供选中项文字色');
  for(const [fg,bg] of [[c.text,c.surface],[c.muted,c.bg],[c.primaryText,c.primary],[vars['--on-soft'],c.soft]])assert.ok(contrastRatio(fg,bg)>=4.5,`${p.id}/${mode}: ${fg}/${bg}`);
 }
});

test('折叠导航使用 24px 图标，展开菜单保持原有紧凑尺寸',()=>{
 for(const device of ['desktop','tablet'] as const){
  const colors=resolveThemeColors(defaultSystemTheme(),'dark',device);
  const m=navigationThemeConfig(colors,'dark',device,'sidebar').components!.Menu!;
  assert.equal(m.collapsedIconSize,24);
  assert.equal(m.iconSize,device==='tablet'?17:15);
  assert.equal(m.collapsedWidth,40);
 }
});

test('输入类控件聚焦沿原边框高亮，不叠加外围阴影',()=>{
 for(const mode of ['light','dark'] as const){
  const config=systemThemeConfig(defaultSystemTheme(),mode,'desktop');
  const c=config.components!;
  assert.equal(c.Input?.activeShadow,'none');
  assert.equal(c.InputNumber?.activeShadow,'none');
  assert.equal(c.Select?.controlOutlineWidth,0);
  assert.equal(c.Input?.activeBorderColor,config.token?.colorPrimary);
  assert.equal(c.Select?.activeBorderColor,config.token?.colorPrimary);
 }
});

test('输入、下拉与按钮沿用标准尺寸，不独立改写字体或内边距',()=>{
 const c=systemThemeConfig(defaultSystemTheme(),'light','desktop').components!;
 assert.equal(c.Input?.fontSize,undefined);assert.equal(c.Input?.paddingBlock,undefined);
 assert.equal(c.Button?.fontSize,undefined);assert.equal(c.Select?.fontSize,undefined);
 assert.equal(c.Select?.optionHeight,undefined);
});

 test('常规控件与表格行内操作按端区分，主题密度保持层级且小号不被比例压到21px',()=>{
  for(const mode of ['light','dark'] as const){
   const desktop=theme.getDesignToken(systemThemeConfig(defaultSystemTheme(),mode,'desktop'));
   assert.equal(desktop.controlHeight,28);assert.equal(desktop.controlHeightSM,24);assert.equal(desktop.controlHeightLG,36);
   for(const device of ['tablet','mobile'] as const){
    const touch=theme.getDesignToken(systemThemeConfig(defaultSystemTheme(),mode,device));
    assert.ok(touch.controlHeight>=40);assert.ok(touch.controlHeightSM>=36);assert.ok(touch.controlHeightLG>=touch.controlHeight);
   }
  }
 });

test('控制台短反馈、切页和图表使用 antd 动效，减少动态效果时三档均为零',()=>{
 for(const mode of ['light','dark'] as const)for(const visual_style of ['minimal','frosted','tech'] as const)for(const reduced of [false,true]){
  const settings={...defaultSystemTheme(),visual_style};
  const token=theme.getDesignToken(systemThemeConfig(settings,mode,'desktop',reduced));
  const vars=themeVariablesFromToken(token,buildSystemTheme(settings,mode));
  assert.equal(vars['--motion-feedback'],reduced?'0s':token.motionDurationFast);
  assert.equal(vars['--motion-enter'],reduced?'0s':token.motionDurationMid);
  assert.equal(vars['--motion-reveal'],reduced?'0s':token.motionDurationSlow);
  assert.equal(vars['--motion-ease-out'],token.motionEaseOut);
  assert.equal(vars['--motion-ease-in-out'],token.motionEaseInOut);
 }
});
