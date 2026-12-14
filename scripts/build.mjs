import {build} from 'esbuild';
import {mkdir,writeFile,cp,rm} from 'node:fs/promises';
await rm('dist/assets',{recursive:true,force:true});
await mkdir('dist',{recursive:true});
await rm('dist/licenses/laoa-grokbot-LICENSE.txt',{force:true});
await rm('dist/licenses/laoa-grokbot-ORIGIN.md',{force:true});
await rm('dist/licenses/recorder-LICENSE.txt',{force:true});
// 浏览器验证夹具由测试脚本临时生成，正常构建不携带测试入口。
await rm('dist/checks',{recursive:true,force:true});
await mkdir('dist/licenses',{recursive:true});
await cp('src/vendor/base_colors','dist/licenses/base-colors',{recursive:true});
await cp('src/vendor/weknora/LICENSE','dist/licenses/weknora-LICENSE.txt');
await cp('src/vendor/weknora/NOTICE.md','dist/licenses/weknora-NOTICE.md');
await cp('src/vendor/traditional_742','dist/licenses/traditional-742',{recursive:true});
await cp('src/vendor/chinese_colors/LICENSE.md','dist/licenses/chinacolor-MIT.txt');
await cp('src/vendor/extended_colors/color-names-MIT.txt','dist/licenses/color-names-MIT.txt');
await cp('src/vendor/extended_colors/ral-colors-MIT.txt','dist/licenses/ral-colors-MIT.txt');
await cp('reference/console/UNICODE-LICENSE.txt','dist/licenses/UNICODE-LICENSE.txt');
await cp('public/audio','dist/audio',{recursive:true});
await mkdir('dist/images',{recursive:true});
await cp('public/images/agent-admin-icon.svg','dist/images/agent-admin-icon.svg');
await cp('public/fonts','dist/fonts',{recursive:true});
await build({entryPoints:['src/main.tsx','src/compare.tsx','src/public_app.tsx'],bundle:true,outdir:'dist/assets',minify:true,jsx:'automatic',target:'es2022',legalComments:'linked',define:{'process.env.NODE_ENV':'"production"'}});
const entries=[
 ['index.html','main','Agent Admin UI · 智能体管理控制台','',''],
 ['web/index.html','main','Agent Admin UI · Web','../','web'],
 ['desktop/index.html','main','Agent Admin UI · Desktop','../','desktop'],
 ['tablet/index.html','main','Agent Admin UI · Tablet','../','ipad'],
 ['mobile/index.html','main','Agent Admin UI · Mobile','../','android'],
 ['sign-in.html','public_app','Agent Admin UI · 登录','',''],
 ['welcome.html','public_app','Agent Admin UI','',''],
 ['compare.html','compare','Agent Admin UI · 四端交互预览','',''],
];
for(const [file,entry,title,prefix,host] of entries){
 if(file.includes('/'))await mkdir(`dist/${file.split('/')[0]}`,{recursive:true});
 const startup=entry==='main'?' data-console-booting':'';
 const startupStyle=entry==='main'?`<style>
html[data-console-booting],html[data-console-booting] body{background:var(--bg,Canvas);color:var(--text,CanvasText)}
html[data-console-booting] #root{visibility:hidden}
html[data-console-booting] body::after{content:"";position:fixed;inset:calc(50% - 10px) auto auto calc(50% - 10px);width:20px;height:20px;border:2px solid var(--line);border-top-color:var(--accent);border-radius:50%;animation:console-startup .8s linear infinite}
html[data-console-booting]:not([data-system-theme]) body::after{visibility:hidden}
@keyframes console-startup{to{transform:rotate(360deg)}}
@media(prefers-reduced-motion:reduce){html[data-console-booting] body::after{animation:none}}
</style>`:'';
 await writeFile(`dist/${file}`,`<!doctype html><html lang="zh-CN"${startup}${host?` data-console-host="${host}"`:''}><head><meta charset="UTF-8"><link rel="icon" href="${prefix}images/agent-admin-icon.svg"><meta name="viewport" content="width=device-width, initial-scale=1.0"><meta name="color-scheme" content="light dark"><title>${title}</title>${startupStyle}<link rel="stylesheet" href="${prefix}fonts/theme-fonts.css"><link rel="stylesheet" href="${prefix}assets/${entry}.css"></head><body><div id="root"></div><script src="${prefix}assets/${entry}.js"></script></body></html>`);
}
console.log('Built Web / Desktop / Pad / Mobile entries and side-by-side comparison preview.');
