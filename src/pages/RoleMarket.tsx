import {useUiLanguage} from '../UiLanguageProvider';
import {useState,type CSSProperties} from 'react';
import {Alert,Button,Card,Descriptions,Drawer,Empty,Input,Segmented,Tag,Tooltip} from 'antd';
import {ArrowRightOutlined,AudioOutlined,PlusOutlined,SearchOutlined,PlayCircleOutlined,StopOutlined} from '@ant-design/icons';
import {useConsole} from '../context';
import {PageHeader,TileIcon} from '../components';
import {roleMarketTemplates,createMarketRole} from '../role_market';
import {effectiveRoleInstructions,roleAbilitySlots} from '../role_profile';
import {ttsModels,voicesForModel} from '../voice_catalog';
import {useVoicePreview} from '../use_voice_preview';
import {TemplateManager} from './TemplateManager';
import '../role_market.css';

type MarketTemplate=(typeof roleMarketTemplates)[number];
/** 市场卡与详情共用模板形象，不引入独立角色状态。 */
function MarketPortrait({template,large=false}:{template:MarketTemplate;large?:boolean}){
 const {t:ui}=useUiLanguage();
 return <div className={`market-portrait ${large?'market-portrait-large':''}`} aria-label={ui("{0}图标",template.name)}><TileIcon name={template.icon} large/></div>;}
/** 从完整角色模板创建新草稿，不覆盖已存在的角色或记忆。 */
export function RoleMarket(){
 const {t:ui}=useUiLanguage();
 const c=useConsole(),[query,setQuery]=useState(''),[category,setCategory]=useState('全部'),[selected,setSelected]=useState<MarketTemplate|null>(()=>roleMarketTemplates.find(t=>t.id===c.selected)||null);
 const preview=useVoicePreview(JSON.stringify(['role-market',query,category,selected?.id]));
 const categories=['全部',...new Set(roleMarketTemplates.map(t=>t.category))];
 const list=roleMarketTemplates.filter(t=>(category==='全部'||t.category===category)&&`${t.name} ${t.description} ${t.profile.identity} ${t.profile.traits.join(' ')} ${t.instructions}`.toLowerCase().includes(query.toLowerCase()));
 function voiceFor(t:MarketTemplate){const model=ttsModels.find(m=>m.id===t.runtime.ttsModel);return {model,voice:model?voicesForModel(model,c.store.voiceAssets).find(v=>v.key===t.runtime.voice):undefined};}
 function voiceButton(t:MarketTemplate){const {voice}=voiceFor(t),key=`market:${t.id}:${voice?.key||''}`,active=preview.state.key===key&&preview.state.status!=='error';return <Tooltip title={voice?.previewUrl?ui('官方音色样本'):ui('该音色暂未收录官方样本')}><Button type="text" size="small" aria-label={`${active?ui('停止试听'):ui('试听角色')} ${t.name}`} aria-pressed={active} disabled={!voice?.previewUrl} icon={active?<StopOutlined/>:<PlayCircleOutlined/>} onClick={()=>preview.toggle(key,voice?.previewUrl)}>{active?(preview.state.status==='loading'?ui('取消加载'):ui('停止')):ui('试听')}</Button></Tooltip>;}
 function create(t:MarketTemplate){preview.stop();const role=createMarketRole(t,c.store.connections,c.product.integration.defaults);c.setStore(s=>({...s,agents:[...s.agents,role]}));setSelected(null);c.go('04',role.id);}
 function capabilityChips(t:MarketTemplate){return <div className="market-capabilities" aria-label={ui("{0}能力组合",t.name)}>{roleAbilitySlots.map(slot=><Tooltip key={slot.key} title={`${slot.name}${t.profile.disabledAbilities.includes(slot.key)?' · 未启用':''}`}><span className={t.profile.disabledAbilities.includes(slot.key)?'disabled':''}>{slot.key}</span></Tooltip>)}</div>;}
 const detailVoice=selected?voiceFor(selected):null;
 return <div className="role-market"><PageHeader title="角色市场" desc="选择角色模板，定制人格、声音与能力" back="03" actions={<Button icon={<PlusOutlined/>} onClick={()=>c.go('04','new')}>{ui("从空白创建")}</Button>}/>
  <div className="market-toolbar"><Input aria-label={ui("搜索角色市场")} prefix={<SearchOutlined/>} placeholder={ui("搜索角色、性格或擅长的事情")} allowClear value={query} onChange={e=>setQuery(e.target.value)}/><span>{list.length} {ui("个角色")}</span></div>
  <div className="market-category-row"><Segmented aria-label={ui("角色分类")} value={category} onChange={setCategory} options={categories.map(value=>({value,label:ui(value)}))}/></div>
  {preview.state.error&&<Alert className="market-play-error" type="warning" showIcon title={preview.state.error}/>}<div className="market-grid">{list.map(t=>{const {model,voice}=voiceFor(t);return <Card key={t.id} className="market-card" data-template-id={t.id}><div className="market-card-identity"><MarketPortrait template={t}/><div className="market-character-copy"><Tag>{ui(t.category)}</Tag><h2>{t.name}</h2><p>{t.profile.identity}</p><div className="market-traits">{t.profile.traits.map(trait=><span key={trait}>{trait}</span>)}</div></div></div><p className="market-description">{t.description}</p><div className="market-voice"><AudioOutlined/><div><strong>{voice?.name||ui('待选择声音')}</strong><small>{model?.provider||ui('待配置')} · {t.runtime.language}</small></div>{voiceButton(t)}</div>{capabilityChips(t)}<div className="market-prompt-summary"><span>{ui("角色提示词 · Prompt")}</span><p>{t.instructions}</p></div><div className="market-card-actions"><Button onClick={()=>setSelected(t)}>{ui("查看角色")}</Button><Button type="primary" onClick={()=>create(t)}>{ui("创建角色")} <ArrowRightOutlined/></Button></div></Card>;})}</div>
  {!list.length&&<Empty description={ui("没有找到匹配的角色")}><Button onClick={()=>{setQuery('');setCategory('全部');}}>{ui("查看全部角色")}</Button></Empty>}
  <TemplateManager/>
  <Drawer className="market-detail-drawer" title={selected?.name||ui('角色详情')} open={!!selected} onClose={()=>setSelected(null)} size={c.device==='mobile'?'100%':600} footer={selected&&<div className="market-detail-footer"><Button onClick={()=>setSelected(null)}>{ui("返回市场")}</Button><Button type="primary" onClick={()=>create(selected)}>{ui("创建独立角色")} <ArrowRightOutlined/></Button></div>}>
   {selected&&<><div className="market-detail-identity"><MarketPortrait template={selected} large/><div><Tag>{ui(selected.category)}</Tag><h2>{selected.name}</h2><p>{selected.description}</p><div className="market-traits">{selected.profile.traits.map(trait=><span key={trait}>{trait}</span>)}</div></div></div><Descriptions column={1} size="small" colon={false} items={[{key:'identity',label:ui('人格身份'),children:selected.profile.identity},{key:'background',label:ui('角色背景'),children:selected.profile.background},{key:'values',label:ui('价值取向'),children:selected.profile.values},{key:'boundaries',label:ui('行为边界'),children:selected.profile.boundaries},{key:'greeting',label:ui('见面第一句'),children:selected.profile.greeting}]}/>
   <section className="market-detail-section"><h3>{ui("声音与能力")}</h3><div className="market-voice"><AudioOutlined/><div><strong>{detailVoice?.voice?.name||ui('待选择声音')}</strong><small>{detailVoice?.model?.provider} · {detailVoice?.model?.displayName||detailVoice?.model?.modelId} · {selected.runtime.language}</small></div>{voiceButton(selected)}</div>{capabilityChips(selected)}<p className="market-detail-note">{selected.profile.disabledAbilities.length?ui("未启用：{0}；创建后可继续装配。",selected.profile.disabledAbilities.join('、')):ui('创建后可调整每项能力与适配参数。')}</p></section>
   <section className="market-detail-section"><h3>{ui("完整角色提示词 · Prompt")}</h3><pre className="market-full-prompt">{effectiveRoleInstructions(selected.instructions,selected.profile)}</pre></section>
   <section className="market-detail-section"><h3>{ui("模型与资源依赖")}</h3><Descriptions column={1} size="small" colon={false} items={[{key:'model',label:ui('模型要求'),children:selected.requirements.join('、')||'通用对话模型'},{key:'knowledge',label:ui('知识库'),children:selected.knowledge.map(id=>c.store.knowledge.find(k=>k.id===id)?.name||id).join('、')||'无需预置知识库'},{key:'tools',label:ui('工具'),children:selected.tools.join('、')||'无需额外工具'},{key:'skills',label:ui('技能'),children:selected.profile.skills.join('、')||'创建后添加'}]}/></section>
   <section className="market-detail-section"><h3>{ui("权限与边界")}</h3><ul className="market-detail-list">{selected.permissions.map(p=><li key={p}>{p}</li>)}</ul></section>
   <section className="market-detail-section"><h3>{ui("试着这样问")}</h3><div className="market-questions">{selected.questions.map(q=><div key={q}>“{q}”</div>)}</div></section><Alert type="info" showIcon title={ui("创建独立角色草稿")} description={ui("完整复制人格、性格、声音和能力配置；不携带私人记忆或历史会话。补齐连接并试聊后，再发布使用。")}/>
   </>}
  </Drawer>
 </div>;
}
