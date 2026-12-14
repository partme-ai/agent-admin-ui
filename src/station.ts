/** 控制站前端演示资源。与主题、形象持久化隔离，不执行安装或外部调用。 */
export type Sandbox={id:string;name:string;target:'server'|'desktop';isolation:'container'|'process';network:boolean;timeout:number;directory:string;enabled:boolean};
export type StationTool={id:string;name:string;category:string;adapter:string;target:'server'|'desktop';endpoint:string;credentialRef:string;modelId:string;languages:string[];enabled:boolean};
export type StorageInstance={id:string;name:string;type:string;endpoint:string;bucket:string;region:string;credentialRef:string;directory:string;enabled:boolean};
export type Artifact={id:string;agentId:string;sessionId:string;name:string;content:string;created:string;source:'本地调试记录'};
export const toolCategories=[['search','网页搜索'],['fetch','网页抓取'],['documents','文档处理'],['ocr','OCR']] as const;
export function resolveToolCategory(item:string){
 return toolCategories.find(([id])=>id===item)??toolCategories[0];
}
export const toolAdapters:Record<string,string[]>={search:['Tavily','Brave Search','Bing','Serper','SearXNG','Bocha','Exa','智谱网络搜索','DeepSeek Search','浏览器搜索'],fetch:['DeepSeek Fetch','GLM 网页读取','Playwright → Markdown'],documents:['本地文档解析','MinerU','PaddleOCR','Doc2x','Mistral','Open MinerU','MarkItDown','anydoc'],ocr:['System OCR','PaddleOCR','本地 PaddleOCR','Tesseract OCR','Mistral']};
export function initialStation(){return {sandboxes:[{id:'server-default',name:'Server · 受限容器',target:'server',isolation:'container',network:false,timeout:30,directory:'/workspace',enabled:true}] as Sandbox[],tools:[] as StationTool[],storage:[{id:'',name:'System LOCAL',type:'local',endpoint:'',bucket:'',region:'',credentialRef:'',directory:'./data/tinybot',enabled:true}] as StorageInstance[],artifacts:[] as Artifact[]};}
export type Station=ReturnType<typeof initialStation>;
export function validateSandbox(s:Sandbox){if(!s.name.trim())return '请填写配置名称';if(!Number.isFinite(s.timeout)||s.timeout<1||s.timeout>600)return '超时范围为 1～600 秒';if(!/^\/[\w./-]+$/.test(s.directory)||s.directory.includes('..'))return '工作目录须为沙箱内绝对路径，不允许父目录跳转';return '';}
export function validateStorage(s:StorageInstance){if(!s.name.trim())return '请填写实例名称';if(s.type==='local')return /^(\.\/|\/)/.test(s.directory)?'':'本地目录使用绝对路径或 ./ 相对路径';if(!s.bucket.trim())return '请填写 Bucket';try{const u=new URL(s.endpoint);if(!['http:','https:'].includes(u.protocol)||u.username||u.password||u.search||u.hash)throw Error();}catch{return 'Endpoint 使用不带凭据的 HTTP(S) 地址';}return '';}
export function createArtifact(agentId:string,sessionId:string,name:string,content:string):Artifact{if(!agentId||!sessionId||!name.trim()||!content.trim())throw Error('缺少产物内容或会话归属');return {id:crypto.randomUUID(),agentId,sessionId,name:name.trim().replace(/[\\/]/g,'_'),content,created:new Date().toISOString(),source:'本地调试记录'};}

/** 模拟启动会检查当前主机余量；不启动真实进程。 */
export function validateTool(t:StationTool){if(!t.name.trim())return '请填写配置名称';if(!Object.hasOwn(toolAdapters,t.category)||!toolAdapters[t.category].includes(t.adapter))return '请选择当前类别的适配器';if(t.adapter==='System OCR'&&t.target!=='desktop')return '此适配器需要 Desktop 原生宿主';return '';}
