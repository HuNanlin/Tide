// Inline the local modules so the single-file edition also works over file://.
const fs=require('node:fs'),path=require('node:path');
const read=name=>fs.readFileSync(path.resolve(__dirname,name),'utf8');
const three=read('../vendor/three.module.js');
const license=read('../vendor/THREE-LICENSE.txt');
const wrap=(name,fn)=>'const '+fn+'=(()=>{\n'+read(name+(name==='calendar'?'.mjs':'.js')).replace(/^\uFEFF/,'').replace(/^export /gm,'')+'\nreturn '+fn+';})();\n';
const files={patron:'patronCabinet',keepsakes:'keepsakes',context:'localInteractions',headland:'headland',shows:'coastShows',calendar:'createProgram',extensions:'createExtensions',festival:'festival',resort:'resort',activities:'activities',ocean:'createOcean',house:'createHouse',nature:'createNature',pier:'buildPier',interface:'hud',visitors:'visitors',climate:'climate',walk:'shorelinePaths',ambience:'shorelineAudio',traveler:'traveler'};
const js='/* '+license+' */\nconst THREE=(()=>{\n'+three.replace(/^export \{/m,'return {')+'\n})();\n'+Object.entries(files).map(([name,fn])=>wrap(name,fn)).join('')+'\n'+read('main.js').replace(/^import .*;$/gm,'');
const html=read('index.html').replace('<link rel="stylesheet" href="/cove/sea.css">',()=>'<style>'+read('sea.css')+'</style>').replace('<script type="module" src="/cove/main.js"></script>',()=>'<script type="module">\n'+js+'\n</script>');
const solo=process.argv.includes('--pages');
const file=solo?'pages/index.html':'Tide.html';
const page=solo?html.replace('<html lang="zh-CN">','<html lang="zh-CN" data-solo>')
 .replace('<head>', `<head>\n<meta http-equiv="Content-Security-Policy" content="connect-src 'none'">`):html;
if(solo&&!page.includes('<html lang="zh-CN" data-solo>'))throw Error('Missing solo marker');
const out=path.resolve(__dirname,'..',file);
fs.mkdirSync(path.dirname(out),{recursive:true});
fs.writeFileSync(out,page);
console.log(file,Buffer.byteLength(page));
