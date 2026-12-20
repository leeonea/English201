#!/usr/bin/env python3
"""Extract 2010–2026 English I answer keys from the independent Anki Pipeline PDF."""
import json
import re
from pathlib import Path

import pymupdf

BASE = Path(__file__).resolve().parent
PDF = BASE / 'english1_answers.pdf'
OUT = BASE / 'anki_pipeline_answers.json'

def extract_page(text):
    year_match = re.search(r'(20\d{2})\s*年全国硕士研究生招生考试', text)
    if not year_match:
        return None
    year = int(year_match.group(1))
    if not 2010 <= year <= 2026:
        return None
    if 'Section I Use of English' not in text:
        return None
    lines = [line.strip() for line in text.splitlines() if line.strip()]
    answers = {}
    i = 0
    while i < len(lines):
        if lines[i] != '题号':
            i += 1
            continue
        i += 1
        numbers = []
        while i < len(lines) and re.fullmatch(r'\d{1,2}', lines[i]):
            numbers.append(int(lines[i]))
            i += 1
        if i >= len(lines) or lines[i] != '答案':
            i += 1
            continue
        i += 1
        choices = []
        while i < len(lines) and re.fullmatch(r'[A-G]', lines[i]):
            choices.append(lines[i])
            i += 1
        if len(numbers) != len(choices) or not numbers:
            raise ValueError(f'{year}: unmatched table numbers={numbers} choices={choices}')
        for number, choice in zip(numbers, choices):
            if number in answers:
                raise ValueError(f'{year}: duplicate question {number}')
            answers[number] = choice
    if set(answers) != set(range(1, 46)):
        raise ValueError(f'{year}: expected questions 1-45, found {sorted(answers)}')
    return {'year': year, 'answers': {str(k): answers[k] for k in range(1, 46)}}

def main():
    if not PDF.is_file() or PDF.stat().st_size < 100_000:
        raise SystemExit(f'Missing or incomplete source PDF: {PDF}')
    doc = pymupdf.open(PDF)
    result = [entry for page in doc if (entry := extract_page(page.get_text()))]
    years = [entry['year'] for entry in result]
    if years != list(range(2010, 2027)):
        raise SystemExit(f'Expected each year 2010–2026 once; got {years}')
    OUT.write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(f'Extracted {len(result)} years and {sum(len(x["answers"]) for x in result)} answers from {len(doc)} pages.')

if __name__ == '__main__':
    main()
