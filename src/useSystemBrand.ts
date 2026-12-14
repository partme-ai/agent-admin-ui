import {useCallback,useEffect,useLayoutEffect,useState} from 'react';
import {browserIcon,readSystemBrand,systemBrandKey,writeSystemBrand,type SystemBrand} from './system_brand';

/** 每个入口只挂载一次。当前窗口在保存成功后更新，其他同源窗口通过 storage 同步。 */
export function useSystemBrand(titleSuffix:string){
 const [{settings:branding,error},setBrand]=useState(()=>readSystemBrand());
 const saveBranding=useCallback((value:SystemBrand)=>{
  try{
   writeSystemBrand(localStorage,value);
   const saved=readSystemBrand();
   if(saved.error)throw Error(saved.error);
   setBrand(saved);
   return true;
  }catch{
   setBrand(previous=>({...previous,error:'系统标识未能保存，请检查浏览器存储空间后重试。'}));
   return false;
  }
 },[]);
 useEffect(()=>{
  const sync=(event:StorageEvent)=>{
   if(event.storageArea!==localStorage||(event.key!==systemBrandKey&&event.key!==null))return;
   setBrand(readSystemBrand());
  };
  window.addEventListener('storage',sync);
  return ()=>window.removeEventListener('storage',sync);
 },[]);
 const icon=browserIcon(branding);
 useLayoutEffect(()=>{
  document.title=titleSuffix?`${branding.name} · ${titleSuffix}`:branding.name;
 },[branding.name,titleSuffix]);
 useLayoutEffect(()=>{
  const link=document.querySelector<HTMLLinkElement>('link[rel="icon"]')??document.createElement('link');
  link.rel='icon';
  link.href=icon;
  if(!link.isConnected)document.head.append(link);
 },[icon]);
 return {branding,brandingError:error||'',saveBranding};
}
