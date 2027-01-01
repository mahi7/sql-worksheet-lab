'use strict';
const $=s=>document.querySelector(s);
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem('sql-lab-'+key))??fallback}catch{return fallback}};
const save=(key,value)=>{try{localStorage.setItem('sql-lab-'+key,JSON.stringify(value))}catch{}};
let dataset='campus',challengeIndex=null,progress=read('progress',{}),history=read('history',[]),worker=null,pending=null,ready=false,requestId=0,results=[],resultIndex=0,schema=[],expanded=new Set(['students']),toastTimer,activeTab='result',feedback='',hintShown=false;
const query=$('#query'),highlight=$('#highlight'),lines=$('#lines');
const keywords=new Set('SELECT DISTINCT FROM WHERE GROUP BY ORDER ASC DESC HAVING LIMIT OFFSET AS JOIN LEFT RIGHT INNER OUTER CROSS ON UNION ALL INTERSECT EXCEPT WITH RECURSIVE CREATE TABLE VIEW INSERT INTO VALUES UPDATE SET DELETE DROP ALTER ADD COLUMN PRIMARY KEY FOREIGN REFERENCES NOT NULL UNIQUE DEFAULT CHECK IF EXISTS AND OR IN IS LIKE BETWEEN CASE WHEN THEN ELSE END CAST OVER PARTITION RANK DENSE_RANK ROW_NUMBER COUNT SUM AVG MIN MAX ROUND COALESCE TRANSACTION BEGIN COMMIT ROLLBACK PRAGMA EXPLAIN INDEX'.split(' '));
const tokenPattern=/(--[^\n]*|\/\*[\s\S]*?\*\/|'(?:''|[^'])*'|"(?:""|[^"])*"|`(?:``|[^`])*`|\b\d+(?:\.\d+)?\b|\b[A-Za-z_][A-Za-z_0-9]*\b)/g;
function toast(text){const t=$('#toast');t.textContent=text;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),2600)}
function paint(){
 const value=query.value;highlight.replaceChildren();let last=0;
 for(const match of value.matchAll(tokenPattern)){
  highlight.append(document.createTextNode(value.slice(last,match.index)));
  const t=match[0],cls=t.startsWith('--')||t.startsWith('/*')?'comment':t.startsWith("'")?'str':/^\d/.test(t)?'num':keywords.has(t.toUpperCase())?'kw':null;
  highlight.append(cls?el('span',cls,t):document.createTextNode(t));last=match.index+t.length;
 }
 highlight.append(document.createTextNode(value.slice(last)+'\n'));
 lines.textContent=value.split('\n').map((_,i)=>i+1).join('\n');syncScroll();
}
function syncScroll(){highlight.scrollTop=query.scrollTop;highlight.scrollLeft=query.scrollLeft;lines.scrollTop=query.scrollTop}
function setQuery(text){query.value=text;paint();save('draft-'+dataset,text)}
query.addEventListener('input',()=>{paint();save('draft-'+dataset,query.value)});
query.addEventListener('scroll',syncScroll);query.addEventListener('keydown',e=>{
 if(e.key==='Tab'){e.preventDefault();query.setRangeText('  ',query.selectionStart,query.selectionEnd,'end');paint()}
 if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();run()}
});
document.addEventListener('keydown',e=>{if(e.target!==query&&(e.ctrlKey||e.metaKey)&&e.key==='Enter'&&!$('#playground').hidden){e.preventDefault();run()}});
function page(name){for(const id of ['playground','practice','reference','course'])$('#'+id).hidden=id!==name;document.querySelectorAll('.nav').forEach(b=>{b.classList.toggle('active',b.dataset.page===name);b.setAttribute('aria-current',b.dataset.page===name?'page':'false')});if(name==='practice')renderPractice();if(name==='reference')renderReference();if(name==='course'&&typeof renderCourse==='function')renderCourse();document.body.classList.toggle('course-active',name==='course')}
document.querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>page(b.dataset.page));document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>page(b.dataset.go));$('.brand').onclick=e=>{e.preventDefault();page('course')};
function tab(name){activeTab=name;$('#result').hidden=name!=='result';$('#history').hidden=name!=='history';document.querySelectorAll('.result-tab').forEach(b=>{b.classList.toggle('active',b.dataset.tab===name);b.setAttribute('aria-pressed',String(b.dataset.tab===name))});$('#export').disabled=name!=='result'||!results.length;if(name==='history')renderHistory()}
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>tab(b.dataset.tab));
function buttonState(){const b=$('#run');b.disabled=!ready||!!pending;b.replaceChildren(el('span','',pending?.kind==='run'?'•':'▶'),document.createTextNode(pending?.kind==='run'?' Running…':' Run query'));$('#reset').disabled=!!pending;$('#dataset').disabled=!!pending}
function initWorker(){if(worker)worker.terminate();worker=new Worker('worker.js');worker.onmessage=e=>handle(e.data);worker.onerror=e=>{if(pending)clearTimeout(pending.timer);pending=null;ready=false;buttonState();showError('SQL engine could not start. Refresh the page to retry.');console.error(e.message)}}
function send(kind,extra){const id=++requestId;let timer=setTimeout(()=>{pending=null;initWorker();ready=false;showError('Execution exceeded the time limit. The database is being restored to its original sample data.');toast('Query timed out; database reset');resetDatabase(false,false)},kind==='reset'?18000:5000);pending={id,kind,timer};buttonState();worker.postMessage({id,kind,dataset,...extra})}
function resetDatabase(loadStarter=true,autoRun=false){
 if(pending)return;ready=false;if(loadStarter){setQuery(DATASETS[dataset].starter);challengeIndex=null;feedback='';hintShown=false}
 if(!worker)initWorker();results=[];resultIndex=0;schema=[];renderSchema();renderLearning();tab('result');$('#result').replaceChildren(el('div','empty-state','Preparing database…'));
 send('reset',{autoRun});pending.autoRun=autoRun;
}
function handle(m){
 if(!pending||pending.id!==m.id)return;const task=pending;clearTimeout(task.timer);pending=null;
 if(m.kind==='reset'){ready=!m.error;schema=m.schema;renderSchema();buttonState();if(m.error){showError(m.error);return}$('#result').replaceChildren(el('div','empty-state','Ready. Run a query to see results.'));if(task.autoRun)run();return}
 schema=m.schema||schema;renderSchema();ready=true;buttonState();
 const submitted=task.query;history.unshift({query:submitted,dataset,ok:!m.error,time:Date.now()});history=history.slice(0,30);save('history',history);renderHistory();
 if(m.error){showError(m.error);if(challengeIndex!==null){feedback='Fix the query error and try again.';renderLearning()}return}
 results=m.results;resultIndex=Math.max(0,results.length-1);renderResults(m);if(challengeIndex!==null&&m.passed!==null){if(m.passed){progress[dataset+':'+challengeIndex]=true;save('progress',progress);feedback='✓ Correct! Exercise completed.';toast('Exercise completed!')}else feedback='Not quite. Check the required columns and rows.';renderLearning()}
}
function run(){if(!ready||pending)return;let text=query.value.trim();if(!text){toast('Write a SQL query first.');return}if(text.length>30000){toast('Please keep queries under 30,000 characters.');return}tab('result');$('#result').replaceChildren(el('div','empty-state','Executing SQL…'));results=[];$('#export').disabled=true;send('run',{query:text,challenge:challengeIndex});pending.query=text}
function showError(msg){results=[];$('#result').replaceChildren(el('div','result-summary error','⚠ Query error'),el('div','error-box',msg));$('#export').disabled=true;tab('result')}
function renderSchema(){
 $('#dataset-description').textContent=DATASETS[dataset].description;$('#tableCount').textContent=schema.length;const target=$('#schema');target.replaceChildren();
 if(!schema.length){target.append(el('p','muted','No tables yet. Create one with SQL.'));return}
 for(const t of schema){
  const group=el('div','table-group'),row=el('button','table-row');row.type='button';row.setAttribute('aria-expanded',String(expanded.has(t.name)));row.append(el('span','triangle',expanded.has(t.name)?'▼':'▶'),el('span','table-icon','▦'),el('span','table-name',t.name),el('span','row-count',t.count===null?'view':t.count+' rows'));
  row.onclick=()=>{if(expanded.has(t.name))expanded.delete(t.name);else expanded.add(t.name);renderSchema()};group.append(row);
  if(expanded.has(t.name)){const list=el('div','col-list');for(const f of t.fields){const r=el('div','column-row');r.append(el('span',f.pk?'pk':'muted',f.pk?'◆':'·'),el('span','colname',f.name),el('small','',f.type));list.append(r)}const p=el('button','preview-table','Preview table');p.onclick=()=>{loadQuery('SELECT * FROM "'+t.name.replaceAll('"','""')+'" LIMIT 100;',true)};list.append(p);group.append(list)}target.append(group);
 }
}
let lastRunMeta={};
function renderResults(meta){if(meta)lastRunMeta=meta;const target=$('#result');target.replaceChildren();const summary=el('div','result-summary');summary.append(el('span','success','✓ Query successful'),el('span','',lastRunMeta.elapsed?.toFixed(1)+' ms'),el('span','',lastRunMeta.statements+' statement'+(lastRunMeta.statements===1?'':'s')));
 if(!results.length){summary.append(el('span','',lastRunMeta.changes+' row changes'));target.append(summary,el('div','empty-state','Statement executed successfully. No tabular results.'));$('#export').disabled=true;return}
 const result=results[resultIndex];summary.append(el('span','',result.rows.length+(result.truncated?'+':'')+(result.rows.length===1&&!result.truncated?' row':' rows')));target.append(summary);
 if(results.length>1){const select=el('select','result-select');select.setAttribute('aria-label','Result set');results.forEach((r,i)=>{const op=el('option','','Result '+(i+1)+' · '+r.rows.length+' rows');op.value=i;select.append(op)});select.value=resultIndex;select.onchange=()=>{resultIndex=+select.value;renderResults()};target.append(select)}
 const scroll=el('div','table-scroll'),table=el('table'),thead=el('thead'),hr=el('tr');hr.append(el('th','rownum','#'));for(const c of result.columns)hr.append(el('th','',c));thead.append(hr);table.append(thead);
 const tbody=el('tbody');result.rows.forEach((row,i)=>{const tr=el('tr');tr.append(el('td','rownum',i+1));row.forEach(v=>tr.append(el('td',v===null?'null':'',v===null?'NULL':String(v))));tbody.append(tr)});table.append(tbody);scroll.append(table);target.append(scroll);
 if(!result.rows.length)target.append(el('div','empty-state','No rows matched your query.'));if(result.truncated)target.append(el('div','result-summary','Showing the first 1,000 rows. Add a LIMIT or filter to narrow results.'));$('#export').disabled=activeTab!=='result';
}
function renderHistory(){const target=$('#history');target.replaceChildren();$('#historyCount').textContent=history.length?'('+history.length+')':'';if(!history.length){target.append(el('div','empty-state','Run a query to start your history.'));return}for(const h of history){const entry=el('div','history-entry');const status=el('span',h.ok?'success':'error',h.ok?'✓':'!');const b=el('button','',h.query.replace(/\s+/g,' '));b.title=h.query;b.onclick=()=>{if(pending){toast('Wait for the current query.');return}if(h.dataset!==dataset){changeDataset(h.dataset,false);setQuery(h.query);page('playground');tab('result')}else loadQuery(h.query,false)};const time=el('time','',DATASETS[h.dataset]?.name+' · '+new Date(h.time).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}));entry.append(status,b,time);target.append(entry)}}
function challengeKey(i){return dataset+':'+i}
function challengeLevel(level){return el('span','level '+level.toLowerCase(),level)}
function renderLearning(){
 const d=DATASETS[dataset],done=d.challenges.filter((_,i)=>progress[challengeKey(i)]).length,total=d.challenges.length;$('#progressText').textContent=done+' / '+total;$('#progressBar').style.width=(total?100*done/total:0)+'%';const target=$('#current-challenge');target.replaceChildren();
 if(!total){target.append(el('h3','','Create your own database'),el('p','','Start with CREATE TABLE, then INSERT and SELECT.'));}else{
  const i=challengeIndex??Math.max(0,d.challenges.findIndex((_,i)=>!progress[challengeKey(i)])),c=d.challenges[i];target.append(challengeLevel(c.level),el('h3','',c.name),el('p','',c.prompt));
  const b=el('button','primary',challengeIndex===i?'Run & check answer':'Try exercise');b.disabled=!!pending;b.onclick=()=>challengeIndex===i?run():startChallenge(i);target.append(b);
  const actions=el('div','challenge-actions');const hint=el('button','small-btn',hintShown?'Hide hint':'Show hint');hint.onclick=()=>{hintShown=!hintShown;renderLearning()};const all=el('button','small-btn','All exercises');all.onclick=()=>page('practice');actions.append(hint,all);target.append(actions);
  if(hintShown)target.append(el('div','hint-box',c.hint));if(challengeIndex===i){const quit=el('button','small-btn','Exit exercise');quit.onclick=()=>{challengeIndex=null;feedback='';hintShown=false;renderLearning()};target.append(quit);if(feedback)target.append(el('div','challenge-status '+(progress[challengeKey(i)]?'success':''),feedback));const sol=el('button','small-btn','Load solution');sol.onclick=()=>{setQuery(c.solution);toast('Solution loaded. Run to see the result.')};target.append(sol)}
 }
 const ex=$('#examples');ex.replaceChildren();d.examples.forEach(([label,sql])=>{const b=el('button','example-btn');b.append(el('span','code-icon','</>'),el('span','',label));b.onclick=()=>loadQuery(sql,false);ex.append(b)});
}
function startChallenge(i){if(pending){toast('Wait for the database to be ready.');return}challengeIndex=i;hintShown=false;feedback='';setQuery(DATASETS[dataset].challenges[i].starter);page('playground');tab('result');renderLearning();query.focus()}
function renderPractice(){const target=$('#practiceGrid');target.replaceChildren();for(const [key,d] of Object.entries(DATASETS)){d.challenges.forEach((c,i)=>{const card=el('article','exercise-card');card.append(challengeLevel(c.level),el('h3','',c.name),el('p','',d.name+' · '+c.prompt));if(progress[key+':'+i])card.append(el('span','success','✓ Completed'));const b=el('button','secondary','Start exercise');b.onclick=()=>{if(pending){toast('Wait for the database to be ready.');return}if(dataset!==key){changeDataset(key,false);challengeIndex=i;setQuery(c.starter);renderLearning();page('playground')}else startChallenge(i)};card.append(b);target.append(card)})}}
const reference=[
 ['SELECT','Read data from a table.','SELECT name, marks\nFROM students;'],
 ['WHERE','Filter rows using a condition.','SELECT * FROM students\nWHERE marks >= 80;'],
 ['ORDER BY','Sort results ascending or descending.','SELECT name, marks\nFROM students\nORDER BY marks DESC;'],
 ['GROUP BY','Summarize rows into groups.','SELECT department, COUNT(*)\nFROM students\nGROUP BY department;'],
 ['HAVING','Filter aggregated groups.','SELECT department, AVG(marks)\nFROM students\nGROUP BY department\nHAVING AVG(marks) > 80;'],
 ['JOIN','Combine related tables.','SELECT s.name, e.grade\nFROM students s\nJOIN enrollments e\nON s.student_id = e.student_id;'],
 ['SUBQUERY','Use a query inside another query.','SELECT name, marks\nFROM students\nWHERE marks > (SELECT AVG(marks) FROM students);'],
 ['CREATE TABLE','Define a new table and its columns.','CREATE TABLE IF NOT EXISTS projects (id INTEGER PRIMARY KEY, title TEXT);'],
 ['INSERT','Add new rows to a table.',"CREATE TABLE IF NOT EXISTS projects (id INTEGER PRIMARY KEY, title TEXT);\nINSERT INTO projects (title) VALUES ('SQL Lab');\nSELECT * FROM projects;"],
 ['UPDATE','Change existing rows. Use WHERE to target rows.','UPDATE students\nSET marks = 89\nWHERE student_id = 1;\nSELECT * FROM students;'],
 ['DELETE','Remove matching rows. Reset to restore sample data.','DELETE FROM enrollments WHERE enrollment_id = 12;\nSELECT * FROM enrollments;'],
 ['CTE','Name a temporary query using WITH.','WITH toppers AS (\n  SELECT * FROM students WHERE marks >= 85\n)\nSELECT * FROM toppers;']
];
function renderReference(){const target=$('#referenceGrid');target.replaceChildren();for(const [name,desc,sql] of reference){const card=el('article','ref-card');card.append(el('h3','',name),el('p','',desc),el('pre','',sql));const b=el('button','secondary','Try in worksheet');b.onclick=()=>{if(pending){toast('Wait for the current query.');return}if(dataset!=='campus')changeDataset('campus',false);loadQuery(sql,false)};card.append(b);target.append(card)}}
function loadQuery(sql,execute=false){if(pending && execute){toast('Wait for the current query.');return}challengeIndex=null;feedback='';hintShown=false;setQuery(sql);page('playground');tab('result');renderLearning();query.focus();if(execute)run()}
function changeDataset(key,autoRun=true){if(pending)return;dataset=key;$('#dataset').value=key;expanded=new Set(key==='campus'?['students']:key==='retail'?['products']:[]);resetDatabase(true,autoRun)}
$('#dataset').onchange=e=>changeDataset(e.target.value);$('#reset').onclick=()=>{if(confirm('Reset this database? All table changes will be lost.'))resetDatabase(false,false)};
$('#run').onclick=run;$('#clear').onclick=()=>{setQuery('');query.focus()};
$('#copyQuery').onclick=async()=>{try{await navigator.clipboard.writeText(query.value);toast('Query copied')}catch{query.select();toast('Select and copy the query with Ctrl+C')}};
$('#format').onclick=()=>{let text=query.value.replace(tokenPattern,t=>keywords.has(t.toUpperCase())?t.toUpperCase():t);setQuery(text.trim());toast('SQL keywords formatted')};
$('#export').onclick=()=>{const r=results[resultIndex];if(!r)return;const esc=v=>'"'+String(v??'').replaceAll('"','""')+'"';const csv=[r.columns,...r.rows].map(row=>row.map(esc).join(',')).join('\r\n');const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=el('a');a.href=url;a.download='sql-results.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
function theme(dark){document.body.classList.toggle('dark',dark);$('#theme').textContent=dark?'☀':'☾';save('dark',dark)}
$('#theme').onclick=()=>theme(!document.body.classList.contains('dark'));theme(read('dark',false));
renderHistory();resetDatabase(true,true);
