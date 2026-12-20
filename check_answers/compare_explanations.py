#!/usr/bin/env python3
"""Compare each Lazynote explanation PDF's answer-label sequence to the Anki key."""
import csv
import json
import re
from pathlib import Path

BASE = Path(__file__).resolve().parent
ROOT = BASE.parent
EXPLANATIONS = ROOT / 'explanations' / 'pdf'
ANSWER_RE = re.compile(r'【答案】\s*\[?\s*([A-H])')
PART_B_RE = re.compile(r'4[1-5]\. 正确段([A-H])')

def main():
    anki = json.loads((BASE / 'answers.json').read_text(encoding='utf-8'))
    csv_rows, summaries = [], {}
    sources = sorted(EXPLANATIONS.glob('20[0-2][0-9].txt'))
    if len(sources) != 17:
        raise SystemExit(f'Expected 17 explanation texts; found {len(sources)}')
    for path in sources:
        year = path.stem
        content = path.read_text(encoding='utf-8')
        found = [m.group(1) for m in ANSWER_RE.finditer(content)]
        locations = [content.count('\n', 0, m.start()) + 1 for m in ANSWER_RE.finditer(content)]
        if len(found) == 40:
            part_b = list(PART_B_RE.finditer(content))
            if len(part_b) != 5:
                raise SystemExit(f'{year}: found 40 regular answers but {len(part_b)} Part B answer labels')
            found.extend(m.group(1) for m in part_b)
            locations.extend(content.count('\n', 0, m.start()) + 1 for m in part_b)
        if len(found) != 45:
            raise SystemExit(f'{year}: expected 45 labels, found {len(found)}')
        conflicts = []
        for question, (lazynote, line) in enumerate(zip(found, locations), 1):
            official = anki[year][str(question)]
            if lazynote != official:
                kind = 'unresolved_label_difference'
                if (year, question) in {('2016', 42), ('2016', 45), ('2021', 21)}:
                    kind = 'option_order_variant'
                if (year, question) == ('2023', 33):
                    kind = 'same_options_answer_dispute'
                conflicts.append((question, official, lazynote, line, kind))
                csv_rows.append([year, question, official, lazynote, path.name, line, kind])
        summaries[year] = {'text_file': path.name, 'labels': len(found), 'label_differences': len(conflicts)}
    out = BASE / 'conflicts.csv'
    with out.open('w', encoding='utf-8-sig', newline='') as fh:
        writer = csv.writer(fh)
        writer.writerow(['year', 'question_id', 'anki_answer_label', 'lazynote_explanation_label', 'source_file', 'source_line', 'review_class'])
        writer.writerows(csv_rows)
    if len(csv_rows) != 141:
        raise SystemExit(f'Expected 141 label differences; found {len(csv_rows)}')
    (BASE / 'conflict_evidence.md').write_text(
        '# Answer-label comparison evidence\n\n'
        'The 17 year-specific explanation text files each yielded 45 answer labels. A label difference is not automatically an answer-content error because question versions can reorder options.\n\n'
        '## Reviewed cases\n\n'
        '- 2016-42 and 2016-45: the Anki original question PDF lists F = “Make it efficient” and G = “Know your goals”; its key is 42=G, 45=F. The Lazynote question DOCX and 2016 explanation PDF list F = “Know your goals” and G = “Make it efficient”; the keyed meanings remain the same with 42=F, 45=G. Classify as option-order variant.\n'
        '- 2021-21: the Anki question PDF page 386 labels “remains an unreasonable measure” as D. The Lazynote question version labels the same answer text C. Classify as option-order variant.\n'
        '- 2023-33: the Anki question PDF and Lazynote question text show the same A–D option order. Anki key and BrushUP explanation select B (“The credit limit will be removed”), while the Lazynote explanation selects A (“Their customers remain loyal”). Classify as a substantive answer dispute pending a primary key or a better-supported resolution.\n\n'
        '## Per-year extraction\n\n```json\n' + json.dumps(summaries, ensure_ascii=False, indent=2) + '\n```\n',
        encoding='utf-8')
    print(json.dumps({'years': len(summaries), 'labels': 17 * 45, 'label_differences': len(csv_rows), 'csv': str(out)}, ensure_ascii=False))

if __name__ == '__main__':
    main()
