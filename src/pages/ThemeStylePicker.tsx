import {CheckOutlined} from '@ant-design/icons';
import {consoleStyles,defaultConsoleStyle,type ConsoleStyle} from '../console_style';
import './theme_quick_settings.css';
import './theme_style_picker.css';

/** 快捷设置和主题中心展示同一套样本，保存时机由各自的入口决定。 */
export function ThemeStylePicker({value=defaultConsoleStyle,onChange,t}:{
 value?:ConsoleStyle;onChange:(style:ConsoleStyle)=>void;t:(label:string)=>string;
}){
 return <div className="qtheme-grid console-style-options" role="group" aria-label={t('风格')}>
  {consoleStyles.map(({id,label,chart})=><button key={id} aria-label={t(label)} type="button" className="qtheme-option" aria-pressed={value===id}
   onClick={()=>{if(value!==id)onChange(id);}}>
   <span className="qtheme-tile" aria-hidden="true">
    <span className="style-swatch" data-sample={id}>
     <span className="sample-rail"><i/><i/><i/><i/></span>
     <span className="sample-main">
      <b/><span><i/><i/><i/></span>
      <svg viewBox="0 0 90 24" preserveAspectRatio="none">
       {chart==='bars'?Array.from({length:18},(_,i)=><rect key={i} x={i*5} width="3" height={21-(i*7)%18} y={3+(i*7)%18} fill="currentColor"/>):
        <><path d="M0 20 Q14 21 24 13 T44 12 T68 9 T90 2 V24 H0Z" fill="currentColor" opacity=".15"/>
         <path d="M0 20 Q14 21 24 13 T44 12 T68 9 T90 2" stroke="currentColor" fill="none" strokeWidth="2"/></>}
      </svg>
     </span>
    </span>
    {value===id&&<i className="qtheme-check"><CheckOutlined/></i>}
   </span>
   <span className="qtheme-label">{t(label)}</span>
  </button>)}
 </div>;
}
