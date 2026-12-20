from pathlib import Path
import runpy,json
review=runpy.run_path('tracking/check-book.py')['review_movie']
entries=json.loads(Path('motion-list.json').read_text(encoding='utf-8-sig'))
keys=['brace','swivel','tiptoe']
n=sum(round(60*t[2]) for t in entries if t[0] in keys)
review(Path('tracking/ground-book.mp4'),'third',keys,n)
