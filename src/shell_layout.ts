import type {Host} from './catalog.ts';
import {resolveToolCategory,toolCategories} from './station.ts';
/** 屏幕尺寸只决定排版；浏览器入口默认Web，原生预览仍由明确的host指定。 */
export function resolveConsoleHost(requested:string|null,locked:string|null=null):Host{
 const value=locked||requested;
 return value==='desktop'||value==='android'||value==='ipad'?value:'web';
}
export function resolveConsoleDevice(requested:string|null,width:number,lockedHost:string|null=null):'desktop'|'tablet'|'mobile'{
 if(lockedHost==='desktop')return 'desktop';
 if(lockedHost==='ipad')return 'tablet';
 if(lockedHost==='android')return 'mobile';
 if(lockedHost==='web')return width<600?'mobile':width<1000?'tablet':'desktop';
 return requested==='desktop'||requested==='tablet'||requested==='mobile'?requested:width<600?'mobile':width<1000?'tablet':'desktop';
}
export const terminalEntry={page:'30',item:'terminals',label:'终端互联'};
export type ShellLink={key:string;label:string;page:string;item?:string};
export type ShellItem=ShellLink&{children?:ShellItem[]};
const link=(key:string,label:string,page:string,item?:string):ShellItem=>({key,label,page,...(item?{item}:{})});
const reports=(parent:string,page:string):ShellItem=>({...link(`${parent}-reports`,'数据与统计',page,'usage'),children:[link('usage','使用统计',page,'usage'),link('analysis','使用分析',page,'analysis'),link('cost','成本分析',page,'cost')]});
const roots:ShellItem[]=[
 link('home','工作台','01'),
 {...link('models','模型','06'),children:[{...link('model-settings','模型服务','06','text'),children:[link('text','文本生成','06','text'),link('image','图片生成','06','image'),link('video','视频生成','06','video'),link('tts','语音合成','06','tts'),link('asr','语音识别','06','asr')]},{...link('gateway','模型网关','35'),children:[link('api','模型 API','57'),link('defaults','默认模型','55'),link('load','模型负载','35'),link('fallback','模型降级','36'),link('rate','模型限流','37'),link('breaker','模型熔断','38')]},reports('models','39')]},
 {...link('knowledge','知识库','08'),children:[link('market','公共知识库','40'),link('manage','知识库管理','08'),link('shared','共享空间','53'),link('mcp','MCP 服务','58')]},
 {...link('agents','智能体','03'),children:[link('market','市场','05'),link('plugins','插件','41'),link('connections','连接 · MCP','42'),link('skills','技能','43'),link('sandbox','沙箱','64'),{...link('tools','工具','65',toolCategories[0][0]),children:toolCategories.map(([id,label])=>link(id,label,'65',id))},link('mine','我的智能体','03'),link('debug','智能体调试','02'),reports('agents','44')]},

 {...link('resources','资源','46'),children:[link('info','基础信息','46'),link('spaces','资源空间','47'),link('storage','存储引擎','28')]},
 {...link('system','系统','48'),children:[link('info','基础信息','48'),link('theme','系统主题','30','theme'),link('roles','系统角色','49'),link('users','系统用户','50'),{...link('audit','安全审计','51','login'),children:[link('login','登录日志','51','login'),link('operations','操作日志','51','operations')]},{...link('configuration','系统设置','52','general'),children:[link('general','常规设置','52','general'),link('dictionary','数据字典','52','dictionary'),link('variables','变量参数','52','variables')]}]}
];
export const shellGroups=[{label:'',items:roots}];
const settingsRoots:ShellItem[]=[
 {...link('basic','基础设置','30','basic-general'),children:[link('general','常规','30','basic-general'),link('appearance','外观','30','basic-appearance'),link('notifications','通知','30','basic-notifications'),link('voice','语音','33','basic-voice')]},
 {...roots.find(item=>item.key==='system')!,label:'系统设置'},
 link('about','关于','30','about'),
];
export function shellGroupsForHost(host:Host,mode:'main'|'settings'='main'){
 if(mode==='settings'&&host!=='web')return [{label:'',items:settingsRoots}];
 return [{label:'',items:host==='web'?roots:roots.filter(item=>item.key!=='system')}];
}
// 收起侧栏时仍能根据图标区分各业务入口。
export const shellRootIcons:Record<string,string>={
 home:'home',models:'chip-outlined',knowledge:'read',agents:'agents',resources:'folder',system:'settings',
 basic:'controls',about:'info'
};
/** 使用完整菜单路径区分同名入口，四端共享语义图标。 */
export const shellSubmenuIcons:Record<string,string>={
 'models/gateway/defaults':'controls','agents/sandbox':'safety','agents/tools':'tool','resources/storage':'storage',
 'agents/tools/search':'search','agents/tools/fetch':'link','agents/tools/documents':'file','agents/tools/ocr':'image',
 'models/gateway/api':'code','knowledge/mcp':'link','system/cli':'code','models/model-settings':'models','models/gateway':'gateway',
 'models/model-settings/text':'message-outlined','models/model-settings/image':'photo-outlined','models/model-settings/video':'movie-outlined','models/model-settings/tts':'microphone-outlined','models/model-settings/asr':'chart-column-outlined',
 'models/gateway/load':'balance','models/gateway/fallback':'fallback','models/gateway/rate':'rate','models/gateway/breaker':'safety',
 'knowledge/market':'market','knowledge/manage':'book','knowledge/shared':'roles',
 'agents/memory':'book','agents/market':'market','agents/plugins':'extensions','agents/connections':'link','agents/skills':'bolt','agents/mine':'agents','agents/debug':'debug',

 'resources/info':'info','resources/spaces':'storage',
 'system/info':'info','system/theme':'theme','system/roles':'roles','system/users':'users',
 'system/audit':'safety','system/audit/login':'login','system/audit/operations':'file',
 'system/configuration':'settings','system/configuration/general':'controls','system/configuration/dictionary':'book','system/configuration/variables':'code',
 ...Object.fromEntries(['models','agents'].flatMap(scope=>{
  const parent=`${scope}/${scope}-reports`;return [[parent,'reports'],[`${parent}/usage`,'usage'],[`${parent}/analysis`,'analysis'],[`${parent}/cost`,'cost']];
 }))
};
export function shellEntries(){const out:{node:ShellItem;key:string;ancestors:string[]}[]=[];function walk(items:ShellItem[],parents:string[]){for(const node of items){const key=[...parents,node.key].join('/');out.push({node,key,ancestors:parents.map((_,i)=>parents.slice(0,i+1).join('/'))});if(node.children)walk(node.children,[...parents,node.key]);}}walk(roots,[]);return out;}
function exact(page:string,selected:string){
 if(page==='65')selected=resolveToolCategory(selected)[0];
 if(page==='52'&&!selected)selected='general';
 if(page==='30'&&selected==='appearance')selected='theme';if(page==='30'&&!['theme','terminals','remote'].includes(selected)){page='52';selected='general';}const all=shellEntries().filter(e=>!e.node.children?.length);return all.find(e=>e.node.page===page&&e.node.item===selected)||all.find(e=>e.node.page===page&&!e.node.item);}
export function shellOwner(page:string,fallback:string,selected=''):string{
 if(page==='30'&&['terminals','remote'].includes(selected))return 'terminals';
 const matched=exact(page,selected);if(matched)return matched.key.split('/')[0];
 if(page==='27')return 'system';if(['22','23','31','32','34','28'].includes(page))return 'resources';
 if(page==='24'&&selected)return 'agents';
 if(['16','17','18','19','24'].includes(page))return 'agents';
 if(['20','21'].includes(page))return 'agents';return fallback==='chat'?'agents':fallback;
}
export function shellSelection(page:string,selected:string,owner:string):string{
 if(owner==='terminals')return 'terminals';
 const match=exact(page,selected);if(match)return match.key;
 const preferred:Record<string,string>={agents:'agents/mine',models:'models/model-settings/text',knowledge:'knowledge/manage',resources:'resources/spaces',system:page==='27'?'system/users':'system/info'};
 return preferred[owner]||owner;
}
export function settingsSelection(page:string,selected:string,owner:string):string{
 if(page==='30'&&selected==='about')return 'about';
 const basic:Record<string,string>={'basic-general':'general','basic-appearance':'appearance','basic-notifications':'notifications','basic-voice':'voice'};
 if((page==='30'||page==='33')&&basic[selected])return `basic/${basic[selected]}`;
 return shellSelection(page,selected,owner);
}
export function nativeSettingsMode(page:string,selected:string):boolean{
 if(page==='30'&&['terminals','remote'].includes(selected))return false;
 return ['30','48','49','50','51','52'].includes(page)||(page==='33'&&selected==='basic-voice');
}
export function shellAncestors(page:string,selected:string,owner:string):string[]{return shellEntries().find(e=>e.key===shellSelection(page,selected,owner))?.ancestors||[];}
export function settingsAncestors(page:string,selected:string,owner:string):string[]{
 const key=settingsSelection(page,selected,owner);
 return key.startsWith('basic/')?['basic']:shellEntries().find(e=>e.key===key)?.ancestors||[];
}
export function shellTarget(key:string):ShellLink|undefined{
 const existing=shellEntries().find(e=>e.key===key)?.node;if(existing)return existing;
 if(key==='about')return settingsRoots.find(item=>item.key==='about');
 if(key.startsWith('basic/'))return settingsRoots[0].children?.find(item=>`basic/${item.key}`===key);
}
