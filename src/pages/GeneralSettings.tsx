import {useEffect,useState} from 'react';
import {Button,Form,Input,Select,Segmented,Switch,Tag} from 'antd';
import {ArrowRightOutlined} from '@ant-design/icons';
import {useUiLanguage} from '../UiLanguageProvider';
import {useConsole} from '../context';
import {PageHeader,Section} from '../components';
import {initialStore} from '../state';
import {audit} from '../product_state';
import {systemThemeName} from '../system_theme';
import {SystemBrandSettings} from './SystemBrandSettings';

const defaultNotifications={approval:true,offline:true,product:false};
const notices=[['approval','任务审批提醒'],['offline','服务离线提醒'],['product','产品提示']] as const;

/** 新常规设置与旧偏好链接复用同一组件，标识和工作空间分别保存。 */
export function GeneralSettings(){
 const c=useConsole(),[saved,setSaved]=useState(false);
 const {preference,setPreference,t}=useUiLanguage();
 const [form]=Form.useForm();
 useEffect(()=>{form.setFieldValue('language',preference);},[form,preference]);
 const timeout=Number(c.store.systemEntries.find(x=>x.key==='session_timeout')?.value||60);
 return <>
  <PageHeader title="常规设置" desc="管理系统标识、工作空间、会话和界面偏好。" actions={<>
   <Button onClick={()=>c.go('30','guide')}>{t('使用引导')}</Button>
   <Button danger onClick={()=>c.confirm(t('重置演示数据'),t('将本次演示修改恢复为初始夹具。真实项目不会受到影响。'),()=>{c.setStore(initialStore());c.go('01');})}>{t('重置演示')}</Button>
  </>}/>
  <div className="product-two-columns general-settings">
   <SystemBrandSettings/>
   <Section title="工作空间与会话">
    <Form form={form} layout="vertical" initialValues={{...c.store.preferences,language:preference,timeout}}
     onValuesChange={()=>setSaved(false)}
     onFinish={v=>{
      setPreference(v.language);
      c.setStore(s=>({...s,preferences:{...s.preferences,name:v.name,language:v.language,timezone:v.timezone},
       systemEntries:s.systemEntries.map(x=>x.key==='session_timeout'?{...x,value:String(v.timeout)}:x)}));
      c.setProduct(s=>({...s,audits:[audit('保存系统设置',v.name),...s.audits]}));
      setSaved(true);
     }}>
     <Form.Item label={t('工作空间名称')} name="name" rules={[{required:true,whitespace:true}]}>
      <Input aria-label={t('工作空间名称')} maxLength={40}/>
     </Form.Item>
     <Form.Item label={t('语言')} name="language">
      <Select aria-label={t('语言')} options={[{value:'系统默认',label:t('系统默认')},{value:'简体中文',label:t('简体中文')},{value:'English',label:'English'}]}/>
     </Form.Item>
     <Form.Item label={t('时区')} name="timezone">
      <Select aria-label={t('时区')} options={[{value:'Asia/Shanghai',label:'Asia / Shanghai (UTC+8)'}]}/>
     </Form.Item>
     <Form.Item label={t('会话空闲超时（秒）')} name="timeout" rules={[{required:true},{validator:(_,v)=>Number.isInteger(+v)&&+v>=10&&+v<=86400?Promise.resolve():Promise.reject(new Error(t('请输入 10～86400 的整数')))}]}>
      <Input aria-label={t('会话空闲超时')} type="number"/>
     </Form.Item>
     <Button type="primary" htmlType="submit">{t('保存常规设置')}</Button>
     {saved&&<Tag color="success" className="margin-left">{t('本次演示已保存')}</Tag>}
    </Form>
   </Section>
   <Section title="外观与通知">
    <div className="setting-row">
     <span>{t('颜色模式')}</span>
     <Segmented aria-label={t('颜色模式')} value={c.savedSystemTheme.mode} onChange={v=>c.setThemeMode(v as 'light'|'dark'|'system')}
      options={[{value:'light',label:t('浅色')},{value:'dark',label:t('深色')},{value:'system',label:t('跟随系统')}]}/>
    </div>
    <div className="setting-row">
     <span>{t('系统主题')}</span>
     <Button type="link" size="small" aria-label={t('管理主题')} onClick={()=>c.go('30','theme')}>
      {systemThemeName(c.activeSystemTheme,t)} <ArrowRightOutlined aria-hidden/>
     </Button>
    </div>
    <div className="notification-options" role="group" aria-label={t('通知偏好')}>
     <strong>{t('通知偏好')}</strong>
     {notices.map(([key,label])=><div className="setting-row" key={key}>
      <span>{t(label)}</span>
      <Switch aria-label={t(label)} checked={c.store.preferences.notifications?.[key]??defaultNotifications[key]}
       onChange={checked=>c.setStore(s=>({...s,preferences:{...s.preferences,notifications:{...defaultNotifications,...s.preferences.notifications,[key]:checked}}}))}/>
     </div>)}
    </div>
    <p className="muted small-text">{t('通知仅演示设置，不请求操作系统通知权限。')}</p>
   </Section>
  </div>
 </>;
}
