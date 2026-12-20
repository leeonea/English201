from pathlib import Path
import re,json
dest=Path(__file__).resolve().parent
out={}
for f in sorted((dest/'pdf').glob('*.txt')):
    texts=f.read_text().split('英语一真题(')[1:]
    assert len(texts)==9
    for n,body in zip([1,21,26,31,36,41,46],texts):
        body=re.split(r'题目与逐题解析|逐句解析|正确顺序|【答案】|^41\. 正确段|^1\. \[ A \]',body,flags=re.M)[0]
        blocks=[]
        english=True
        for line in body.splitlines():
            line=line.strip()
            if not line or '懒笔记' in line or line.isdigit() or 'lazynote.cn' in line:continue
            if re.search('[一-龥]',line):
                if english:blocks.append('')
                blocks[-1]+=line
                english=False
            elif len(re.findall('[a-zA-Z]',line))>5:english=True
        out[f.stem+'-'+str(n)]='\n\n'.join(blocks)
        assert len(out[f.stem+'-'+str(n)])>180,(f,n,blocks)
assert len(out)==119
# 排序题的解析在 PDF 中可能插入末段之前，按原卷候选项核对并合并句译。
web=dest.parent/'web'
papers=json.loads((web/'papers.js').read_text().split('=',1)[1].strip().rstrip(';'))
pairs=json.loads((web/'pairs.js').read_text().split('=',1)[1].strip().rstrip(';'))
for paper in papers:
    year=paper['year']
    section=paper['sections'][5]
    if '→' not in section['text']:continue
    rows=iter(pairs[f'{year}-5'].items())
    next(en for en,_ in rows if '→' in en)
    blocks=[]
    for i,option in enumerate(section['options']):
        remaining=''.join(option.split())
        parts=[]
        while remaining:
            en,zh=next(rows)
            en=''.join(en.split())
            assert en and remaining.startswith(en),(year,i,en)
            remaining=remaining[len(en):]
            parts.append(zh)
        blocks.append(f'[{chr(65+i)}] '+''.join(parts))
    assert next(rows,None) is None,year
    out[f'{year}-41']='\n\n'.join(blocks)
out['2011-46']='詹姆斯·艾伦在《As a Man Thinketh》（意为“人如其所思”）中，以“思想是编织人生的大师”为主题，阐述了思想如何塑造人的内在品格和外部境遇，深入探讨了自助类著作的核心理念。'+'\n\n'+out['2011-46'].split('\n\n',1)[1]
(dest/'passages.json').write_text(json.dumps(out,ensure_ascii=False))
