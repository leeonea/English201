(() => {
  const typeNames={reading:'阅读理解',cloze:'完形填空',new:'新题型',translation:'英译汉',writing:'写作'};
  const sections=year=>PAPERS.find(p=>+p.year===+year)?.sections||[];
  window.readingTarget=()=>{
    const target=state.readingTarget;
    if(target&&Number.isInteger(target.section)&&sections(target.year)[target.section])return target;
    const last=state.lastExam;
    return last&&sections(last.year)[last.section]?.type==='reading'?last:{year:2010,section:1};
  };
  window.readingLabel=()=>{
    const {year,section,question}=readingTarget();
    return esc(year+' · '+sections(year)[section]?.title+(question?' · 第 '+question+' 题':''));
  };
  window.chooseReading=()=>{
    const target=readingTarget();
    view(`<article class="paper-picker"><h1>选择精读内容</h1><label>年份<select id="choose-year"></select></label><label>题型<select id="choose-type"></select></label><label>篇目<select id="choose-section"></select></label><label>起始位置<select id="choose-question"></select></label><button class="btn" id="confirm-paper">设为首页精读内容</button><button class="btn ghost" id="cancel-paper">取消</button></article>`);
    const [year,type,section,question]=document.querySelectorAll('.paper-picker select');
    const option=(v,t)=>new Option(t,String(v));
    const fill=(el,options,selected)=>{
      el.options.length=0;options.forEach(o=>el.add(o));
      if(options.some(o=>o.value===String(selected)))el.value=selected;
    };
    const questions=()=>{
      const s=sections(year.value)[section.value];
      fill(question,[option('','从篇首开始'),...s.questions.map(q=>option(q.id,'第 '+q.id+' 题'))],target.question);
    };
    const articles=()=>{
      fill(section,sections(year.value).map((s,i)=>s.type===type.value?option(i,s.title):null).filter(Boolean),target.section);
      questions();
    };
    const types=()=>{
      fill(type,[...new Set(sections(year.value).map(s=>s.type))].map(t=>option(t,typeNames[t])),type.value||sections(target.year)[target.section].type);
      articles();
    };
    fill(year,getPaperYears().map(y=>option(y,y+' 年')),target.year);types();
    year.onchange=types;type.onchange=articles;section.onchange=questions;
    document.getElementById('cancel-paper').onclick=()=>go('home');
    document.getElementById('confirm-paper').onclick=()=>{
      const next={year:+year.value,section:+section.value,question:question.value};
      state.readingTarget=next;save();go('home');
    };
  };
})();
