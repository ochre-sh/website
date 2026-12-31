"""Run with python3 scripts/benchmark-data.py /path/to/ochre /path/to/seven-reports"""
import json
import sys
from pathlib import Path
from statistics import median

root = Path(__file__).resolve().parents[1]
repo, reports = map(Path,sys.argv[1:])
trials = []
for i in range(1,8):
    archive = repo / 'benchmarks/trials' / f'pilot-{i:02d}'
    rows = [json.loads(line) for line in next(archive.glob('*.jsonl')).read_text().splitlines()]
    if i == 1:
        assert len(rows)==10 and all(r['passed'] for r in rows)
        continue
    arms = []
    for kit in [False,True]:
        arm = [r for r in rows if r['kit'] == kit]
        grades = [r['grade'] for r in arm]
        assert all(g.get('pass',g.get('passed')) for g in grades)
        score = sum(r['quality']['tests']=='pass' for r in arm) if i==2 else sum(g['verified'] for g in grades)
        arms.append(dict(count=len(arm), score=score, calls=sum(r['calls'] for r in arm)))
    assert arms[0]['count']==arms[1]['count']
    trials.append(arms)
runs = [json.loads((reports/f'{n}.json').read_text()) for n in range(1,8)]
tasks = []
for run in runs:
    assert run['passed'] and run['compiler']==runs[0]['compiler'] and run['processor']==runs[0]['processor']
    assert len(run['starters'])==5 and not any(s['passed'] for s in run['starters'])
    assert sum(len(t['checks']) for t in run['references'])==40
for i,task in enumerate(runs[0]['references']):
    samples=[]
    for run in runs:
        t=run['references'][i]
        assert t['task']==task['task'] and t['passed']
        samples.append(round(sum(c['ms'] for c in t['checks']),3))
    tasks.append(dict(name=task['task'],checks=len(task['checks']),samples=samples,median=median(samples)))
(root/'src/measurements.json').write_text(json.dumps(dict(trials=trials,tasks=tasks,compiler=runs[0]['compiler']),indent=2)+'\n')
(root/'public/ochrebench-runs.json').write_text(json.dumps(runs,separators=(',',':'))+'\n')
