import re,json
from pathlib import Path
root=Path(__file__).resolve().parent
groups={k:{} for k in ['reading','cloze','new','subjective']}
answers={}
# PDF 双栏跨页时，部分候选段接在逐题解析之后。
option_tails={
    "2010-41": "sector is growing quickly as more Europeans",
    "2011-41": "[ G ] The subtle and intelligent little book",
    "2017-41": "combines the darkness of Oliver Twist",
    "2018-41": "1866, the construction of the North Wing",
    "2019-42": "最低工资会迫使企业雇用更少的人",
    "2023-41": "says Heather Hansen, journalist and author",
    "2025-41": "travelled the length and breadth of Britain",
    "2026-41": "loiter unseen in the lives of others."
}
def tidy(s):
    s=re.sub(r'(?m)^(?:\s*\d{1,2}\.\s*)?\[ [A-H] \] .*?$','',s)
    s=re.sub(r'(?m)^(?:[234]\d|50)\. [a-zA-Z].*?$','',s)
    s=re.sub(r'\n\s*\n+','\n',s.strip())
    return re.sub(r'(?<=[\u4e00-\u9fff，、「“])\n(?=[\u4e00-\u9fff，。、“])','',s)
def stop(s):
    return re.split(r'(?m)^(?:[A-Z] ){4,}',s)[0]
for f in sorted((root/'pdf').glob('*.txt')):
    year=f.stem
    raw=re.sub(r'(?m)^.*lazynote.cn.*\n','',f.read_text())
    parts=raw.split('英语一真题(')
    a=re.findall(r'【答案】\s*\[?\s*([A-H])',raw)+re.findall(r'4[1-5]\. 正确段([A-H])',raw)
    assert len(a)==45
    answers[year]={i+1:v for i,v in enumerate(a)}
    def put(group,i,**fields):
        key=f'{year}-{i}'
        assert key not in groups[group]
        groups[group][key]={k:tidy(v) for k,v in fields.items()}
    for i,s in enumerate(stop(parts[1]).split('【答案】')[1:],1):
        put('cloze',i,explain='【答案】'+re.sub(r'\n\d+\.\s*$','',s))
    for j,b in enumerate(parts[2:6]):
        s=stop(b.split('题目与逐题解析')[1])
        s=re.sub(r'(?m)^(?:\d{2}\. [A-Za-z“"‘\(].*|\[ [A-D] \] .*)\n','',s)
        s='\n'.join(l.strip() for l in s.splitlines() if l.strip())
        m=list(re.finditer(r'(?m)^A[)）] .+',s))
        if len(m)!=5:
            print('检查',year,j,len(m));continue
        starts=[s.rfind('\n',0,x.start()-1)+1 if i else 0 for i,x in enumerate(m)]+[len(s)]
        for i in range(5):
            block=s[starts[i]:starts[i+1]]
            tr,ex=block.split('【答案】')
            put('reading',21+j*5+i,translation=tr,explain='【答案】'+ex)
    b=stop(parts[6])
    head=r'(?m)^4[1-5]\. 正确段' if '正确段' in b else r'【答案】'
    indices=[x.start() for x in re.finditer(head,b)]+[len(b)]
    if len(indices)!=6:print('新题',year,len(indices));continue
    for i in range(5):
        chunk=b[indices[i]:indices[i+1]]
        tail=option_tails.get(f'{year}-{41+i}')
        if tail:
            chunk,sep,_=chunk.partition('\n'+tail)
            assert sep and chunk.rstrip().endswith('。'),(year,41+i)
        put('new',41+i,explain=re.sub(r'\n4[1-5]\.\s*\(.*$','',chunk.strip()))
    for i,t in enumerate(stop(parts[7]).split('【意群】')[1:]):
        ex,ref=t.split('【译文】')
        ref=re.split(r'\n\s*\(4[7-9]\)|\n\s*\(50\)',ref)[0]
        put('subjective',46+i,explain='【意群】'+ex,reference=ref)
    for i,t in enumerate(parts[8:]):
        t=stop(t).split('【参考范文')[1].split('】',1)[1]
        ref,zh=t.split('【参考译文】')
        put('subjective',51+i,reference=ref,explain='【参考译文】'+zh)
for name,data in [*groups.items(),('keys',answers)]:
    print(name,len(data))
    (root/(name+'.json')).write_text(json.dumps(data,ensure_ascii=False))
