import {readFile,writeFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import {resolve} from 'node:path';

const root=resolve(import.meta.dirname,'..');
const papersSource=await readFile(resolve(root,'web/papers.js'),'utf8');
const context={window:{}};
runInNewContext(papersSource,context);
const papers=context.window.PAPERS;
const translations=JSON.parse(await readFile(resolve(root,'explanations/passages.json'),'utf8'));
const questionTranslations=JSON.parse(await readFile(resolve(root,'explanations/reading.json'),'utf8'));
const splitter=new Intl.Segmenter('en',{granularity:'sentence'});
const isQuoteOpen=text=>{
  const ascii=(text.match(/"/g)||[]).length%2;
  const curly=(text.match(/“/g)||[]).length-(text.match(/”/g)||[]).length;
  return ascii!==0||curly>0;
};
const isAbbreviationBreak=(previous,next)=>{
  const initial=previous.match(/\b([A-Z])\.$/);
  const abbr=previous.match(/\b(U\.S|U\.K|U\.N|Mr|Mrs|Ms|Dr|Prof|Sr|Jr|St|v)\.$/i);
  if(!initial&&!abbr)return false;
  const first=next.match(/^([A-Z][a-z]+)\b/)?.[1]||'';
  if(!first)return true;
  if(/^(?:The|This|That|These|Those|It|He|She|They|We|I|A|An|And|But|Yet|However|There|Here|What|When|As|In|On|At|By|For|Some|Many|Most|One|No|Then|Now|Perhaps|Specifically|All|Their|Theirs|His|Her|Its|Our|My|Your|Another|Each|Both|Also|Still|Finally|Next|Meanwhile)$/i.test(first))return false;
  return true;
};
const isQuoteAttribution=(previous,next)=>(/[.!?][\"”]?$/.test(previous)&&(/[\"”]$/.test(previous)||/^[\s\"“”']/.test(next)))&&/^[\s\"“”']*(?:(?:[A-Z][\w'’-]*\s+){1,3})?(?:wrote|said|adds|added|notes|noted|asks|asked|argues|argued|explains|explained|recalls|recalled|continues|continued|pleads|pleaded|according)\b/i.test(next);
const englishSentences=text=>{
  const raw=[...splitter.segment(text)].map(part=>part.segment.trim()).filter(Boolean),out=[];
  for(const part of raw){
    const previous=out.at(-1);
    if(previous&&(isAbbreviationBreak(previous,part)||(isQuoteOpen(previous)&&/!$/.test(previous))||isQuoteAttribution(previous,part)||/^"$/.test(part)))out[out.length-1]+=' '+part;
    else out.push(part);
  }
  return out;
};
const chineseSentences=text=>{
  const raw=text.match(/[^。！？!?]+[。！？!?]+[”’」』】）)]*|[^。！？!?]+$/gu)?.map(x=>x.trim()).filter(Boolean)||[],out=[];
  for(const part of raw){
    if(out.length&&((isQuoteOpen(out.at(-1))&&/!$/.test(out.at(-1)))||/^"$/.test(part)))out[out.length-1]+=part;
    else out.push(part);
  }
  return out;
};
const rows=[];
for(const paper of papers) for(const section of paper.sections.filter(s=>s.type==='reading')){
  const key=`${paper.year}-${section.questions[0].id}`;
  const english=(section.text||'').split('\n').filter(line=>line.trim());
  const chinese=(translations[key]||'').split(/\n\s*\n/).filter(line=>line.trim());
  if(english.length!==chinese.length) throw Error(`${key}: paragraph count ${english.length} != ${chinese.length}`);
  english.forEach((en,index)=>{
    const es=englishSentences(en),cs=chineseSentences(chinese[index]);
    rows.push({id:`${key}:p${index+1}`,key,paragraph:index+1,english:en,chinese:chinese[index],englishSentences:es,chineseSentences:cs,translationBySentence:es.length===cs.length?cs.map((zh,i)=>({sentence:es[i],translation:zh,needsReview:true})):[],alignmentStatus:es.length===cs.length?'REVIEW_REQUIRED':'NEEDS_MANUAL_ALIGNMENT'});
  });
}
if(rows.length!==425)throw Error(`Expected 425 reading paragraphs, found ${rows.length}`);
const questionRows={};
for(const paper of papers)for(const section of paper.sections.filter(s=>s.type==='reading'))for(const question of section.questions){
  const key=`${paper.year}-${question.id}`;
  const lines=(questionTranslations[key]?.translation||'').split('\n').map(line=>line.trim()).filter(Boolean);
  const stem=lines[0]||'';
  const options=lines.slice(1).map(line=>line.match(/^[A-D]\)\s*(.*)$/)?.[1]||'');
  if(!stem||options.length!==4||options.some(option=>!option))throw Error(`Incomplete stem/option translation: ${key}`);
  questionRows[key]={stem,options};
}
if(Object.keys(questionRows).length!==340)throw Error(`Expected 340 question translations, found ${Object.keys(questionRows).length}`);
await writeFile(resolve(root,'explanations/question-translations.js'),`window.QUESTION_ZH=${JSON.stringify(questionRows)};\n`);
const counts=rows.reduce((a,r)=>(a[r.alignmentStatus]=(a[r.alignmentStatus]||0)+1,a),{});
const chunks=[rows.slice(0,107),rows.slice(107,213),rows.slice(213,319),rows.slice(319)];
for(let i=0;i<chunks.length;i++) await writeFile(resolve(root,`explanations/alignment_batch${i+1}.json`),JSON.stringify(chunks[i],null,2)+'\n');
await writeFile(resolve(root,'explanations/alignment_candidates.json'),JSON.stringify({source:'web/papers.js + explanations/passages.json',method:'按原段落序号配对。只对英文和中文分句数相同的段生成逐句候选。全部候选需人工逐条核对。分句数不同的段保留原文、译文和分句，不猜测对应关系。',summary:{paragraphs:rows.length,englishSentences:rows.reduce((n,r)=>n+r.englishSentences.length,0),chineseSentences:rows.reduce((n,r)=>n+r.chineseSentences.length,0),equalCountParagraphs:rows.filter(r=>r.alignmentStatus==='REVIEW_REQUIRED').length,pendingParagraphs:rows.filter(r=>r.alignmentStatus!=='REVIEW_REQUIRED').length},batches:chunks.map((x,i)=>({file:`alignment_batch${i+1}.json`,paragraphs:x.length,first:x[0].id,last:x.at(-1).id}))},null,2)+'\n');
const reviewed=[];
for(let i=1;i<=4;i++){
  try{
    const data=JSON.parse(await readFile(resolve(root,`explanations/review${i}.json`),'utf8'));
    for(const [id,translations] of Object.entries(data)) reviewed.push({id,translations});
  }catch(error){if(error.code!=='ENOENT')throw error;}
}
const byId=new Map(rows.map(row=>[row.id,row]));
const accepted=[],staleReviews=[];
const normalizeSource=s=>Array.from(s.normalize('NFKC')).filter(c=>!/[\p{P}\p{S}\s]/u.test(c)).join('');
const seenReviewIds=new Set();
for(const item of reviewed){
  const row=byId.get(item.id);
  if(!row||!Array.isArray(item.translations)||item.translations.some(s=>typeof s!=='string'||!s.trim())) throw Error(`Invalid sentence review: ${item.id}`);
  if(seenReviewIds.has(item.id))throw Error(`Duplicate sentence review: ${item.id}`);
  seenReviewIds.add(item.id);
  if(item.translations.length!==row.englishSentences.length){staleReviews.push({id:item.id,review:item.translations.length,current:row.englishSentences.length});continue;}
  const source=row.id==='2010-21:p3'?row.chinese.replace('不拘一格的','缺乏明确重点的'):row.chinese;
  if(normalizeSource(item.translations.join(''))!==normalizeSource(source))throw Error(`Review changed source translation content: ${item.id}`);
  item.translations.forEach((translation,i)=>accepted.push([row.englishSentences[i],translation.trim()]));
}
if(seenReviewIds.size!==rows.length)throw Error(`Expected ${rows.length} reviewed paragraphs, got ${seenReviewIds.size}`);
const map={},conflicts=[];
for(const [sentence,translation] of accepted){
  if(map[sentence]&&map[sentence]!==translation) conflicts.push({sentence,translations:[map[sentence],translation]});
  else map[sentence]=translation;
}
for(const conflict of conflicts) delete map[conflict.sentence];
const sentenceTable=Object.fromEntries(rows.map(row=>[row.english,row.englishSentences]));
await writeFile(resolve(root,'web/sentences.js'),`window.SENTENCE_ZH=${JSON.stringify(map)};\nwindow.EN_SENTENCES_BY_TEXT=${JSON.stringify(sentenceTable)};\nwindow.splitEnglish=function(text){text=String(text||'');if(!text.trim())return [];const known=window.EN_SENTENCES_BY_TEXT[text]||window.EN_SENTENCES_BY_TEXT[text.trim()];if(known)return known.slice();return text.match(/[^.!?]+[.!?]+[”’"')\\]]*(?=\\s|$)|[^.!?]+$/g)?.map(x=>x.trim()).filter(Boolean)||[text.trim()]};\n`);
for(const row of rows)if(JSON.stringify(sentenceTable[row.english])!==JSON.stringify(row.englishSentences))throw Error(`Runtime sentence table mismatch: ${row.id}`);
await writeFile(resolve(root,'explanations/alignment_generation.log'),JSON.stringify({summary:counts,englishSentences:rows.reduce((n,r)=>n+r.englishSentences.length,0),chineseSentences:rows.reduce((n,r)=>n+r.chineseSentences.length,0),reviewedParagraphs:reviewed.length,reviewedMappings:accepted.length,staleReviews,conflicts:conflicts.length,activeMappings:Object.keys(map).length},null,2)+'\n');
console.log({summary:counts,englishSentences:rows.reduce((n,r)=>n+r.englishSentences.length,0),chineseSentences:rows.reduce((n,r)=>n+r.chineseSentences.length,0),reviewedParagraphs:reviewed.length,reviewedMappings:accepted.length,staleReviews,conflicts:conflicts.length});
