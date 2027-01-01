'use strict';
/* Course navigation, independent live lab, and local progress. */
let courseCompleted=read('course-progress',{}), courseCurrent=read('course-lesson',COURSE_LESSONS[0].id);
if(!courseCompleted||typeof courseCompleted!=='object'||Array.isArray(courseCompleted))courseCompleted={};
let courseIndex=Math.max(0,COURSE_LESSONS.findIndex(l=>l.id===courseCurrent)),courseMode='example',courseRunId=0,courseJob=null,courseWorker=null,courseInitialized=false;
const courseDrafts=new Map();
const courseQuery=$('#courseQuery'),courseResult=$('#courseResult');
const currentLesson=()=>COURSE_LESSONS[courseIndex];
const savedLesson=()=>courseCompleted[currentLesson().id]===true;
function courseKey(){return currentLesson().id+':'+courseMode}
function updateCourseProgress(){
 const total=COURSE_LESSONS.length,done=COURSE_LESSONS.filter(l=>courseCompleted[l.id]===true).length;
 $('#courseProgressText').textContent=done+' / '+total+' lessons';
 $('#courseProgressBar').style.width=100*done/total+'%';
 $('#courseCurriculumSummary').textContent=COURSE_MODULES.length+' modules · '+total+' lessons';
 $('#courseDone').hidden=!savedLesson();
 $('#courseContinue').textContent=done===total?'Review course':done?'Continue learning':'Start learning';
}
function makeCourseNav(){
 const parent=$('#courseModules');parent.replaceChildren();
 const chooser=$('#courseMobileSelect');chooser.replaceChildren();
 COURSE_MODULES.forEach((module,mi)=>{
  const group=el('details','course-module');group.open=mi===currentLesson().module;
  const summary=el('summary','course-module-summary');summary.append(el('span','course-module-title',module.title),el('span','course-module-count',module.lessons.filter(l=>courseCompleted[l.id]===true).length+'/'+module.lessons.length));
  group.append(summary);
  const list=el('div','course-module-lessons');
  const optgroup=el('optgroup');optgroup.label=module.title;
  COURSE_LESSONS.filter(l=>l.module===mi).forEach(lesson=>{
    const active=lesson.id===currentLesson().id,done=courseCompleted[lesson.id]===true;
    const b=el('button','course-lesson-link'+(active?' active':''));
    b.type='button';b.setAttribute('aria-current',active?'step':'false');
    b.append(el('span','course-lesson-icon'+(done?' complete':''),done?'✓':'○'),el('span','',lesson.title));
    b.onclick=()=>selectCourseLesson(COURSE_LESSONS.indexOf(lesson),true);
    list.append(b);
    const opt=el('option','',lesson.title+(done?' (complete)':''));opt.value=lesson.id;optgroup.append(opt);
  });
  group.append(list);parent.append(group);chooser.append(optgroup);
 });
 chooser.value=currentLesson().id;
}
function courseClearResult(text='Run SQL to see the result here.'){
 courseResult.replaceChildren(el('p','course-result-empty',text));
}
function courseState(busy=false){
 $('#courseRun').disabled=busy;
 $('#courseRun').textContent=busy?'Running SQL…':courseMode==='exercise'?'Run & check answer':'Run example';
 $('#courseResetQuery').disabled=busy;$('#courseSolution').disabled=busy;
 courseQuery.readOnly=busy;
}
function stopCourseJob(){
 if(courseJob){clearTimeout(courseJob.timer);courseJob=null;if(courseWorker)courseWorker.terminate();courseWorker=null}
 courseState(false);
}
function setCourseMode(mode,preserve=true){
 if(preserve)courseDrafts.set(courseKey(),courseQuery.value);
 stopCourseJob();courseMode=mode;
 const lesson=currentLesson(),exercise=mode==='exercise';
 $('#courseExample').setAttribute('aria-pressed',String(!exercise));
 $('#courseExercise').setAttribute('aria-pressed',String(exercise));
 $('#coursePrompt').textContent=exercise?lesson.prompt:'Run this example to see the concept in action. You can edit the SQL and run it again.';
 $('#courseSolution').hidden=!exercise;
 $('#courseLocalNote').textContent=(exercise?'Answer checking compares the final result table, not the exact SQL. ':'')+"Every run starts with fresh lesson data and leaves your Playground unchanged.";
 courseQuery.value=courseDrafts.get(courseKey())??(exercise?lesson.starter:lesson.example);
 courseClearResult(exercise?'Write your answer, then run and check it.':'Run the example to see actual query results.');
 courseState();
}
function selectCourseLesson(index,focus=false){
 if(index<0||index>=COURSE_LESSONS.length)return;
 if(courseInitialized)courseDrafts.set(courseKey(),courseQuery.value);
 stopCourseJob();courseIndex=index;courseInitialized=true;
 const lesson=currentLesson(),module=COURSE_MODULES[lesson.module];
 save('course-lesson',lesson.id);
 $('#courseBreadcrumb').textContent=module.title+' · Lesson '+(courseIndex+1)+' of '+COURSE_LESSONS.length+' · '+lesson.level;
 $('#courseLessonTitle').textContent=lesson.title;
 $('#courseLessonDataset').textContent='Dataset: '+(lesson.setup?'Custom lesson dataset':DATASETS[lesson.dataset].name)+(lesson.setup?' · preloaded automatically':'');
 $('#courseTheory').textContent=lesson.theory;
 $('#courseSyntax').textContent=lesson.syntax;
 $('#courseTip').textContent=lesson.tip;
 const dataSchema=lesson.setup || (lesson.dataset==='campus'?
  'students (student_id, name, department, semester, marks)\ncourses (course_id, course_name, credits, department)\nenrollments (enrollment_id, student_id, course_id, grade)':
  lesson.dataset==='retail'?'customers (customer_id, name, city)\nproducts (product_id, product_name, category, price)\norders (order_id, customer_id, product_id, quantity, order_date)':'Blank database (no tables initially).');
 $('#courseSchemaText').textContent=dataSchema.replaceAll('; ',';\n');
 $('#courseSchema').open=false;
 $('#coursePrev').disabled=courseIndex===0;
 $('#courseNext').disabled=courseIndex===COURSE_LESSONS.length-1;
 $('#courseNextHint').textContent=courseIndex===COURSE_LESSONS.length-1?'You have reached the final lesson.':'Up next: '+COURSE_LESSONS[courseIndex+1].title;
 setCourseMode('example',false);updateCourseProgress();makeCourseNav();
 if(focus){
  $('#courseLessonTitle').focus({preventScroll:true});
  $('.course-lesson').scrollIntoView({behavior:'smooth',block:'start'});
 }
}
function renderCourse(){
 if(!courseInitialized)selectCourseLesson(courseIndex);
 else{updateCourseProgress();makeCourseNav()}
}
function runCourse(){
 if(courseJob)return;
 const sql=courseQuery.value.trim();
 if(!sql){courseClearResult('Enter a SQL statement first.');return}
 if(sql.length>30000){courseClearResult('Keep queries under 30,000 characters.');return}
 if(!courseWorker){
   courseWorker=new Worker('course-worker.js');
   courseWorker.onmessage=e=>finishCourse(e.data);
   courseWorker.onerror=()=>{if(!courseJob)return;stopCourseJob();showCourseError('The SQLite engine could not start. Try running again or reload the page.');};
 }
 courseState(true);courseClearResult('Running SQL on a fresh database…');
 const id=++courseRunId;
 const lesson=currentLesson().id,mode=courseMode;
 const timer=setTimeout(()=>{if(courseJob?.id===id){stopCourseJob();showCourseError('Query timed out. Try a smaller query or check your recursive stopping condition.');}},12000);
 courseJob={id,lesson,mode,timer};
 courseWorker.postMessage({id,lessonId:lesson,mode,query:sql});
}
function showCourseError(message){
 courseResult.replaceChildren(el('div','course-result-flag error','Query error'),el('p','error-box',message));
}
function finishCourse(m){
 if(!courseJob||courseJob.id!==m.id)return;
 const job=courseJob;clearTimeout(job.timer);courseJob=null;courseState();
 if(job.lesson!==currentLesson().id||job.mode!==courseMode)return;
 if(m.error){showCourseError(m.error);return}
 courseResult.replaceChildren();
 if(job.mode==='exercise'){
   const passed=m.passed===true;
   courseResult.append(el('div','course-result-flag '+(passed?'success':'error'),passed?'✓ Correct! Lesson completed.':'Not quite yet. Check the requested columns, rows and ordering.'));
   if(passed){courseCompleted[job.lesson]=true;save('course-progress',courseCompleted);updateCourseProgress();makeCourseNav();}
 }
 const meta=el('div','course-result-meta');
 meta.append(el('span','success','✓ Query successful'),el('span','',m.elapsed.toFixed(1)+' ms'),el('span','',m.statements+' statement'+(m.statements===1?'':'s')));
 courseResult.append(meta);
 if(!m.results.length){courseResult.append(el('p','course-result-empty','SQL executed. No result table; '+m.changes+' row changes reported. Add SELECT to inspect your data.'));return;}
 m.results.forEach((res,idx)=>{
   const caption=el('div','course-table-caption',(m.results.length>1?'Result '+(idx+1)+' · ':'')+res.rows.length+(res.truncated?'+':'')+(res.rows.length===1&&!res.truncated?' row':' rows'));
   courseResult.append(caption);
   const scroll=el('div','table-scroll'),table=el('table'),head=el('thead'),hr=el('tr');
   hr.append(el('th','rownum','#'));res.columns.forEach(c=>hr.append(el('th','',c)));head.append(hr);table.append(head);
   const tbody=el('tbody');res.rows.forEach((row,i)=>{const tr=el('tr');tr.append(el('td','rownum',i+1));row.forEach(v=>tr.append(el('td',v===null?'null':'',v===null?'NULL':String(v))));tbody.append(tr);});
   table.append(tbody);scroll.append(table);courseResult.append(scroll);
   if(!res.rows.length)courseResult.append(el('p','course-result-empty','No rows matched the query.'));
   if(res.truncated)courseResult.append(el('p','course-result-empty','Showing the first 1,000 rows. Add a filter or LIMIT.'));
 });
}
$('#courseExample').onclick=()=>{if(courseMode!=='example')setCourseMode('example')};
$('#courseExercise').onclick=()=>{if(courseMode!=='exercise')setCourseMode('exercise')};
$('#courseRun').onclick=runCourse;
$('#courseResetQuery').onclick=()=>{courseQuery.value=courseMode==='exercise'?currentLesson().starter:currentLesson().example;courseDrafts.set(courseKey(),courseQuery.value);courseClearResult('Code reset. Run SQL when you are ready.');courseQuery.focus()};
$('#courseSolution').onclick=()=>{courseQuery.value=currentLesson().solution;courseDrafts.set(courseKey(),courseQuery.value);courseClearResult('Solution loaded. Run and compare it with your attempt.');courseQuery.focus()};
$('#coursePrev').onclick=()=>selectCourseLesson(courseIndex-1,true);
$('#courseNext').onclick=()=>selectCourseLesson(courseIndex+1,true);
$('#courseContinue').onclick=()=>{const i=COURSE_LESSONS.findIndex(l=>courseCompleted[l.id]!==true);selectCourseLesson(i<0?0:i,true)};
$('#courseMobileSelect').onchange=e=>selectCourseLesson(COURSE_LESSONS.findIndex(l=>l.id===e.target.value),true);
courseQuery.addEventListener('input',()=>courseDrafts.set(courseKey(),courseQuery.value));
courseQuery.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();runCourse()}else if(e.key==='Tab'&&!courseQuery.readOnly){e.preventDefault();courseQuery.setRangeText('  ',courseQuery.selectionStart,courseQuery.selectionEnd,'end');courseDrafts.set(courseKey(),courseQuery.value)}});

// The course is the first destination for new and returning learners.
page('course');
