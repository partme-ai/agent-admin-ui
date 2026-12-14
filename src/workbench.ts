import type {Store} from './state.ts';

/** 当前值来自工作空间，历史样例仅用于示意，图表标明演示性质。 */
export function workbenchMetrics(store:Pick<Store,'agents'|'connections'|'docs'|'knowledge'>){
 return ([
  {icon:'agents',title:'智能体',value:store.agents.length,page:'03',unit:'个智能体',trend:[1,2,2,3,2,3]},
  {icon:'models',title:'模型连接',value:store.connections.length,page:'06',unit:'个已配置连接',trend:[0,1,1,2,1,2]},
  {icon:'documents',title:'知识文档',value:store.docs.length,page:'08',unit:'份已导入文档',trend:[1,2,3,2,4,4]},
  {icon:'knowledge',title:'知识库',value:store.knowledge.length,page:'08',unit:'个知识库',trend:[1,2,1,2,3,2]}
 ] as const).map(({trend,...m})=>({...m,samples:[...trend,m.value]}));
}
