#!/usr/bin/env python3
"""Compare the app question-bank answer fields against an independent answer key."""
import csv
import json
from pathlib import Path

BASE = Path(__file__).resolve().parent
ROOT = BASE.parent

def main():
    reference = json.loads((BASE / 'answers.json').read_text(encoding='utf-8'))
    papers_js = (ROOT / 'web' / 'papers.js').read_text(encoding='utf-8')
    payload = papers_js.split('window.PAPERS=', 1)[1].rsplit(';', 1)[0]
    papers = json.loads(payload)
    by_year = {str(p['year']): p for p in papers}
    rows = []
    for year, expected in reference.items():
        paper = by_year.get(year)
        primary = {}
        if paper:
            for section in paper.get('sections', []):
                for question in section.get('questions', []):
                    qid = str(question.get('id', ''))
                    if qid in expected:
                        if qid in primary:
                            raise ValueError(f'Duplicate primary question {year}-{qid}')
                        value = question.get('answer')
                        primary[qid] = str(value).strip().upper() if value is not None else ''
        for qid, answer in expected.items():
            actual = primary.get(qid, '')
            status = 'MATCH' if actual == answer else 'MISSING_PRIMARY' if not actual else 'LABEL_DIFFERENCE'
            if (year, qid) in {('2016', '42'), ('2016', '45'), ('2021', '21')} and actual != answer:
                status = 'OPTION_ORDER'
            if (year, qid) == ('2023', '33') and actual != answer:
                status = 'ANSWER_DISPUTE'
            rows.append((year, qid, answer, actual, status))
    out = BASE / 'primary_comparison.csv'
    with out.open('w', newline='', encoding='utf-8-sig') as fh:
        writer = csv.writer(fh)
        writer.writerow(['year', 'question_id', 'independent_answer', 'paper_answer', 'status'])
        writer.writerows(rows)
    counts = {status: sum(row[4] == status for row in rows) for status in ('MATCH', 'LABEL_DIFFERENCE', 'MISSING_PRIMARY', 'OPTION_ORDER', 'ANSWER_DISPUTE')}
    print(f'Compared {len(rows)} answers: {counts}; report={out}')
    if len(rows) != 765:
        raise SystemExit(f'Expected 765 reference items, found {len(rows)}')

if __name__ == '__main__':
    main()
