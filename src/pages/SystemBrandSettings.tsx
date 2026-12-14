import {useRef,useState} from 'react';
import {Alert,Button,Drawer,Form,Input,Space,Upload} from 'antd';
import {EditOutlined,UploadOutlined} from '@ant-design/icons';
import {useUiLanguage} from '../UiLanguageProvider';
import {useConsole} from '../context';
import {Section} from '../components';
import {BrandLogo} from '../BrandLogo';
import {browserIcon,defaultSystemBrand,maxBrandLogoBytes,parseSystemBrand,validateBrandImage,type SystemBrand} from '../system_brand';

type ImageField='logo'|'favicon';
const imageTypes='image/png,image/jpeg,image/webp';

async function readImage(file:File,field:ImageField){
 if(file.size>maxBrandLogoBytes)throw Error('图片不能超过 256 KB。');
 const source=field==='favicon'&&!file.type&&/\.ico$/i.test(file.name)?file.slice(0,file.size,'image/x-icon'):file;
 const data=await new Promise<string>((resolve,reject)=>{
  const reader=new FileReader();
  reader.onload=()=>resolve(String(reader.result));
  reader.onerror=()=>reject(Error('图片读取失败，请重新选择。'));
  reader.readAsDataURL(source);
 });
 validateBrandImage(data,field);
 const image=new Image();
 image.src=data;
 try{await image.decode();}catch{throw Error('图片无法解码，请重新选择。');}
 if(!image.naturalWidth||!image.naturalHeight||image.naturalWidth>4096||image.naturalHeight>4096)throw Error('图片尺寸不能超过 4096 × 4096。');
 return data;
}

export function SystemBrandSettings(){
 const {t}=useUiLanguage();
 const {branding,brandingError,saveBranding,notify,device}=useConsole();
 const [draft,setDraft]=useState<SystemBrand|null>(null);
 const [error,setError]=useState('');
 const [uploading,setUploading]=useState<ImageField|null>(null);
 const uploadVersion=useRef(0);
 const preview=draft||branding;
 const subtitle=(brand:SystemBrand)=>brand.slogan===defaultSystemBrand().slogan?t(brand.slogan):brand.slogan;
 function close(){
  uploadVersion.current++;
  setUploading(null);
  setDraft(null);
  setError('');
 }
 function change(patch:Partial<SystemBrand>){
  setDraft(value=>value?{...value,...patch}:value);
  setError('');
 }
 async function upload(file:File,field:ImageField){
  const version=++uploadVersion.current;
  setUploading(field);
  setError('');
  try{
   const data=await readImage(file,field);
   if(version===uploadVersion.current)change({[field]:data});
  }catch(e){
   if(version===uploadVersion.current)setError((e as Error).message);
  }finally{
   if(version===uploadVersion.current)setUploading(null);
  }
 }
 function save(){
  if(!draft||uploading)return;
  try{
   const value=parseSystemBrand(JSON.stringify(draft));
   if(saveBranding(value)){close();notify(t('系统标识已保存'));}
  }catch(e){setError((e as Error).message);}
 }
 function imageControls(field:ImageField){
  const logo=field==='logo';
  return <Form.Item label={t(logo?'系统 Logo':'浏览器图标')}>
   <div className="brand-image-controls">
    {logo?<span className="brand-mark"><BrandLogo logo={preview.logo}/></span>:<span className="brand-browser-icon"><img src={browserIcon(preview)} alt=""/></span>}
    <Space wrap size={6}>
     <Upload accept={logo?imageTypes:imageTypes+',.ico,image/x-icon,image/vnd.microsoft.icon'} showUploadList={false}
      disabled={!!uploading} beforeUpload={file=>{void upload(file,field);return Upload.LIST_IGNORE;}}>
      <Button icon={<UploadOutlined aria-hidden/>} loading={uploading===field} disabled={!!uploading}>{t(logo?'上传 Logo':'上传浏览器图标')}</Button>
     </Upload>
     <Button type="text" disabled={!draft?.[field]||!!uploading} onClick={()=>change({[field]:''})}>{t(logo?'使用默认图标':'跟随系统 Logo')}</Button>
    </Space>
   </div>
   <p className="muted small-text">{t(logo?'PNG、JPG、WebP，256 KB 以内，推荐正方形透明背景。':'支持 ICO、PNG、JPG、WebP，256 KB 以内。未设置时跟随系统 Logo。')}</p>
  </Form.Item>;
 }
 return <>
  <Section title="系统标识" className="system-brand-section" extra={
   <Button icon={<EditOutlined aria-hidden/>} onClick={()=>{setError('');setDraft({...branding});}}>{t('编辑标识')}</Button>
  }>
   <dl className="system-brand-summary">
    <div><dt>{t('系统 Logo')}</dt><dd><span className="brand-mark"><BrandLogo logo={branding.logo}/></span></dd></div>
    <div><dt>{t('系统名称')}</dt><dd title={branding.name}>{branding.name}</dd></div>
    <div><dt>{t('系统副标题')}</dt><dd title={subtitle(branding)}>{subtitle(branding)}</dd></div>
    <div><dt>{t('浏览器图标')}</dt><dd><Space size={7}><img src={browserIcon(branding)} alt=""/>{t(branding.favicon?'自定义':'跟随系统 Logo')}</Space></dd></div>
   </dl>
   {brandingError&&<Alert type="warning" showIcon title={t(brandingError)}/>}
  </Section>
  <Drawer title={t('编辑系统标识')} open={!!draft} onClose={close} size={device==='mobile'?'100%':440}
   footer={<div className="system-brand-footer">
    <Button disabled={!!uploading} onClick={()=>{setDraft(defaultSystemBrand());setError('');}}>{t('恢复默认')}</Button>
    <Space><Button onClick={close}>{t('取消')}</Button><Button type="primary" loading={!!uploading} onClick={save}>{t('保存标识')}</Button></Space>
   </div>}>
   <div className="system-brand-preview">
    <span className="brand-mark"><BrandLogo logo={preview.logo}/></span>
    <div><strong>{preview.name||t('系统名称')}</strong><span>{subtitle(preview)||t('系统副标题')}</span></div>
   </div>
   <Form layout="vertical" onFinish={save}>
    {imageControls('logo')}
    <Form.Item label={t('系统名称')} required htmlFor="brand-name">
     <Input id="brand-name" value={preview.name} maxLength={24} showCount onChange={e=>change({name:e.target.value})}/>
    </Form.Item>
    <Form.Item label={t('系统副标题')} required htmlFor="brand-subtitle">
     <Input id="brand-subtitle" value={preview.slogan} maxLength={48} showCount onChange={e=>change({slogan:e.target.value})}/>
    </Form.Item>
    {imageControls('favicon')}
   </Form>
   {(error||brandingError)&&<Alert type="error" showIcon title={t(error||brandingError)}/>}
   <p className="muted small-text">{t('保存在当前浏览器，同源窗口同步显示。')}</p>
  </Drawer>
 </>;
}
