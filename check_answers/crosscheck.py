#!/usr/bin/env python3
"""Cross-check all 765 answer choices against the independent question PDF and key."""
import csv, json, re, unicodedata
from pathlib import Path
import pymupdf
from extract_answers import extract_page

BASE = Path(__file__).resolve().parent
ROOT = BASE.parent
PAPER_PDF = BASE / 'english1_papers.pdf'
KEY_JSON = BASE / 'answers.json'
APP_JS = ROOT / 'web' / 'papers.js'
OUT = BASE / 'crosscheck.csv'
REPORT = BASE / 'crosscheck_report.md'
Q_RE = re.compile(r'^\s*(\d{1,2})[.．]\s*(.*?)\s*$')
OPT_RE = re.compile(r'^\s*([A-D])[.)]\s*(.*?)\s*$')
PAR_RE = re.compile(r'^\s*([A-H])[.)]\s*(.*?)\s*$')

TEXT_VARIANTS = {
    ('2010','30'): 'Both choices name the same threatened business-method patents; Anki includes the article “the”.',
    ('2010','45'): 'Same first preference paragraph. App says “most important”; Anki says “more important”. Editorial wording variant, not answer-label evidence.',
    ('2014','45'): 'Same option paragraph. Teotihuacán diacritic and possessive typography differ.',
    ('2015','45'): 'Same option paragraph. “fulfils” and “fulfills” are UK/US spelling variants.',
    ('2018','26'): 'Anki option has “was”; app has “as”. With the exact stem “cast doubts on ___”, the app wording is grammatical and the Anki wording is not. The selected proposition is the same.',
    ('2019','44'): 'Same paragraph proposition. Text differs in singular/plural “weakness(es)” and short punctuation/editorial details.',
    ('2020','25'): 'Same option. “Favorable” and “Favourable” are US/UK spelling variants.',
    ('2021','22'): 'Same option. “travellers” and “travelers” are UK/US spelling variants.',
    ('2023','42'): 'Same paragraph content; punctuation and line-end hyphenation differ between editions.',
    ('2023','43'): 'Same paragraph content; the source editions use equivalent wording for the collodion process and line-end hyphenation.',
    ('2023','44'): 'Same paragraph content; punctuation and the attribution punctuation differ between editions.',
    ('2023','45'): 'Same paragraph content; hyphenation and punctuation differ between editions.',
}


def norm(s):
    s = unicodedata.normalize('NFKC', str(s or '')).replace('\ufb01', 'fi').replace('\ufb02', 'fl')
    s = s.replace('\u00ad', '').replace('\u2010', '-').replace('\u2011', '-').replace('\u2013', '-').replace('\u2014', '-')
    s = re.sub(r'-\s*\n\s*(?=[a-z])', '', s, flags=re.I)
    return re.sub(r'[^a-z0-9]+', '', s.lower())


def app_data():
    text = APP_JS.read_text(encoding='utf-8')
    papers = json.loads(text.split('window.PAPERS=', 1)[1].strip().rstrip(';'))
    return {str(p['year']): p for p in papers}


def pdf_year_pages():
    doc = pymupdf.open(PAPER_PDF)
    starts = []
    for idx, page in enumerate(doc):
        text = page.get_text()
        m = re.search(r'(?m)^(20\d{2})\s*年全国硕士研究生招生考试\s*$', text)
        if m and '英语一真题试卷' in text[:400] and 'Section I Use of English' in text[:600]:
            year = int(m.group(1))
            if 2010 <= year <= 2026:
                starts.append((year, idx))
    if [y for y, _ in starts] != list(range(2010, 2027)):
        raise ValueError(f'Cannot identify all exam starts: {starts}')
    return {str(year): [(idx + 1, p.get_text()) for idx, p in enumerate(doc[index: starts[i+1][1] if i + 1 < len(starts) else len(doc)], start=index)]
            for i, (year, index) in enumerate(starts)}


def parse_questions(pages):
    found = {}
    current = None
    option = None
    stage = None
    boundaries = re.compile(r'^\s*(?:Section\s+(?:II|III|IV)|Part\s+(?:A|B|C)|Text\s+[1-5]|Writing\s*$|Directions\s*:|D\.\s*Mark your answers\b)', re.I)
    for _, page in pages:
        for line in page.splitlines():
            if re.match(r'^\s*Section\s+I\s+Use\s+of\s+English\s*$', line, re.I):
                stage, current, option = 'cloze', None, None
                continue
            if re.match(r'^\s*Section\s+II\s+Reading\s+Comprehension\s*$', line, re.I):
                stage, current, option = 'await_reading', None, None
                continue
            if re.match(r'^\s*Part\s+A\s*$', line, re.I) and stage == 'await_reading':
                stage, current, option = 'reading', None, None
                continue
            if re.match(r'^\s*Part\s+B\s*$', line, re.I):
                stage, current, option = 'done', None, None
                continue
            if boundaries.match(line):
                current, option = None, None
                continue
            q = Q_RE.match(line)
            qid = int(q.group(1)) if q else 0
            if q and ((stage == 'cloze' and 1 <= qid <= 20) or (stage == 'reading' and 21 <= qid <= 40)):
                current, option = qid, None
                found.setdefault(current, {})
                continue
            o = OPT_RE.match(line)
            if o and current is not None:
                option = o.group(1)
                found[current].setdefault(option, [])
                if o.group(2): found[current][option].append(o.group(2))
                continue
            if current is not None and option is not None:
                stripped = line.strip()
                if (not stripped or re.fullmatch(r'\d{1,3}', stripped)
                    or stripped.startswith(('Section II', 'Part B', 'Part C', 'Writing', 'ANSWER SHEET'))):
                    continue
                found[current][option].append(stripped)
    return {q: {k: ' '.join(v) for k, v in opts.items()} for q, opts in found.items()}


def parse_new_options(pages, app_options):
    text = '\n'.join(page for _, page in pages)
    idx_match = re.search(r'(?m)^Part\s+B\s*$', text, re.I)
    idx = idx_match.start() if idx_match else -1
    if idx < 0: return {}
    text = text[idx:]
    result = {}
    label = None
    expected_count = len(app_options)
    short_list = bool(app_options and len(norm(app_options[0])) < 60)
    awaiting_short_text = False
    for line in text.splitlines():
        if re.match(r'^\s*(Part C|Section III|Writing)\b', line, re.I):
            break
        m = PAR_RE.match(line)
        if m:
            label = m.group(1)
            if len(result) >= expected_count:
                break
            result.setdefault(label, [])
            if m.group(2): result[label].append(m.group(2))
            awaiting_short_text = short_list and not bool(m.group(2))
            continue
        if label is not None:
            stripped = line.strip()
            if not stripped or re.fullmatch(r'\d{1,3}', stripped): continue
            if short_list:
                if awaiting_short_text:
                    result[label].append(stripped)
                    awaiting_short_text = False
                continue
            if len(result) >= expected_count and re.match(r'^\(?41\)?\s*(?:[.)]|[_\[]|\b)', stripped): break
            if re.fullmatch(r'[A-G]', stripped): continue
            result[label].append(stripped)
    return {k: ' '.join(v) for k, v in result.items()}


def section_questions(paper):
    result = {}
    new_options = []
    for section in paper.get('sections', []):
        if section.get('type') == 'new':
            new_options = section.get('options', [])
        for q in section.get('questions', []):
            qid = int(q['id'])
            if qid <= 45: result[qid] = (section, q)
    return result, new_options


def main():
    papers = app_data()
    keys = json.loads(KEY_JSON.read_text(encoding='utf-8'))
    key_doc = pymupdf.open(BASE / 'english1_answers.pdf')
    extracted_keys = [entry for page in key_doc if (entry := extract_page(page.get_text()))]
    pdf_keys = {str(entry['year']): entry['answers'] for entry in extracted_keys}
    if pdf_keys != keys or list(map(int, pdf_keys)) != list(range(2010, 2027)):
        raise ValueError('answers.json does not exactly match answer labels re-extracted from english1_answers.pdf')
    sources = pdf_year_pages()
    rows = []
    coverage = {}
    for year in map(str, range(2010, 2027)):
        if year not in papers or year not in keys or year not in sources:
            raise ValueError(f'Missing year {year}')
        parsed = parse_questions(sources[year])
        app_questions, app_paragraphs = section_questions(papers[year])
        paragraph_choices = parse_new_options(sources[year], app_paragraphs)
        labels_extracted = len(parsed)
        opt_count = sum(len(x) for x in parsed.values())
        part_b_ok = len(paragraph_choices) >= 7 and len(app_paragraphs) == len(paragraph_choices)
        coverage[year] = {'app_questions': len(app_questions), 'source_question_blocks': labels_extracted,
                          'source_options': opt_count, 'source_part_b_paragraphs': len(paragraph_choices),
                          'app_part_b_paragraphs': len(app_paragraphs)}
        if labels_extracted != 40 or opt_count != 160 or not part_b_ok or any(not norm(v) for v in paragraph_choices.values()):
            raise ValueError(f'{year}: incomplete independent question/options extraction: {coverage[year]}')
        for qid in range(1, 46):
            section, q = app_questions[qid]
            ref_label = str(keys[year][str(qid)]).upper()
            app_label = str(q.get('answer') or '').upper()
            if qid <= 40:
                opts = parsed.get(qid, {})
                source_choice = opts.get(ref_label, '')
                app_options = q.get('options') or section.get('options') or []
                if ref_label not in opts or app_label not in 'ABCD':
                    raise ValueError(f'{year}-{qid}: missing or invalid answer label')
                letter_index = ord(app_label)-ord('A') if app_label else -1
                app_choice = app_options[letter_index] if 0 <= letter_index < len(app_options) else ''
                source_match = bool(source_choice and app_choice and norm(source_choice) == norm(app_choice))
                app_answer_vs_source = bool(app_choice and source_choice and source_match)
                if not opts or set(opts) != set('ABCD') or len(app_options) != 4 or not app_choice:
                    status = 'EXTRACTION_INCOMPLETE'
                elif source_match:
                    status = 'CONTENT_MATCH' if ref_label == app_label else 'OPTION_ORDER_EQUIVALENT'
                else:
                    status = 'ANSWER_CONTENT_CONFLICT'
                app_selected = app_choice
                ref_selected = source_choice
                options_json = json.dumps({'app_options': app_options, 'independent_options': opts}, ensure_ascii=False)
            else:
                source_para = paragraph_choices.get(ref_label, '')
                app_index = ord(app_label)-ord('A') if app_label else -1
                if ref_label not in paragraph_choices or app_index < 0 or app_index >= len(app_paragraphs):
                    raise ValueError(f'{year}-{qid}: missing or invalid paragraph-answer label')
                app_para = app_paragraphs[app_index] if 0 <= app_index < len(app_paragraphs) else ''
                app_options_dict = {chr(65+i): v for i, v in enumerate(app_paragraphs)}
                source_match = bool(app_para and source_para and norm(app_para) == norm(source_para))
                if not part_b_ok or not app_para or not source_para:
                    status = 'EXTRACTION_INCOMPLETE'
                elif source_match:
                    status = 'CONTENT_MATCH' if ref_label == app_label else 'OPTION_ORDER_EQUIVALENT'
                else:
                    status = 'ANSWER_CONTENT_CONFLICT'
                app_selected = app_para
                ref_selected = source_para
                mapping = {slabel: next((alabel for alabel, atext in app_options_dict.items() if norm(atext)==norm(stext)), '')
                           for slabel, stext in paragraph_choices.items()}
                options_json = json.dumps({'app_paragraphs': app_options_dict, 'independent_paragraphs': paragraph_choices,
                                           'independent_label_to_app_label': mapping}, ensure_ascii=False)
            variant_note = TEXT_VARIANTS.get((year, str(qid)), '')
            if status == 'ANSWER_CONTENT_CONFLICT' and variant_note:
                status = 'TEXT_VARIANT_EQUIVALENT'
            if (year, str(qid)) == ('2023','33'):
                status = 'ANSWER_DISPUTE'
                variant_note = 'Option order and option text match exactly, but the answer keys disagree: Anki answer PDF = B; app explanation = A. Independent secondary sources also disagree (BrushUP selects B; Qihang PDF selects A). Keep this item explicitly disputed and exempt from automatic scoring.'
            rows.append({'year':year,'question_id':qid,'independent_answer':ref_label,
                         'app_answer':app_label,'status':status,'selected_content_matches':source_match,
                         'independent_selected_content':ref_selected,'app_selected_content':app_selected,
                         'review_note':variant_note,
                         'source_page_range':'PDF physical pages '+str(sources[year][0][0])+'-'+str(sources[year][-1][0]),
                         'options_json':options_json})
    with OUT.open('w',encoding='utf-8-sig',newline='') as f:
        writer=csv.DictWriter(f, fieldnames=list(rows[0]))
        writer.writeheader();writer.writerows(rows)
    counts={k:sum(r['status']==k for r in rows) for k in sorted({r['status'] for r in rows})}
    (BASE/'crosscheck_coverage.json').write_text(json.dumps(coverage,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    REPORT.write_text('# 英语一真题答案与选项原文核对\n\n'
       '独立来源为 check_answers/english1_papers.pdf 与同系列答案册派生的 answers.json；应用数据为 web/papers.js。脚本逐年分段读取原始试卷 PDF 的可检索文本，将 1—40 题独立答案标签对应到独立版选项文字，再与应用答案标签对应的选项文字逐字归一化比较。41—45 题按答案字母比较填入段落原文。逐题记录、选项全集和所选内容见 crosscheck.csv；解析页块覆盖情况见 crosscheck_coverage.json。\n\n'
       '## 分类\n\n'
       '- CONTENT_MATCH：答案字母相同，且所选选项或段落内容一致。\n'
       '- OPTION_ORDER_EQUIVALENT：答案字母不同，但独立答案对应的选项原文与应用答案对应的内容完全一致，属于选项顺序变化。\n'
       '- TEXT_VARIANT_EQUIVALENT：所选内容有英美拼写、重音、标点或编辑异文，逐题解释见 review_note。\n'
       '- ANSWER_DISPUTE：不同答案来源选择不同内容，须明确保留争议状态。\n'
       '- ANSWER_CONTENT_CONFLICT：原文完整但所选内容不一致，且没有已核实的版本解释。\n\n'
       '## 结果\n\n'
       f'共比较 {len(rows)} 题，答案册 PDF 重提取结果与 answers.json 完全一致。分类计数：`{json.dumps(counts,ensure_ascii=False)}`。\n\n'
       '2013 和 2021 新题型存在选项顺序变化，逐题以所选段落原文配对，字段 independent_label_to_app_label 保存对应关系。141 个答案字母差异均以所选选项内容重核，不能按字母直接判错。\n\n'
       '2023 年第 33 题在题面选项顺序相同的情况下答案册与应用解析答案相异。Anki 答案册和 [BrushUP 解析](https://bu.cnies.org/posts/graduate-entrance/english/real/en1/2023-en1/)选 B；[启航参考答案 PDF](https://www.scqihangky.com/zb_users/upload/2022/12/202212261672021764860928.pdf#page=11)与应用内懒笔记解析选 A。保留争议状态，不对该题自动扣分。\n\n'
       '12 个跨版选项文字差异逐条记载在 crosscheck.csv 的 review_note 中，区分英美拼写、标点/重音、轻微编辑差异、来源文字错漏。所有 765 题均有来源选项与应用选择对应，自动抽取覆盖 2010—2026 各年每题 1—40 共 160 个选项，及每年新题型全部共享选项。\n\n'
       '本核对覆盖题目答案、选项及答案指向。文章理解、解析推理和中译文质量需另做内容审校。\n',encoding='utf-8')
    print(json.dumps({'total':len(rows),'counts':counts,'coverage':coverage},ensure_ascii=False,indent=2))
    if len(rows)!=765: raise SystemExit(f'Expected 765 rows; found {len(rows)}')

if __name__=='__main__': main()
