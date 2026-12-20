import re
import sys
import json
import subprocess
import tempfile
from pathlib import Path

sentences = list(json.loads(Path('web/sentences.js').read_text().splitlines()[0].split('=', 1)[1].rstrip(';')))
pairs=json.loads(Path('web/pairs.js').read_text().split('=',1)[1].strip().rstrip(';'))
marked=[re.sub(r'⟦\s*\(\d+\)\s*|⟧','',line) for section,rows in pairs.items() if section.endswith('-6') for line in rows if '⟦' in line]
assert len(marked)==85
with tempfile.TemporaryDirectory() as work:
    test = Path(work) / 'VoiceTextTest.java'
    test.write_text('''package cn.enstudy.english201;
import java.io.*;
class VoiceTextTest {
    public static void main(String[] args) throws Exception {
        assert VoiceText.standalone("the").equals("The.");
        assert VoiceText.standalone("OF").equals("Of.");
        assert VoiceText.standalone("Is").equals("is!");
        assert VoiceText.standalone("of the people").equals("of the people");
        assert VoiceText.standalone("in").equals("in");
        BufferedReader reader = new BufferedReader(new InputStreamReader(System.in,"UTF-8"));
        String line;
        while ((line = reader.readLine()) != null) {
            for (int start=0; start<line.length();) {
                int end=VoiceText.end(line,start);
                assert end>start && end-start<=240;
                assert !Character.isHighSurrogate(line.charAt(end-1));
                System.out.println(line.substring(start,end));
                start=end;
            }
            System.out.println();
        }
    }
}''')
    subprocess.run(['javac', '--release', '8', '-d', work, str(test), 'android/src/main/java/cn/enstudy/english201/VoiceText.java'],check=True)
    lines=sentences+marked+['a'*239+'🌊'+'c'*500,'A word, '*500]
    result=subprocess.run(['java','-ea','-cp',work,'cn.enstudy.english201.VoiceTextTest'],input='\n'.join(lines)+'\n',text=True,capture_output=True,check=True)
    parts=[block.splitlines() for block in result.stdout.removesuffix('\n\n').split('\n\n')]
    assert [''.join(row) for row in parts]==lines
    print('通过',len(sentences),'句阅读原文、85 个英译汉画线句分段与逐字回拼，超长字符串及代理对边界')
    if __name__=='__main__' and sys.argv[1:]:
        chosen=[min(range(len(sentences)),key=lambda i:abs(len(sentences[i])-n)) for n in (65,155,300,600)]
        Path(sys.argv[1]).write_text(json.dumps([parts[i] for i in chosen]))
