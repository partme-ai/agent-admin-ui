import {useId} from 'react';

export function Chart({values,bars,label}:{values:number[];bars:boolean;label:string}){
  const id=useId(),max=Math.max(...values),lo=Math.min(...values);
  const y=(v:number)=>32-(v-lo)/Math.max(max-lo,1)*24;
  const d=values.map((v,i)=>i===0?'M2 '+y(v):`C${i*17-6} ${y(values[i-1])} ${i*17-9} ${y(v)} ${i*17+2} ${y(v)}`).join(' ');
  return <svg viewBox="0 0 110 40" className="spark" data-chart={bars?'bars':'curve'} aria-label={label} role="img"><title>{label} · {values.join(' / ')}</title>
    <defs><linearGradient id={id} x2="0" y2="1"><stop stopColor="currentColor" stopOpacity=".3"/><stop offset="1" stopColor="currentColor" stopOpacity="0"/></linearGradient></defs>
    {bars?values.map((v,i)=><g key={i} fill="currentColor"><rect x={4+15*i} y={2} width="9" height={36} opacity=".09"/><rect x={4+15*i} y={y(v)} width="9" height={38-y(v)} opacity={i===6?1:.6}/></g>):
    <><path d={d+'V40H2Z'} fill={`url(#${id})`}/><path d={d} stroke="currentColor" strokeWidth="2" fill="none"/><circle cx="104" cy={y(values[6])} r="3.3" fill="currentColor" stroke="var(--surface)" strokeWidth="1.3"/></>}
  </svg>
}

// 玻璃方案中的小幅立体图形，色彩由各卡片的语义色派生。
const faces=[
  <><path d="M4 10l14 4v18L4 28zM32 10l-14 4v18l14-4z"/><path d="M7 5q7 0 11 5 4-5 11-5v19q-7 0-11 4-4-4-11-4z" fill="white" fillOpacity=".8"/><path d="M18 11v16m-8-15 5 2m-5 3 5 2m6-5 5-2m-5 7 5-2" fill="none" stroke="currentColor" strokeWidth="1.5"/></>,
  <><rect x="3" y="10" width="30" height="21" rx="9"/><rect x="7" y="14" width="22" height="12" rx="6" fill="#143d53"/><path d="M13 19v2m10-2v2" stroke="white" strokeWidth="3" strokeLinecap="round"/><path d="M18 5v6" stroke="currentColor" strokeWidth="2"/><circle cx="18" cy="5" r="3"/></>,
  <><path d="M16 4q2-4 4 0l4 8 9 1q4 1 1 4l-7 7 2 8q0 4-4 2l-7-4-8 4q-4 1-3-3l1-8-6-6q-3-3 1-4l9-1z"/><path d="M18 4v16L3 15l10-2z" fill="white" opacity=".47"/><path d="M18 20l10 12-10-5-10 5z" fill="currentColor" opacity=".6"/></>,
  <><path d="M12 26C12 22 5 22 5 14a13 13 0 1 1 26 0c0 8-7 9-7 12z"/><path d="M14 29h8m-7 4h6" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round"/><path d="M18 25v-8l-4-4m4 4 4-4" stroke="white" strokeWidth="2.5" fill="none"/></>,
  <><path d="M4 15L18 4l14 11v14q0 3-3 3H7q-3 0-3-3Z"/><path d="M2 16L18 3l16 13" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"/><path d="M18 26c-14-8-4-13 0-8 4-5 14 0 0 8" fill="white"/></>,
  <><path d="M20 2C-2 1-5 34 18 34q11 0 15-12C19 29 9 10 20 2"/><path d="M26 3q1 7 8 8-7 1-8 8-1-7-8-8 7-1 8-8" fill="#ffbb40"/></>,
  <><path d="M2 11a7 7 0 0 1 7-7h13a7 7 0 0 1 7 7v7a7 7 0 0 1-7 7h-9l-7 6v-7a7 7 0 0 1-4-6Z"/>
    <g fill="var(--mark-ink,white)"><circle cx="9" cy="14" r="1.7"/><circle cx="15.5" cy="14" r="1.7"/><circle cx="22" cy="14" r="1.7"/></g>
    <circle cx="26" cy="24" r="9" fill="currentColor"/><path d="m22 24 2.5 2.5 5-5.5" stroke="var(--mark-ink,white)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"/></>,
  <><rect x="2" y="6" width="32" height="23" rx="6"/><circle cx="18" cy="17.5" r="8" fill="white" opacity=".88"/><circle cx="18" cy="17.5" r="5" fill="currentColor"/><circle cx="20" cy="16" r="1.5" fill="var(--mark-ink,white)"/></>
];
export function Art({index}:{index:number}){
  const id=useId();
  return <svg viewBox="0 0 36 36" aria-hidden="true">
    <defs><linearGradient id={id} x1=".2" y1="0" x2=".75" y2="1"><stop stopColor="color-mix(in srgb,currentColor 48%,white)"/><stop offset=".55" stopColor="currentColor"/><stop offset="1" stopColor="color-mix(in srgb,currentColor 85%,black)"/></linearGradient></defs>
    <g fill={`url(#${id})`}>{faces[index]}</g>
  </svg>
}

// 限定在智能体展示区的等高线与定位标记；底色和远近山体均取自当前主题。
export function Landscape(){
  const ridges=[
    'M0 98L84 84 132 72 160 78 206 56 224 60 278 33 300 40 316 34 412 80 474 58 513 68 599 24 640 46',
    'M0 108L134 84 183 92 223 75 246 79 305 64 372 81 452 50 506 62 567 45 640 61',
    'M0 113Q95 83 187 95T399 91Q557 56 640 89'
  ];
  return <svg viewBox="0 0 640 120" preserveAspectRatio="none" className="terrain" aria-hidden="true">
    <g fill="var(--land)" stroke="var(--land)" strokeWidth=".8">
      {ridges.map((d,i)=><g key={i}>
        <path d={d+'V124H0Z'} opacity={.08+i*.046}/>
        {Array.from({length:10},(_,n)=><path key={n} d={d} transform={'translate(0 '+n*4+')'} fill="none" strokeOpacity={n===0?.32:.095}/>)}
      </g>)}
    </g>
    <g stroke="currentColor" fill="none" opacity=".64">
      <path d="M63 101C112 52 177 100 234 59S336 21 396 57" strokeDasharray="3 5"/>
      <circle cx="234" cy="59" r="4" fill="var(--surface)"/><circle cx="234" cy="59" r="1" />
      <path d="M135 45h10m-5-5v10m170-32h8m-4-4v8m192-3h8m-4-4v8M185 67v8m-4-4h8"/>
    </g>
  </svg>
}
