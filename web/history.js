(() => {
  'use strict';
  const pad = n => String(n).padStart(2, '0');
  const dateKey = d => d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
  const monthKey = d => d.getFullYear()+'-'+pad(d.getMonth()+1);
  const esc = v => window.esc ? window.esc(String(v ?? '')) : String(v ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const state = () => window.state || (window.state = {});
  const days = () => { const s=state(); if(!s.days||typeof s.days!=='object'||Array.isArray(s.days))s.days={}; return s.days; };
  const today = () => dateKey(new Date());
  const dayRecord = key => { const d=days()[key]; return d&&typeof d==='object'&&!Array.isArray(d)?d:null; };
  const initDay = key => { const all=days(),old=dayRecord(key); return old || (all[key]={tasks:{},counts:{exam:0,words:0,grammar:0},studySeconds:0,activities:{}}); };
  const seconds = v => Number.isFinite(Number(v)) ? Math.max(0,Math.floor(Number(v))) : 0;
  const duration = n => seconds(n) ? (Math.floor(seconds(n)/60) ? Math.floor(seconds(n)/60)+' 分钟' : '不足 1 分钟') : '0 分钟';
  const hasRecord = d => !!(d&&(seconds(d.studySeconds)||Object.keys(d.activities||{}).length||Object.values(d.tasks||{}).some(Boolean)||Object.values(d.counts||{}).some(Number)));
  const totals = () => Object.values(days()).reduce((a,d)=>{if(hasRecord(d))a.days++;a.seconds+=seconds(d?.studySeconds);return a;},{days:0,seconds:0});
  let activeRoute=null,lastInteraction=0,timer=0,dirty=false,saveTimer=0;
  let calendarMonth=monthKey(new Date()), selectedDate=today(), returnTab='home';
  const idleMs=60000;
  const sectionMeta=(year,section)=>{
    const sec=(window.PAPERS||[]).find(p=>Number(p.year)===Number(year))?.sections?.[Number(section)];
    return {year:Number(year),section:Number(section),title:String(sec?.title||'真题练习').slice(0,100)};
  };
  const routeFor=(tab,arg={})=>{
    if(tab==='exam'&&arg?.mock&&document.querySelector('.ex-mock-paused'))return null;
    if(tab==='exam'&&arg?.year!=null&&arg?.section!=null)return {kind:'exam',key:Number(arg.year)+'-'+Number(arg.section),...sectionMeta(arg.year,arg.section)};
    if(tab==='exam')return {kind:'exam',key:'browse',title:'浏览真题'};
    if(tab==='words')return {kind:'words',key:'review',title:arg?.newWords?'学习新词':arg?.review?'复习单词':'单词学习'};
    if(tab==='grammar')return {kind:'grammar',key:'course',title:arg?.sentence?'真题句子语法':'基础语法课程'};
    return null;
  };
  const activityRoot=(day,kind)=>{
    if(!day.activities||typeof day.activities!=='object'||Array.isArray(day.activities))day.activities={};
    if(!day.activities[kind]||typeof day.activities[kind]!=='object'||Array.isArray(day.activities[kind]))day.activities[kind]=kind==='exam'?{sections:{}}:{seconds:0,count:0};
    return day.activities[kind];
  };
  const examItem=(day,route)=>{
    const root=activityRoot(day,'exam');if(!root.sections||typeof root.sections!=='object'||Array.isArray(root.sections))root.sections={};
    const key=route.key||'browse';
    if(!root.sections[key]||typeof root.sections[key]!=='object'||Array.isArray(root.sections[key]))root.sections[key]={year:route.year||0,section:route.section??-1,title:String(route.title||'浏览真题').slice(0,100),seconds:0,ids:[]};
    const item=root.sections[key];item.seconds=seconds(item.seconds);if(!Array.isArray(item.ids))item.ids=[];return item;
  };
  const flush=()=>{if(!dirty)return;dirty=false;if(typeof window.save==='function')window.save();clearTimeout(saveTimer);saveTimer=0;};
  const scheduleSave=()=>{dirty=true;if(!saveTimer)saveTimer=setTimeout(()=>{saveTimer=0;flush();},15000);};
  const addSecond=()=>{
    if(!activeRoute||document.visibilityState==='hidden'||!lastInteraction||Date.now()-lastInteraction>idleMs)return;
    const d=initDay(today());d.studySeconds=seconds(d.studySeconds)+1;
    if(activeRoute.kind==='exam'){const item=examItem(d,activeRoute);item.seconds+=1;}
    else {
      const item=activityRoot(d,activeRoute.kind);item.seconds=seconds(item.seconds)+1;
      const title=document.querySelector('.grammar-card h2')?.textContent.trim();
      if(activeRoute.kind==='grammar'&&title){item.lessons||=[];if(!item.lessons.includes(title))item.lessons.push(title);}
    }
    scheduleSave();
  };
  const start=()=>{if(!timer)timer=setInterval(addSecond,1000);};
  const stop=()=>{if(timer)clearInterval(timer);timer=0;flush();};
  const touch=()=>{if(activeRoute&&document.visibilityState!=='hidden')lastInteraction=Date.now();};
  const studyActivity=(type,detail)=>{
    const kind=type==='words'||type==='newWords'?'words':type==='grammar'?'grammar':type==='exam'?'exam':'';
    if(!kind)return;
    const d=initDay(today());
    if(kind==='exam'){
      const info=detail&&typeof detail==='object'?detail:{};
      const route=routeFor('exam',{year:info.year??activeRoute?.year,section:info.section??activeRoute?.section});
      const item=examItem(d,route), ids=Array.isArray(info.ids)?info.ids.map(String).filter(x=>x.length<=40).slice(0,60):[];
      item.ids=Array.from(new Set([...(item.ids||[]),...ids])).slice(0,120);
      if(!ids.length)item.count=(Number(item.count)||0)+1;
      activeRoute=route;
    } else {
      const root=activityRoot(d,kind);root.count=Math.min(100000,(Number(root.count)||0)+1);
      if(kind==='grammar'){
        const title=String(typeof detail==='string'?detail:detail?.lesson||activeRoute?.title||'基础语法课程').trim().slice(0,100);
        if(!Array.isArray(root.lessons))root.lessons=[];if(title&&!root.lessons.includes(title)&&root.lessons.length<40)root.lessons.push(title);
        activeRoute={kind,key:'course',title};
      } else {
        const word=String(typeof detail==='string'?detail:detail?.word||'').trim().toLowerCase().slice(0,40);
        if(!Array.isArray(root.terms))root.terms=[];if(word&&!root.terms.includes(word))root.terms.push(word);
        activeRoute={kind,key:'review',title:'单词复习'};
      }
    }
    if(activeRoute&&document.visibilityState!=='hidden')lastInteraction=Date.now();
    dirty=true;
  };
  const recordLines=d=>{
    const a=d?.activities||[], lines=[];
    if(a.words)lines.push('<li><b>词汇学习 · '+duration(a.words.seconds)+'</b><span>'+((a.words.terms||[]).length)+' 词 · '+((a.words.terms||[]).map(esc).join('、')||'词汇学习')+'</span></li>');
    if(a.grammar)lines.push('<li><b>基础语法 · '+duration(a.grammar.seconds)+'</b><span>'+(Number(a.grammar.count)||0)+' 次 · '+(a.grammar.lessons||[]).map(esc).join('、')+'</span></li>');
    for(const x of Object.values(a.exam?.sections||{})){
      const ids=Array.isArray(x.ids)?x.ids:[];
      lines.push('<li><b>'+(x.year?esc(x.year)+' 年 · ':'')+esc(x.title||'浏览真题')+' · '+duration(x.seconds)+'</b><span>'+(ids.length?'完成第 '+ids.map(esc).join('、')+' 题':'阅读与练习')+'</span></li>');
    }
    return lines;
  };
  const historyPanel=()=>{
    const t=totals(),d=dayRecord(today()),month=today().slice(0,7);
    const sum=Object.entries(days()).filter(([k])=>k.startsWith(month)).reduce((n,[,x])=>n+seconds(x.studySeconds),0);
    return '<section class="card study-history-panel"><button class="study-history-open" type="button" data-history-open><span><b>学习记录</b><small>长期保存每天的学习时长和内容</small></span><span class="study-history-stats"><b>今日 '+duration(d?.studySeconds||0)+'</b><small>累计 '+t.days+' 天 · 本月 '+duration(sum)+'</small></span><span class="study-history-arrow" aria-hidden="true">›</span></button></section>';
  };
  const calendar=()=>{
    returnTab=document.body.dataset.page==='me'?'me':'home';
    const [year,month]=calendarMonth.split('-').map(Number),first=new Date(year,month-1,1,12),count=new Date(year,month,0).getDate();
    const offset=(first.getDay()+6)%7, thisMonth=monthKey(new Date());
    if(!selectedDate.startsWith(calendarMonth))selectedDate=calendarMonth+'-01';
    const data=dayRecord(selectedDate),t=totals();
    const blanks=Array.from({length:offset},()=>'<span class="study-day-empty"></span>').join('');
    const cells=Array.from({length:count},(_,i)=>{
      const dt=new Date(year,month-1,i+1,12),key=dateKey(dt),d=dayRecord(key),exists=hasRecord(d);
      return '<button type="button" class="study-day '+(exists?'has-study ':'')+(key===selectedDate?'selected':'')+'" data-history-day="'+key+'" aria-label="'+key+(exists?' 有学习记录':'')+'" aria-pressed="'+(key===selectedDate)+'"><span>'+(i+1)+'</span>'+(key!==today()&&seconds(d?.studySeconds)?'<i></i>':'')+(key===today()?'<small>今天</small>':'')+'</button>';
    }).join('');
    const next=new Date(year,month,1,12),disable=monthKey(next)>thisMonth;
    const lines=recordLines(data),legacy=data&&data.studySeconds==null&&!data.activities&&hasRecord(data);
    const detail=!data||!hasRecord(data)?'<p class="study-history-empty">这一天暂无学习记录</p>':
      '<div class="study-day-summary"><strong>'+(legacy?'未记录':duration(data.studySeconds||0))+'</strong><span>学习时长</span></div>'+
      (legacy?'<p class="study-history-legacy">该日期保留了旧版学习记录，旧版没有记录学习时长。</p>':'')+
      (lines.length?'<ul class="study-activity-list">'+lines.join('')+'</ul>':'<p class="study-history-empty">这一天未保存具体学习内容。</p>');
    const now=new Date(),currentYear=now.getFullYear(),currentMonth=now.getMonth()+1;
    const recordedYears=Object.keys(days()).map(key=>/^(\d{4})-\d{2}-\d{2}$/.exec(key)?.[1]).filter(Boolean).map(Number).filter(y=>y<2010&&y<=currentYear);
    const years=Array.from(new Set([...Array.from({length:currentYear-2010+1},(_,i)=>2010+i),...recordedYears,year])).sort((a,b)=>a-b);
    const yearOptions=years.map(y=>'<option value="'+y+'" '+(y===year?'selected':'')+'>'+y+' 年</option>').join('');
    const monthOptions=Array.from({length:12},(_,i)=>i+1).map(m=>'<option value="'+m+'" '+(m===month?'selected':'')+' '+(year===currentYear&&m>currentMonth?'disabled':'')+'>'+m+' 月</option>').join('');
    return '<section class="study-history"><header class="study-history-head"><button type="button" class="study-history-back" data-history-back>‹ 返回</button><div><span class="kicker">学习档案</span><h1>每日学习记录</h1><p>累计 '+t.days+' 天 · '+duration(t.seconds)+' · 记录只保存在本机</p></div></header>'+
      '<article class="card study-calendar-card"><div class="study-calendar-nav"><button type="button" data-history-month="-1" aria-label="上个月">‹</button><div class="study-calendar-pickers"><select data-history-year aria-label="选择年份">'+yearOptions+'</select><select data-history-month-picker aria-label="选择月份">'+monthOptions+'</select></div><button type="button" data-history-month="1" aria-label="下个月" '+(disable?'disabled':'')+'>›</button></div>'+
      '<div class="study-weekdays">'+['一','二','三','四','五','六','日'].map(x=>'<span>'+x+'</span>').join('')+'</div><div class="study-calendar-grid">'+blanks+cells+'</div><p class="study-calendar-hint"><i></i>有学习时长</p></article>'+
      '<article class="card study-day-card"><h2>'+year+' 年 '+month+' 月 '+Number(selectedDate.slice(-2))+' 日</h2>'+detail+'</article></section>';
  };
  const openCalendar=()=>{
    calendarMonth=monthKey(new Date());selectedDate=today();
    returnTab=document.body.dataset.page==='me'?'me':'home';activeRoute=null;lastInteraction=0;stop();
    window.view?.(calendar());
  };
  const renderCalendar=()=>{
    const y=window.scrollY;
    window.view?.(calendar());
    window.scrollTo(0,y);
  };
  const changeCalendarMonth=(year,month)=>{
    const now=new Date();
    if(!Number.isFinite(year)||!Number.isFinite(month))return;
    year=Math.min(year,now.getFullYear());
    const maxMonth=year===now.getFullYear()?now.getMonth()+1:12;
    month=Math.max(1,Math.min(month,maxMonth));
    const day=Math.min(Number(selectedDate.slice(-2)),new Date(year,month,0).getDate(),year===now.getFullYear()&&month===now.getMonth()+1?now.getDate():31);
    calendarMonth=year+'-'+pad(month);selectedDate=calendarMonth+'-'+pad(day);
    renderCalendar();
  };
  window.historyPanel=historyPanel;
  window.studyCalendar=calendar;
  window.noteStudiedWord=word=>{
    const item=activityRoot(initDay(today()),'words');
    item.terms||=[];
    if(!item.terms.includes(word))item.terms.push(word);
  };
  window.studyActivity=studyActivity;
  window.studyRoute=(tab,arg)=>{
    const next=routeFor(tab,arg),oldKey=activeRoute?activeRoute.kind+':'+activeRoute.key:'',newKey=next?next.kind+':'+next.key:'';
    if(oldKey!==newKey)flush();
    activeRoute=next;lastInteraction=next&&document.visibilityState!=='hidden'?Date.now():0;
    if(next)start();else stop();
  };
  document.addEventListener('pointerdown',touch,{passive:true});
  document.addEventListener('keydown',touch);
  document.addEventListener('input',touch,{passive:true});
  document.addEventListener('click',e=>{
    if(e.target.closest('[data-history-open]')){openCalendar();return;}
    if(e.target.closest('[data-history-back]')){window.go?.(returnTab);return;}
    const nav=e.target.closest('[data-history-month]');
    if(nav){
      const [y,m]=calendarMonth.split('-').map(Number),next=new Date(y,m-1+Number(nav.dataset.historyMonth),1,12);
      if(monthKey(next)<=monthKey(new Date()))changeCalendarMonth(next.getFullYear(),next.getMonth()+1);
      return;
    }
    const day=e.target.closest('[data-history-day]');
    if(day){selectedDate=day.dataset.historyDay;renderCalendar();}
  });
  document.addEventListener('change',e=>{
    if(e.target.matches('[data-history-year],[data-history-month-picker]')){
      const year=Number(document.querySelector('[data-history-year]')?.value),month=Number(document.querySelector('[data-history-month-picker]')?.value);
      changeCalendarMonth(year,month);
    }
  });
  document.addEventListener('visibilitychange',()=>{
    if(document.visibilityState==='hidden'){lastInteraction=0;flush();}
    else lastInteraction=0;
  });
  window.addEventListener('pagehide',()=>{lastInteraction=0;flush();});
})();
