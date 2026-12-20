import assert from 'node:assert/strict';
export default async function coverage(page){
 const result=await page.evaluate(async()=>{
   const stats={},missing=[],forms=new Set();
   for(const paper of PAPERS)for(const [section,s] of paper.sections.entries()){
     go('exam',{year:paper.year,section});
     await Promise.all([...document.querySelectorAll(".ex-image img")].map(img=>img.decode()));
     if(s.type==='writing'){
       for(const hit of document.querySelectorAll('.ex-passage-text .word-hit')){
         const form=hit.dataset.word.toLowerCase().replace(/’/g,"'");
         if(!WRITING_GLOSS[form])missing.push([paper.year,form]);
         if(!forms.has(form)){
           hit.click();
           if(document.querySelector('.writing-gloss strong')?.textContent!==WRITING_GLOSS[form])missing.push([paper.year,'弹窗',form]);
           closeWord();forms.add(form);
         }
       }
     }
     const group=stats[s.type]||={};
     for(const el of document.querySelectorAll('[data-translation-state]')){
       const kind=el.dataset.translationState;
       group[kind]=(group[kind]||0)+1;
       if(kind==='missing'||!el.querySelector('.ex-translation-text').textContent.trim())missing.push([paper.year,section,el.closest('[data-sentence]').dataset.sentence]);
     }
   }
   return {stats,missing,count:forms.size};
 });
 console.log('译文显示范围',JSON.stringify(result.stats));
 assert.equal(result.missing.length,0,JSON.stringify(result.missing.slice(0,5)));
 assert.equal(result.stats.cloze.passage||0,0,"完形说明和选项不得用整篇译文替代");
 assert.equal(result.stats.cloze.paragraph||0,0,"完形正文必须逐句对齐");
 assert.equal(result.stats.writing.item||0,0);
 assert(result.count>=250);
 console.log('通过 17 套真题各题型中文显示检查，作文词形弹窗',result.count);
 await page.evaluate(()=>go('exam',{year:2017,section:7}));
 const cook=page.locator('.ex-passage-text .word-hit[data-word=Cook]').first();
 await cook.locator('xpath=ancestor::div[@data-sentence-row]').locator('.ex-sentence-source').click();
 await cook.click();
 assert.match(await page.innerText('.writing-gloss'),/库克/);
 await page.click('.vocab-x');
}
