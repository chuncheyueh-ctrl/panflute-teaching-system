/* 檢查 App 程式的語法：index.html 裡每段 inline <script>，加上 index.html 用 data-src 載入的 js/ 檔案（也確認檔案都在）。
   node tests/e2e/syntax.mjs [檔案]（預設 public/legacy-app/index.html） */
import fs from "node:fs"; import path from "node:path"; import {fileURLToPath} from "node:url";
const file=process.argv[2]||path.resolve(path.dirname(fileURLToPath(import.meta.url)),"../../public/legacy-app/index.html");
const t=fs.readFileSync(file,"utf8");let n=0,bad=0;
const check=(code,where)=>{try{new Function(code.replace(/^\s*import .*$/m,""));n++}catch(e){bad++;console.log("ERR",where,"：",e.message)}};
for(const m of t.matchAll(/<script(?![^>]*src)[^>]*>([\s\S]*?)<\/script>/g))check(m[1],"index.html 第 "+t.slice(0,m.index).split("\n").length+" 行");
for(const m of t.matchAll(/<script[^>]*data-src="([^"]+)"/g)){const f=path.join(path.dirname(file),m[1]);
  if(!fs.existsSync(f)){bad++;console.log("ERR 找不到",m[1]);continue}check(fs.readFileSync(f,"utf8"),m[1])}
for(const m of t.matchAll(/<link[^>]*rel="stylesheet"[^>]*href="([^"]+)"/g))if(!/^https?:/.test(m[1])&&!fs.existsSync(path.join(path.dirname(file),m[1]))){bad++;console.log("ERR 找不到",m[1])}
console.log(bad?`❌ ${bad} 個錯誤`:`✅ ${n} 段 script 語法正確`);process.exit(bad?1:0);
