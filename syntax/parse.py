from pathlib import Path
import json,re,spacy
web=Path(__file__).resolve().parents[1]/'web'
papers=json.loads((web/'papers.js').read_text().split('=',1)[1].strip().rstrip(';'))
nlp=spacy.load('en_core_web_sm',exclude=['ner'])
texts={line.strip():None for p in papers for s in p['sections'] for line in s['text'].splitlines() if line.strip()}
roles={'nsubj':'主语','nsubjpass':'被动句主语','dobj':'宾语','attr':'表语','acomp':'表语','iobj':'间接宾语','ccomp':'从句补语','xcomp':'非限定补语','advcl':'状语从句','relcl':'定语从句','acl':'后置修饰','conj':'并列成分','csubj':'主语从句','appos':'同位语'}
analysis={}
for doc in nlp.pipe(texts,batch_size=32):
    sentences=[]
    for span in doc.sents:
        text=span.text.strip()
        if not text:continue
        sentences.append(text)
        if len(span)<3:continue
        root=span.root
        chunks=[]
        for t in span:
            if t==root:
                if t.pos_ in ['AUX','VERB']:
                    chunks.append(['核心谓语',' '.join(w.text for w in sorted([root]+[w for w in root.children if w.dep_ in ['aux','auxpass','neg','prt']],key=lambda x:x.i))])
                continue
            if t.dep_ not in roles or (t.head!=root and t.dep_ not in ('advcl','relcl','acl','ccomp','csubj')):continue
            phrase=' '.join(w.text for w in t.subtree if w.dep_!='punct')
            if phrase:chunks.append([roles[t.dep_],phrase])
        if chunks:analysis[text]=chunks
    texts[doc.text]=sentences
assert len(analysis)>1000
(web/'syntax.js').write_text('window.SYNTAX='+json.dumps(analysis,ensure_ascii=False,separators=(',',':'))+';\nwindow.SENTENCES='+json.dumps(texts,ensure_ascii=False,separators=(',',':'))+';\n')
print('spaCy',spacy.__version__,nlp.meta['version'],'段落',len(texts),'句法分析',len(analysis))
