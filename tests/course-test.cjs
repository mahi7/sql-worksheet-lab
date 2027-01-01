const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const dist=path.join(__dirname,'..');
const messages=[];
const ctx=vm.createContext({console,performance,Uint8Array,importScripts(){},initSqlJs:opt=>require(path.join(dist,'vendor/sql-wasm.js'))({...opt,locateFile:f=>path.join(dist,'vendor',f)}),postMessage:m=>messages.push(m),onmessage:null});
for(const f of ['data.js','course-data.js','course-worker.js'])vm.runInContext(fs.readFileSync(path.join(dist,f),'utf8'),ctx,{filename:f});
(async()=>{
 const lessons=vm.runInContext('COURSE_LESSONS',ctx);
 assert.equal(lessons.length,45);assert.equal(new Set(lessons.map(l=>l.id)).size,lessons.length);
 let count=0;
 for(const l of lessons){
  for(const mode of ['example','exercise']){
   await ctx.onmessage({data:{id:++count,lessonId:l.id,mode,query:mode==='example'?l.example:l.solution}});
   const got=messages.pop();assert.ok(!got.error,l.id+' '+mode+': '+got.error);assert.ok(got.results?.length,l.id+' '+mode+' has no result');
   if(mode==='exercise')assert.equal(got.passed,true,l.id+' correct solution rejected');
  }
 }
 await ctx.onmessage({data:{id:++count,lessonId:'where',mode:'exercise',query:'SELECT name, marks FROM students WHERE marks>1000;'}});
 assert.equal(messages.pop().passed,false,'Wrong answer accepted');
 await ctx.onmessage({data:{id:++count,lessonId:'where',mode:'exercise',query:'SELECT invalid_column FROM students;'}});
 assert.ok(messages.pop().error,'Invalid query should return an error');
 await ctx.onmessage({data:{id:++count,lessonId:'where',mode:'example',query:'DELETE FROM enrollments; DELETE FROM students; SELECT * FROM students;'}});
 assert.equal(messages.pop().results.at(-1).rows.length,0);
 await ctx.onmessage({data:{id:++count,lessonId:'relational',mode:'example',query:'SELECT * FROM students;'}});
 assert.equal(messages.pop().results.at(-1).rows.length,10,'fresh lesson DB not restored');
 console.log('PASS: 45 worked examples + 45 exercise solutions; wrong-answer handling, SQL error handling and data isolation.');
})().catch(e=>{console.error(e);process.exitCode=1});
