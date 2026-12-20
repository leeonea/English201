import sys, csv, collections, hashlib, json, re, zipfile
from pathlib import Path

apk = Path(sys.argv[1] if len(sys.argv)>1 else "result/English201.apk")
with zipfile.ZipFile(apk) as z:
    assert z.testzip() is None
    names = set(z.namelist())
    dex = z.read("classes.dex")
    assert all(b"Lcn/enstudy/english201/" + cls + b";" in dex for cls in (b"VoiceClient",b"VoiceService",b"OfflineEnglishVoice",b"VoiceAudio"))
    assert b"keyboard-visible" in dex and b"getRootWindowInsets" in dex
    assert b"android/speech/tts" not in dex
    assert b"setKeepScreenOn" in dex and b"haptic" in dex
    js = z.read("assets/web/study.bundle.js")
    assert not any(k in js for k in (b"speechSynthesis", b"SpeechSynthesisUtterance", b"setVoiceMode"))
    print("安装包未引用安卓系统 TTS 或网页系统朗读接口")
    manifest = z.read("AndroidManifest.xml")
    assert all(any(text.encode(enc) in manifest for enc in ("utf-8","utf-16-le")) for text in (":voice",".VoiceService"))
    print("语音服务、独立进程声明与客户端已打包")
    assert {"classes.dex", "AndroidManifest.xml", "res/drawable-anydpi-v26/book_icon.xml",
            "res/drawable/book_icon.xml", "res/drawable/peak.png", "assets/web/art/quill-night.webp"} <= names
    print("自适应图标、旧版图标与深色语法插图齐全")
    assert not any(re.search(r"keystore|\.jks$|\.p12$|password|\.pem$", n, re.I) for n in names)
    for abi in ["arm64-v8a","armeabi-v7a","x86","x86_64"]:
        assert any(n.startswith("lib/"+abi+"/") and "sherpa" in n for n in names)
    assert any(n.endswith("ljspeech-medium.onnx") and z.getinfo(n).file_size>60000000 for n in names)
    assert "assets/voice/THIRD_PARTY_NOTICES.md" in names
    print("四种 ABI 与朗读模型文件检查通过")
    files = [p for p in Path("web").rglob("*") if p.is_file()]
    for p in files:
        assert z.read("assets/" + str(p)) == p.read_bytes(), p
    assert len(list(Path("web/img").glob("*_b.jpg"))) == 17
    print("离线文件逐字节一致", len(files))
papers, notes = [json.loads(Path("web", f"{f}.js").read_text().split("=",1)[1].strip().rstrip(";")) for f in ("papers","notes")]
assert [p["year"] for p in papers] == list(range(2010,2027))
assert len(notes) == 884 and sum(bool(n.get("passage")) for n in notes.values()) == 119
for p in papers:
    qs = [q for s in p["sections"] for q in s["questions"]]
    assert [q["id"] for q in qs] == list(range(1,53))
    for q in qs:
        i = q["id"]
        key = f"{p['year']}-{i}"
        n = notes[key]
        assert n["explain"].strip(), key
        if i <= 45:
            m = re.search(r"【答案】\s*\[?\s*([A-H])|正确段([A-H])", n["explain"])
            assert m and q["answer"] in m.groups(), key
            if 21 <= i <= 40:
                assert n["translation"].strip(), key
        else:
            assert n["reference"].strip(), key
print("17 套 884 题，765 个答案与解析一致，340 道阅读题译文，119 道主观题参考答案")
print(apk.stat().st_size, hashlib.sha256(apk.read_bytes()).hexdigest())

with open("check_answers/crosscheck.csv",encoding="utf-8-sig") as f:
    rows=list(csv.DictReader(f))
counts=collections.Counter(r["status"] for r in rows)
assert counts==dict(CONTENT_MATCH=612,OPTION_ORDER_EQUIVALENT=140,TEXT_VARIANT_EQUIVALENT=12,ANSWER_DISPUTE=1)
index={(r["year"],r["question_id"]):r for r in rows}
assert len(index)==765
for p in papers:
    for sec in p["sections"]:
        for q in sec["questions"]:
            if q["id"]>45: continue
            r=index[str(p["year"]),str(q["id"])]
            assert q["answer"]==r["app_answer"]
            assert bool(q.get("disputed"))==(r["status"]=="ANSWER_DISPUTE")
            choice=(q["options"] or sec["options"])[ord(q["answer"])-65]
            assert choice.strip()==r["app_selected_content"].strip(), (p["year"],q["id"])
print("打包答案和对应选项逐题匹配独立复核表",dict(counts))
table = Path('web/sentences.js').read_text().splitlines()
zh, parts = (json.loads(line.split('=',1)[1].rstrip(';')) for line in table[:2])
assert len(zh)==1344 and len(parts)==425
for paragraph, sentences in parts.items():
    assert ''.join(paragraph.split())==''.join(''.join(sentences).split())
    assert all(zh[s].strip() for s in sentences)
print('逐句译文核验通过，425 段，1344 句')
pairs=json.loads(Path('web/pairs.js').read_text().split('=',1)[1].strip().rstrip(';'))
assert set(pairs)=={f'{year}-{index}' for year in range(2010,2027) for index in [5,6]}
for index,expected in [(5,651),(6,352)]:
    rows=[(en,zh) for key,table in pairs.items() if key.endswith(f'-{index}') for en,zh in table.items()]
    assert len(rows)==expected and all(en.strip() and zh.strip() and '\ufffd' not in zh for en,zh in rows)
assert notes['2011-46']['passage'].split('\n\n')[0] in pairs['2011-6'].values()
print('新题型与英译汉句译核验通过，34 个篇目，651 + 352 条')
