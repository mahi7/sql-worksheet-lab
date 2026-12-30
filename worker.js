importScripts('vendor/sql-wasm.js','data.js');
let db, SQL;
const ready = initSqlJs({locateFile: f => 'vendor/'+f}).then(engine => SQL=engine);
function schema(){
  const tables = db.exec("SELECT name,type FROM sqlite_master WHERE type IN ('table','view') AND name NOT LIKE 'sqlite_%' ORDER BY name");
  return (tables[0]?.values || []).map(([name,type])=>{
    const quoted='"'+name.replaceAll('"','""')+'"';
    const fields=db.exec('PRAGMA table_info('+quoted+')')[0]?.values||[];
    let count=null;
    if(type==='table') count=db.exec('SELECT COUNT(*) FROM '+quoted)[0]?.values[0][0];
    return {name,type,count,fields:fields.map(f=>({name:f[1],type:f[2]||'ANY',pk:!!f[5]}))};
  });
}
function collect(query, source, cap=1000) {
  let results=[], statements=0, changes=0;
  for(const stmt of source.iterateStatements(query)){
    statements++;
    const cols=stmt.getColumnNames(), rows=[];
    let count=0, truncated=false;
    while(stmt.step()){
      count++;
      if(rows.length<cap) rows.push(stmt.get().map(v=>v instanceof Uint8Array ? '[BLOB '+v.length+' bytes]' : v));
      else{truncated=true;break;}
    }
    if(cols.length)results.push({columns:cols,rows,truncated});
    else changes+=source.getRowsModified();
  }
  return {results,statements,changes};
}
function equivalent(a,b,ordered){
  if(!a||!b||a.truncated||b.truncated||a.columns.length!==b.columns.length||a.rows.length!==b.rows.length)return false;
  const aa=a.rows.map(r=>JSON.stringify(r)),bb=b.rows.map(r=>JSON.stringify(r));
  if(!ordered){aa.sort();bb.sort()}
  return aa.every((v,i)=>v===bb[i]);
}
onmessage=async({data:m})=>{
 try{
  await ready;
  if(m.kind==='reset'){
    if(db)db.close();db=new SQL.Database();db.run('PRAGMA foreign_keys=ON;');
    if(DATASETS[m.dataset].sql)db.run(DATASETS[m.dataset].sql);
    postMessage({id:m.id,schema:schema(),kind:m.kind});
  }else if(m.kind==='run'){
    let start=performance.now(), output=collect(m.query,db), elapsed=performance.now()-start;
    let passed=null;
    if(m.challenge!==null && m.challenge!==undefined){
      const lesson=DATASETS[m.dataset].challenges[m.challenge], ref=new SQL.Database();
      try{ref.run(DATASETS[m.dataset].sql);const expected=collect(lesson.solution,ref).results.at(-1);passed=equivalent(output.results.at(-1),expected,lesson.ordered)}finally{ref.close()}
    }
    postMessage({id:m.id,kind:m.kind,...output,elapsed,schema:schema(),passed});
  }
 }catch(e){let s=[];try{if(db)s=schema()}catch{}postMessage({id:m.id,kind:m.kind,error:e.message||String(e),schema:s})}
}
