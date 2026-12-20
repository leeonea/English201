import {readFile,writeFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import {resolve} from 'node:path';

const root=resolve(import.meta.dirname,'..');
const context={window:{}};
for(const file of ['papers.js','notes.js','dict.js']) runInNewContext(await readFile(resolve(root,'web',file),'utf8'),context);
const papers=context.window.PAPERS,notes=context.window.NOTES,dict=context.window.DICT;
const phrases=JSON.parse(await readFile(resolve(root,'lexicon/phrases.json'),'utf8'));
const glosses={
  'above all':'首先；尤其重要的是','after all':'毕竟；终究','as for':'至于','as usual':'像往常一样',
  'at best':'充其量；在最好情况下','at first':'起初；一开始','at the cost of':'以……为代价',
  'by comparison':'相比之下','by definition':'按定义；顾名思义','by the way':'顺便说一下',
  'consistent with':'与……一致','contrary to':'与……相反','except for':'除……之外',
  'in addition':'此外','in brief':'简言之','in comparison':'相比之下','in conclusion':'总之',
  'in consequence':'因此','in contrast to':'与……相比','in principle':'原则上','in theory':'理论上',
  'in this way':'通过这种方式','in time':'及时；最终','on average':'平均而言','on occasion':'偶尔',
  'on the basis of':'根据；以……为基础','on the whole':'总体而言','parallel with':'与……同时；与……平行',
  'peculiar to':'……特有的','thanks to':'多亏；由于','to be brief':'简而言之','to be fair':'公平地说',
  'to the contrary':'恰恰相反','act as':'充当；担任','adapt to':'适应','adapting to':'适应',
  'apart from':'除……之外','at all costs':'不惜一切代价','by all means':'务必；当然可以',
  'by way of':'通过；作为','call for':'需要；要求','close in on':'接近；逼近','compete with':'与……竞争',
  'consisted of':'由……组成','contribute to':'促成；有助于','coped with':'应付；处理','decide on':'选定；决定',
  'deriving from':'源自；由……产生','drew in':'吸引；引来','end up':'最终；结果','extended to':'延伸至',
  'follow up':'跟进；后续','for fear that':'唯恐；以免','go in for':'爱好；从事','held on':'坚持；继续',
  'hinted at':'暗示','in a word':'总之','in case':'以防；如果','in case that':'如果','in line with':'与……一致',
  'in that':'因为；在于','in the form of':'以……形式','in the name of':'以……名义','in the way of':'在……方面；妨碍',
  'insist on':'坚持','now that':'既然；由于','on behalf of':'代表','open up':'打开；开辟','pick up':'捡起；学会；恢复',
  'pointing at':'指向','prior to':'在……之前','provide for':'供养；为……作准备','ran out':'用完；耗尽',
  'relying on':'依赖','set off':'出发；引发','settled down':'定居；平静下来','so long as':'只要','so that':'以便；因此',
  'stand up for':'支持；维护','started out':'开始；起初是','stock up on':'储备','went by':'经过；（时间）过去',
  'with regard to':'关于','yield to':'屈服于；让步于'
};
const directions={
  'Read the following text. Choose the best word(s) for each numbered blank and mark A, B, C or D on the ANSWER SHEET. (10 points)':'阅读下文。每个空格有四个选项，请从 A、B、C、D 中选择最佳选项，并在答题卡上作答。（10分）',
  'For each numbered blank in the following passage,there are four choices marked [A].[B].[C].and [D].Choose the best one and mark your answer on ANSWER SHEET 1 by blackening the corresponding letter in the brackets with a pencil.(10 points)':'下文每个空格有四个选项，分别标为 [A]、[B]、[C]、[D]。请选择最佳选项，并用铅笔在答题卡 1 上涂黑括号内相应字母。（10分）'
};
const out={};
function put(key,value,source){
  key=String(key||'').trim();value=String(value||'').trim();
  if(!key||!value)throw Error(`Empty supplement value: ${source}`);
  if(out[key]&&out[key]!==value)throw Error(`Conflicting supplement: ${source}`);
  out[key]=value;
}
let clozeDirections=0,clozePhrases=0,translationReferences=0;
for(const paper of papers){
  const cloze=paper.sections.find(s=>s.type==='cloze');
  const instruction=(cloze.text||'').split(/\n/).find(line=>line.trim())?.trim();
  if(!directions[instruction])throw Error(`Missing cloze direction translation: ${paper.year}`);
  put(instruction,directions[instruction],`${paper.year} cloze directions`);clozeDirections++;
  for(const q of cloze.questions||[])for(const option of q.options||[]){
    const term=String(option).trim(),lower=term.toLowerCase();
    if(dict[lower])continue;
    const meaning=phrases[lower]||glosses[lower];
    if(!meaning)throw Error(`Missing option gloss: ${paper.year}-${q.id} ${term}`);
    put(term,meaning,`${paper.year}-${q.id} option`);clozePhrases++;
  }
  const translation=paper.sections.find(s=>s.type==='translation');
  for(const q of translation.questions||[]){
    const reference=notes[`${paper.year}-${q.id}`]?.reference;
    if(!reference)throw Error(`Missing translation reference: ${paper.year}-${q.id}`);
    put(q.stem,reference,`${paper.year}-${q.id} reference`);translationReferences++;
  }
}
if(clozeDirections!==17||translationReferences!==85)throw Error('Unexpected source coverage');
await writeFile(resolve(root,'web/supplement.js'),`window.SUPPLEMENT=${JSON.stringify(out)};\n`);
const phraseKeys=Object.keys(out).filter(key=>!directions[key]&&!papers.some(p=>p.sections.find(s=>s.type==='translation')?.questions.some(q=>q.stem.trim()===key)));
const report=`# 完形说明、短语与英译汉句译补充核验\n\n生成方式：读取当前离线题库、解析参考译文、ECDICT 词典与项目短语表；脚本不改写题目或源解析。\n\n| 项目 | 数量 | 核验结果 |\n|---|---:|---|\n| 完形说明译文 | ${clozeDirections} 次覆盖、${Object.keys(directions).length} 种原句 | 每个年份均有精确原文键 |\n| 完形选项短语译文 | ${phraseKeys.length} 个去重短语键、${clozePhrases} 次选项出现 | 对词典未收录的短语使用项目短语表或人工补义 |\n| 英译汉题干参考译文 | ${translationReferences} 条 | 按年份与题号读取 NOTES.reference，题干键无冲突 |\n| 补充字典总条目 | ${Object.keys(out).length} 条 | 原文键唯一、译文非空 |\n\n普通单词选项由应用词典提供释义；本文件只补短语、完形说明及英译汉参考译文。解析中的整篇译文不复制到句级映射。\n\n构建命令：\`node explanations/build_supplement.mjs\`。\n`;
await writeFile(resolve(root,'explanations/supplement_quality.md'),report);
console.log({clozeDirections,clozePhrases,translationReferences,total:Object.keys(out).length,phrases:phraseKeys.length});
