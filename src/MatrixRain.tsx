// 列坐标固定。工作台智能体轮换、时钟刷新和菜单展开不会令字符跳动。
const codes=['1010F0A2','11キ0019','0A1F','E0ア01','A10B0100C','011ロ10','001E7','オ1A11'];
const streams=Array.from({length:38},(_,i)=>{
 const code=codes[i%codes.length];
 return <text key={i} x={i*16+9} y={34+(i*59+i*i*7)%95}
   opacity={.58+(i%5)*.1} style={{animationDelay:(i*17%13)*75+'ms'}}>
   <tspan fillOpacity=".32">{code.slice(0,-3)}</tspan>
   <tspan fillOpacity=".67">{code.slice(-3,-1)}</tspan>
   <tspan fill="var(--beam)">{code.slice(-1)}</tspan>
 </text>;
});

/** 装饰图层共用同一组字符，只有展台播放一次入场动效。 */
export function MatrixRain({compact=false}:{compact?:boolean}){
 return <g className="code-stream" fill="currentColor" textAnchor="end" aria-hidden="true">
   {compact?streams.slice(0,13):streams}
 </g>;
}
