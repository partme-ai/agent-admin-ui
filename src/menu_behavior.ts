import {shellEntries,shellGroupsForHost} from './shell_layout.ts';
const parents=[...shellEntries().filter(e=>e.node.children?.length),...shellGroupsForHost('desktop','settings').flatMap(group=>group.items.filter(node=>node.key==='basic').map(node=>({node,key:node.key,ancestors:[]})))];
const parentByKey=new Map(parents.map(entry=>[entry.key,entry]));
/** 每一层同级互斥，仅在展开新项时补齐祖先路径。 */
export function accordionKeys(previous:readonly string[],next:readonly string[]):string[]{
 const opened=[...next].reverse().find(key=>parentByKey.has(key)&&!previous.includes(key));
 if(opened)return [...parentByKey.get(opened)!.ancestors,opened];
 // 内联菜单收起时可能只移除父级，不能让残留的子菜单重新撑开父级。
 return next.filter(key=>parentByKey.get(key)?.ancestors.every(parent=>next.includes(parent)));
}
/** 菜单可视区域内保留6px缓冲，仅计算自身需要滚动的最小距离。 */
export function menuScrollDelta(top:number,bottom:number,itemTop:number,itemBottom:number):number{
 if(itemTop<top+6)return itemTop-top-6;
 if(itemBottom>bottom-6)return itemBottom-bottom+6;
 return 0;
}
/** 细滑块覆盖在滚动区域上，不挤占菜单宽度；无溢出或未布局时不显示。 */
export function menuScrollThumb(clientHeight:number,scrollHeight:number,scrollTop:number):{visible:boolean;height:number;top:number}{
 if(clientHeight<=0||scrollHeight<=clientHeight)return {visible:false,height:0,top:0};
 const height=Math.min(clientHeight,Math.max(24,clientHeight*clientHeight/scrollHeight)),ratio=Math.max(0,Math.min(1,scrollTop/(scrollHeight-clientHeight)));
 return {visible:true,height,top:ratio*(clientHeight-height)};
}
