/* An independent database per run keeps the main Playground and lesson attempts safe. */
importScripts('vendor/sql-wasm.js','data.js','course-data.js');
let SQL;
const engine = initSqlJs({locateFile:f=>'vendor/'+f}).then(s=>SQL=s);
function fresh(lesson){
  const db=new SQL.Database();
  try{
    db.run('PRAGMA foreign_keys=ON;');
    if(DATASETS[lesson.dataset].sql)db.run(DATASETS[lesson.dataset].sql);
    if(lesson.setup)db.run(lesson.setup);
    return db;
  }catch(err){db.close();throw err}
}
function collect(db,sql){
  const results=[];let statements=0,changes=0;
  for(const stmt of db.iterateStatements(sql)){
    statements++;
    const columns=stmt.getColumnNames(),rows=[];
    let truncated=false;
    while(stmt.step()){
      if(columns.length){
        if(rows.length>=1000){truncated=true;break}
        rows.push(stmt.get().map(v=>v instanceof Uint8Array?'[BLOB '+v.length+' bytes]':v));
      }
    }
    if(columns.length)results.push({columns,rows,truncated});
    else changes+=db.getRowsModified();
  }
  return {results,statements,changes};
}
function equivalent(a,b,ordered){
  if(!a||!b||a.truncated||b.truncated||a.columns.length!==b.columns.length||a.rows.length!==b.rows.length)return false;
  // Compare row values, not aliases; respect duplicates and required ordering.
  const x=a.rows.map(r=>JSON.stringify(r)),y=b.rows.map(r=>JSON.stringify(r));
  if(!ordered){x.sort();y.sort()}
  return x.every((v,i)=>v===y[i]);
}
onmessage=async({data:m})=>{
  let db,ref;
  try{
    await engine;
    const lesson=COURSE_LESSONS.find(l=>l.id===m.lessonId);
    if(!lesson)throw Error('Lesson not found.');
    db=fresh(lesson);
    const time=performance.now(), output=collect(db,m.query), elapsed=performance.now()-time;
    let passed=null;
    if(m.mode==='exercise'){
      ref=fresh(lesson);
      const expected=collect(ref,lesson.solution);
      passed=equivalent(output.results.at(-1),expected.results.at(-1),!!lesson.ordered);
    }
    postMessage({id:m.id,...output,elapsed,passed});
  }catch(e){postMessage({id:m.id,error:e.message||String(e)})}
  finally{if(db)db.close();if(ref)ref.close()}
};
