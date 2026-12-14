/** 系统标识独立于工作空间、主题和业务配置。旧版 v1 没有单独的浏览器图标。 */
export type SystemBrand={schema_version:1;name:string;slogan:string;logo:string;favicon?:string};
export const systemBrandKey='tinybot.system-brand.v1';
export const maxBrandLogoBytes=256*1024;
const maxEncodedLength=Math.ceil(maxBrandLogoBytes/3)*4;
export function defaultSystemBrand():SystemBrand{return {schema_version:1,name:'Agent Admin UI',slogan:'智能体管理控制台',logo:''};}
export function browserIcon(brand:SystemBrand):string{
 return brand.favicon||brand.logo||(typeof document!=='undefined'&&document.documentElement.dataset.consoleHost?'../images/agent-admin-icon.svg':'./images/agent-admin-icon.svg');
}

/** 只接受本地位图。ICO 仅供浏览器图标使用，实际解码和像素尺寸由上传界面检查。 */
export function validateBrandImage(data:string,field:'logo'|'favicon'):void{
 if(data==='')return;
 const match=/^data:image\/(png|jpeg|webp|x-icon|vnd\.microsoft\.icon);base64,([A-Za-z0-9+/]+={0,2})$/.exec(data);
 const ico=match?.[1]==='x-icon'||match?.[1]==='vnd.microsoft.icon';
 if(!match||(field==='logo'&&ico))throw Error('图片格式不受支持。');
 if(match[2].length>maxEncodedLength)throw Error('图片不能超过 256 KB。');
 let bytes:string;
 try{
  if(match[2].length%4!==0)throw Error();
  bytes=atob(match[2]);
 }catch{throw Error('图片编码无效。');}
 if(bytes.length>maxBrandLogoBytes)throw Error('图片不能超过 256 KB。');
 const valid=ico?bytes.startsWith('\x00\x00\x01\x00')&&bytes.length>=22&&(bytes.charCodeAt(4)>0||bytes.charCodeAt(5)>0)
  :match[1]==='png'?bytes.startsWith('\x89PNG\r\n\x1a\n')
  :match[1]==='jpeg'?bytes.startsWith('\xff\xd8\xff')
  :bytes.startsWith('RIFF')&&bytes.slice(8,12)==='WEBP';
 if(!valid)throw Error('图片内容与文件类型不一致。');
}

export function validateBrandLogo(logo:string):void{validateBrandImage(logo,'logo');}

export function parseSystemBrand(raw:string):SystemBrand{
 // 两张图片各自限额，另留名称、副标题、MIME 和 JSON 结构的空间。
 if(raw.length>2*maxEncodedLength+4096)throw Error('系统标识配置过大。');
 let value:unknown;try{value=JSON.parse(raw);}catch{throw Error('系统标识配置无法读取。');}
 if(!value||typeof value!=='object'||Array.isArray(value))throw Error('系统标识配置格式不正确。');
 const v=value as Record<string,unknown>;
 if(v.schema_version!==1||typeof v.name!=='string'||typeof v.slogan!=='string'||typeof v.logo!=='string'||(v.favicon!==undefined&&typeof v.favicon!=='string'))throw Error('系统标识配置版本或字段不正确。');
 const name=v.name.trim(),slogan=v.slogan.trim();
 if(!name||Array.from(name).length>24||/[\x00-\x1f\x7f]/.test(name))throw Error('系统名称请填写 1～24 个字。');
 if(!slogan||Array.from(slogan).length>48||/[\x00-\x1f\x7f]/.test(slogan))throw Error('系统副标题请填写 1～48 个字。');
 validateBrandLogo(v.logo);
 if(v.favicon)validateBrandImage(v.favicon,'favicon');
 return {schema_version:1,name,slogan,logo:v.logo,...(v.favicon?{favicon:v.favicon}:{})};
}
export function readSystemBrand(storage?:Pick<Storage,'getItem'>):{settings:SystemBrand;error?:string}{
 try{const raw=(storage??localStorage).getItem(systemBrandKey);return {settings:raw?upgradeDefaultBrand(parseSystemBrand(raw)):defaultSystemBrand()};}
 catch{return {settings:defaultSystemBrand(),error:'无法读取系统标识，已显示默认标识并保留原记录。'};}
}
export function writeSystemBrand(storage:Pick<Storage,'setItem'>,settings:SystemBrand):void{
 storage.setItem(systemBrandKey,JSON.stringify(parseSystemBrand(JSON.stringify(settings))));
}

/** 旧默认标识只在显示层升级，不写回存储；自定义名称、口号或图片保持原值。 */
function upgradeDefaultBrand(value:SystemBrand):SystemBrand{return value.name==='TinyBot'&&value.slogan==='机器人控制中心'&&!value.logo?{...value,...defaultSystemBrand()}:value;}
