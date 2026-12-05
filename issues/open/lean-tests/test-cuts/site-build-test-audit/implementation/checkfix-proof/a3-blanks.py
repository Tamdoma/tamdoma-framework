import sys, glob, re
blanks = []
delete_rows = 0
delete_with_obj = 0
runner_sections = 0
runner_rows = 0
for path in sorted(glob.glob(sys.argv[1] + '/*.md')):
    in_runner = False
    for ln in open(path):
        if ln.startswith('## runner:'):
            in_runner = True
            runner_sections += 1
            continue
        if ln.startswith('## file:'):
            in_runner = False
            continue
        if ln.startswith('- verdict:'):
            m = re.search(r'\| code: (\w+)', ln)
            code = m.group(1) if m else ''
            if in_runner:
                runner_rows += 1
                continue
            if code in ('DUP','CAUGHT','TEXT','GONE','NOFAIL'):
                delete_rows += 1
                if '| objection:' not in ln or '| answer:' not in ln:
                    blanks.append('delete row missing objection/answer: ' + ln[:80])
                else:
                    delete_with_obj += 1
                mo = re.search(r'\| objection: (.*?)\s*\| answer:', ln)
                ma = re.search(r'\| answer: (.*?)\s*$', ln)
                if mo and not mo.group(1).strip(): blanks.append('blank objection: ' + ln[:80])
                if ma and not ma.group(1).strip(): blanks.append('blank answer: ' + ln[:80])
        for tag in ('- runner-objection:', '- runner-answer:', '- batch-objection:', '- batch-answer:'):
            if ln.startswith(tag) and not ln.split(':',1)[1].strip():
                blanks.append('blank ' + tag.strip('- ') + ': ' + ln[:80])
print(f'delete rows: {delete_rows}, with objection+answer: {delete_with_obj}, runner sections: {runner_sections}, runner verdict rows: {runner_rows}')
if blanks:
    print('BLANKS:')
    for b in blanks[:10]: print(' ', b)
    sys.exit(1)
print('no blank objection/answer/batch fields')
