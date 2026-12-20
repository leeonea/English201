import assert from 'node:assert/strict';

export default async function reader21(page,shot){
  const result=await page.evaluate(()=>{
    const count={},issues=[];let sorting=0,options=0;
    state.readingOptions={bilingual:true,focusText:false};
    for(const p of PAPERS)for(const [index,s] of p.sections.entries()){
      if(s.type==='writing')continue;
      go('exam',{year:p.year,section:index});
      const key=p.year+'-'+index;
      if(s.type==='new'&&s.text.includes('→')){
        const choices=[...document.querySelectorAll('.ex-bank-option')];
        const lines=choices.map(box=>'['+box.querySelector('.ex-bank-letter').textContent+'] '+[...box.querySelectorAll('.ex-translation-text')].map(el=>el.textContent).join(''));
        const toggle=document.querySelector('[data-action=toggle-translation]');
        toggle.click();
        const note=document.querySelector('#ex-passage-note');
        if(!note.classList.contains('open')||choices.length!==s.options.length||note.innerText.trim()!==lines.join('\n\n'))issues.push([key,'整篇译文与候选段落不一致']);
        toggle.click();
        sorting++;options+=choices.length;
      }
      if(s.type==='translation'){
        const markings=[...document.querySelectorAll('.ex-passage-text .ex-segment')];
        if(markings.length!==5)issues.push([key,'划线数量',markings.length]);
        for(const u of markings){
          const row=u.closest('.ex-sentence'),n=__bridge.speeches.length;
          u.click();row.querySelector('[data-action=listen]').click();u.click();
          const line=__bridge.speeches[n];
          if(!line?.includes(u.textContent.replace(/\s+/g,' ').trim())||/[⟦⟧]|\(4[6-9]\)|\(50\)/.test(line))issues.push([key,'朗读文本',line]);
        }
        for(const [i,q] of s.questions.entries()){
          const u=markings[i];
          if(!u||u.textContent.replace(/\s/g,'')!==q.stem.replace(/\s/g,'')||u.previousElementSibling?.textContent!=='('+q.id+')')issues.push([key,'划线范围',q.id]);
        }
      }
      for(const box of document.querySelectorAll('.ex-paper-paragraph,.ex-bank-option')){
        const rows=[...box.querySelectorAll('[data-sentence-row]')];
        const seen=new Set();
        for(const row of rows){
          const en=row.dataset.sentence,zh=row.querySelector('.ex-translation-text').textContent;
          const unit=row.querySelector('details.ex-translate');
          const expected=PAPER_ZH[key]?.[en]||SENTENCE_ZH[en]||SUPPLEMENT[en];
          if(!unit.open||unit.dataset.translationState!=='sentence'||!/[\u3400-\u9fff]/.test(zh)||zh!==expected||seen.has(zh)||/\n\n/.test(zh))issues.push([key,en.slice(0,60),zh.slice(0,55)]);
          seen.add(zh);
          count[s.type]=(count[s.type]||0)+1;
        }
        const original=box.dataset.paragraphSource;
        if(original){
          const copy=box.cloneNode(true);
          copy.querySelectorAll('.ex-paragraph-tools,.ex-actions').forEach(el=>el.remove());
          if(original.replace(/[⟦⟧\s]/g,'')!==copy.textContent.replace(/\s/g,''))issues.push([key,'英文缺失',original.slice(0,60)]);
        }
      }
    }
    return {count,issues,sorting,options};
  });
  console.log('逐句对照与原文核对',JSON.stringify(result.count));
  assert.equal(result.issues.length,0,JSON.stringify(result.issues.slice(0,8)));
  assert.deepEqual([result.sorting,result.options],[9,66]);
  console.log('通过 9 套排序题整篇译文与全部 66 个候选段逐段一致');
  assert.equal(result.count.reading,1344);
  assert.equal(result.count.cloze,254);
  assert.equal(result.count.new,651);
  assert.equal(result.count.translation,352);
  const title=await page.evaluate(()=>[Object.values(PAPER_ZH['2011-6']).find(s=>s.includes('As a Man Thinketh')),NOTES['2011-46'].passage.split('\n\n')[0]]);
  assert(title[0]&&title[0]===title[1],'2011 年英译汉书名及整篇、逐句首句应相符');
  const selected=await page.evaluate(()=>Object.fromEntries(['2015-5','2017-6','2019-6','2021-5','2022-5','2022-6','2023-5'].map(k=>[k,Object.entries(PAPER_ZH[k])])));
  const translation=(key,s)=>selected[key].find(([en])=>en.includes(s))[1];
  assert.match(translation('2023-5','Jackson snapped'),/19世纪晚期/);
  assert.match(translation('2015-5','Such dimensions'),/阅读维度/);
  assert.doesNotMatch(translation('2017-6','changes identified'),/亿/);
  assert.match(translation('2017-6','￡1.3'),/13亿/);
  assert.match(translation('2019-6','1.17 times'),/1\.17倍/);
  assert.doesNotMatch(translation('2021-5','Patrick H. Winston'),/Acquisio/);
  assert.equal(selected['2022-5'].filter(([en,zh])=>en.endsWith('______')&&zh.endsWith('______')).length,5);
  assert.doesNotMatch(translation('2022-6','It listed many'),/奥曼/);
  assert.match(translation('2022-6','Oman rated'),/奥曼/);
  await page.setViewportSize({width:360,height:800});
  await page.evaluate(()=>{go('exam',{year:2026,section:6});document.querySelectorAll('.ex-paper-paragraph')[2].scrollIntoView()});
  const marked=page.locator('.ex-segment').first();
  await marked.evaluate(el=>el.scrollIntoView({block:'center'}));
  await shot('translation211');
  await marked.click();
  await page.locator('.ex-sentence.is-expanded [data-action=listen]').click();
  assert.equal(await page.evaluate(()=>__bridge.speeches.at(-1)),await marked.innerText(),'朗读画线句不应夹带题号');
  await marked.click();
  await page.evaluate(()=>document.querySelectorAll('.ex-paper-paragraph')[2].scrollIntoView());
  const body=page.locator('.ex-paper-paragraph').nth(2);
  const [first,second]=await body.locator('.ex-translation-text').allTextContents();
  assert.match(first,/科学素养/);assert.doesNotMatch(first,/80|八十|课程/);
  assert.match(second,/80|八十/);assert.doesNotMatch(second,/基础科学知识/);
  await shot('new21-read');
  await body.locator('.ex-sentence-source').first().click();
  await body.locator('.word-hit').first().click();
  await page.click('.vocab-save');
  assert.equal(await page.evaluate(()=>Object.values(state.book)[0].contexts[0].translation),first,'生词本应保存本句译文');
  await page.click('.vocab-x');
  await page.evaluate(()=>go('exam',{year:2026,section:5}));
  const option=page.locator('.ex-bank-option').first();
  assert.match(await option.locator('.ex-translation-text').first().innerText(),/诗/);
  assert.equal(await option.locator('.ex-word-list:visible').count(),0);
  await option.locator('.ex-sentence-source').first().click();
  assert(await option.locator('.word-hit').first().isVisible());
  await page.evaluate(()=>{
    state.readingNotes['2013-6-8']={id:'2013-6-8',year:2013,section:6,sentence:'Eliot.',favorite:true,note:'旧版诗人笔记'};
    go('exam',{year:2013,section:6,readingId:'2013-6-8'});
  });
  const highlighted=page.locator('.ex-sentence.is-focus-target');
  await highlighted.waitFor();
  assert.match(await highlighted.getAttribute('data-sentence'),/T\. S\. Eliot/);
  assert.equal(await highlighted.locator('textarea').inputValue(),'旧版诗人笔记');
  await page.evaluate(()=>{
    const sample=structuredClone(PAPERS.at(-1));
    sample.year=2027;
    sample.sections[6].text='A new sentence from an imported paper. Another example for study.';
    PAPERS.push(sample);
    NOTES['2027-46']={passage:'仅有整篇参考的年度题包。第二句内容。'};
    go('exam',{year:2027,section:6});
  });
  assert.equal(await page.locator('.ex-passage-text .ex-translate[open]').count(),0);
  assert.doesNotMatch(await page.locator('.ex-passage-text').textContent(),/整篇参考的年度题包/);
  await page.click('[data-action=toggle-translation]');
  assert.match(await page.innerText('#ex-passage-note'),/整篇参考的年度题包/);
  await page.setViewportSize({width:412,height:915});
  console.log('通过 85 处英译汉划线逐题核对、朗读不带题号、17 年全题型精读对照、候选段落查词、收藏本句译文、旧笔记定位、外部题包整篇译文隔离');
}
