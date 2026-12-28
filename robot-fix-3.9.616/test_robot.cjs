const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const src=fs.readFileSync('patched/main.js','utf8');
const block=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)+a.length));
(async()=>{
// Run actual embedded pagination code with DOM fixture; all 26 pages, short final page.
let n=1;const total=638;let currentRows=()=>Array.from({length:Math.min(25,total-(n-1)*25)},(_,i)=>({innerText:'KDV1 '+String(1000000000+(n-1)*25+i)+' Firma Onaylandı',querySelectorAll:()=>[]}));
const pager={innerText:'Sayfa '+n+' / 26',id:'pager',className:'pagination',getAttribute:()=>null,parentElement:null};
const ctrl={innerText:'Sonraki Sayfa',className:'next',get disabled(){return n===26},getAttribute:k=>k==='aria-label'?'Sonraki Sayfa':null,getBoundingClientRect:()=>({width:10,height:10}),closest:()=>null,matches:()=>true,parentElement:pager,click:()=>n++};
const doc={get body(){return {innerText:'Sayfa '+n+' / 26 '+((n-1)*25+1)+' - '+Math.min(n*25,total)+' / '+total}},querySelectorAll(sel){if(sel.includes('tbody tr'))return currentRows();if(sel==='input'||sel==='select')return [];if(sel.includes('seek-next')&&sel.startsWith('.ui-icon'))return [];if(sel.includes('[aria-current'))return [];return [ctrl]}};
const frame={url:'https://ebeyanname.gib.gov.tr/list'};
const ctx=vm.createContext({seen:new Set(),document:doc,Set,Date,console,URL,require:()=>({typeMatcher:()=>null}),gibRobotFrames:()=>[frame],gibRobotExecute:async(_fr,s)=>vm.runInContext(s,ctx),gibRobotWait:async()=>{},gibRobotWaitLoad:async()=>{},gibRobotEmit:()=>{},gibTypeLabel:()=>'',browser:{_gibCancelled:false,isDestroyed:()=>false}});
vm.runInContext(block('async function gibRobotNextResultPage','async function gibRobotSavePagingDiagnostics'),ctx);
for(let page=1;page<=26;page++){let res=await vm.runInContext('gibRobotNextResultPage(browser,seen)',ctx,{timeout:1000}).catch(e=>{throw e});if(page<26)assert(res.clicked,JSON.stringify({page,res}));else assert(res.finished,JSON.stringify({page,res}));assert.equal(res.expectedTotal,total);}
})().catch(e=>{console.error(e);process.exitCode=1});
(async()=>{
let page=0;const ctx=vm.createContext({require:()=>({typeMatcher:()=>null}),gibRobotEmit:()=>{},gibTypeLabel:()=>'',gibRobotWait:async()=>{},gibRobotWaitLoad:async()=>{},gibRobotScanPage:async()=>({found:true,records:Array.from({length:25},(_,i)=>({recordId:'id-'+(page*25+i),record_text:'Firma '+i,tax_number:'1000000000',declarationType:'MUHSGK',documentTargets:{},approved:true}))}),gibRobotNextResultPage:async()=>{page++;return {clicked:page<26,finished:page===26,expectedTotal:650}},browser:{isDestroyed:()=>false}});
vm.runInContext(block('async function gibRobotCollectRecords','async function gibRobotNextResultPage'),ctx);
const x=await vm.runInContext('gibRobotCollectRecords(browser,{all_taxpayers:true,company_name:"Tüm mükellefler"})',ctx);assert.equal(x.records.length,650);assert.equal(x.partial,false);assert.equal(x.records[649].sourcePage,26);console.log('PASS: 26 pages / 650 distinct declarations through real collector');
})().catch(e=>{console.error(e);process.exitCode=1});
(async()=>{
let clicks=0;
const icons=['pdfb.gif','pdft.gif','pdf_s.gif','pdf_h.gif','mail.gif'];
const act=icons.map((icon,i)=>{const img={tagName:'IMG',getAttribute:k=>k==='src'?'/img/'+icon:null,innerText:'',querySelectorAll:()=>[]};const a={tagName:'A',href:'https://ebeyanname.gib.gov.tr/'+i,innerText:'',getAttribute:k=>k==='href'?'/pdf/'+i:null,querySelectorAll:()=>[img],click:()=>clicks++};img.closest=()=>a;a.closest=()=>a;return a;});
const cells=['MUHSGK','1000000000','Test Firma Sanayi','11/2026 - 11/2026','25.12.2026','Onaylandı'].map(innerText=>({innerText}));
const head={innerText:'Beyanname Türü VKN Ünvan Dönem Yükleme Tarihi Durum',querySelectorAll:()=>['Beyanname Türü','VKN','Ünvan','Dönem','Yükleme Tarihi','Durum'].map(innerText=>({innerText}))};
const tbl={querySelectorAll:()=>[head]};
const row={innerText:cells.map(c=>c.innerText).join(' '),closest:()=>tbl,getAttribute:k=>k==='data-id'?'id123':null,querySelectorAll:q=>q==='*'?[]:q==='td,[role="gridcell"]'?cells:q.includes('tbody')||q.startsWith('tr,')?[]:act};
const frame={url:'https://ebeyanname.gib.gov.tr/list'};
const doc={body:{innerText:'Beyanname Ara'},querySelectorAll:q=>q.startsWith('tbody tr')?[row]:q.startsWith('a,button')?act:[]};
const ctx=vm.createContext({document:doc,location:{href:frame.url},URL,Date,Set,Map,console,gibRobotFrames:()=>[frame],gibRobotExecute:async(_fr,s)=>vm.runInContext(s,ctx),gibRobotWait:async()=>{},gibRobotEmit:()=>{},browser:{webContents:{getURL:()=>frame.url},isDestroyed:()=>false}});
vm.runInContext(block('async function gibRobotScanPage','// 3.9.381'),ctx);
const r=await vm.runInContext('gibRobotScanPage(browser,{all_taxpayers:true,collect_only:true})',ctx);
assert(r.found,JSON.stringify(r));assert.equal(clicks,0);assert.equal(r.tax_number,'1000000000');assert.equal(r.filingDate,'2026-12-25');assert.deepEqual(Object.keys(r.documentTargets).sort(),['beyan','sgkBildirge','sgkFolder','sgkTahakkuk','tahakkuk'].sort());assert(r.documentTargets.beyan.href.startsWith('https://ebeyanname.gib.gov.tr/'));console.log('PASS: actual GIB icon mapping, taxpayer/date, zero clicks during inspection');
})().catch(e=>{console.error(e);process.exitCode=1});
