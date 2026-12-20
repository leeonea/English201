import json,sys
from pathlib import Path
base=Path(__file__).resolve().parent
data={}
for part,lo,hi in [('cloze',1,20),('reading',21,40),('new',41,45),('subjective',46,52)]:
    f=base/(part+'.json')
    if '--preview' in sys.argv and not f.exists():continue
    items=json.loads(f.read_text())
    assert set(items)=={f'{y}-{i}' for y in range(2010,2027) for i in range(lo,hi+1)},part
    for k,n in items.items():
        assert (n.get('explain') or n.get('reference')) and all(isinstance(v,str) for v in n.values()),k
        txt=' '.join(n.values())
        assert 'lazynote.cn' not in txt and '懒笔记刷题站' not in txt and '�' not in txt,k
    print(part,len(items))
    data.update(items)
for k,v in json.loads((base/'passages.json').read_text()).items():
    data.setdefault(k,{})['passage']=v
if '--preview' not in sys.argv:
    assert len(data)==884
    assert sum(bool(n.get('passage')) for n in data.values())==119
    assert all(n.get('reference') for k,n in data.items() if int(k.split('-')[1])>=46)
    assert all(n.get('translation') for k,n in data.items() if 21<=int(k.split('-')[1])<=40)
    data['2023-33']['explain']='本题存在答案分歧。此卷解析选 A，Anki Pipeline 答案速查选 B。请结合原文判断，本题不计入错题。\n'+data['2023-33']['explain']
for k, edits in json.loads((base.parent/'papers/errata.json').read_text()).items():
    for old,new in edits.items():
        data[k]['explain']=data[k]['explain'].replace(old,new)
out=base.parent/'web/notes.js'
out.write_text('window.NOTES='+json.dumps(data,ensure_ascii=False,separators=(',',':'))+';\n')
print('共',len(data),'项，字节数',out.stat().st_size)
