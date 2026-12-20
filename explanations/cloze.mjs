import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const data=name=>JSON.parse(readFileSync('web/'+name+'.js','utf8').split(/^[^=]*=/)[1].trim().replace(/;$/,''));
const notes=data('notes'),parts={},zh={};
for(const p of data('papers')){
 const en=p.sections[0].text.split(/\n+/).slice(1),cn=notes[p.year+'-1'].passage.split(/\n\s*\n/);
 assert.equal(en.length,cn.length);
 en.forEach((t,i)=>{
   const sentences=t.split(/(?<=[.!?]["”]?)\s+(?=[A-Z_"“])/);
   const translations=cn[i].match(/[^。！？?!]+[。！？?!]+/g)||[];
   if(p.year===2018&&i===2)translations.splice(3,2,translations.slice(3,5).join(''));
   if(p.year===2017&&i===2){translations[0]+='"';translations[1]=translations[1].slice(1);}
   if(cn[i].endsWith('"'))translations[translations.length-1]+='"';
   assert.equal(sentences.length,translations.length,[p.year,i,sentences,translations].join(' '));
   assert.equal(translations.join(''),cn[i]);
   parts[t]=sentences;
   sentences.forEach((s,j)=>{assert(!zh[s]);zh[s]=translations[j];});
 });
}
console.log('完形正文对齐',Object.keys(parts).length,'段',Object.keys(zh).length,'句');
writeFileSync('web/cloze.js','Object.assign(window.EN_SENTENCES_BY_TEXT,'+JSON.stringify(parts)+');\nObject.assign(window.SENTENCE_ZH,'+JSON.stringify(zh)+');\n');
