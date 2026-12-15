# tools/*.json → data/poems.json, data/words.json, data/notes.json
import json,os
T=os.path.dirname(os.path.abspath(__file__));D=os.path.join(T,'..','data')
L=lambda f,d: json.load(open(os.path.join(T,f))) if os.path.exists(os.path.join(T,f)) else d
poems=L('poems_parsed.json',[]);np=L('notes_poems.json',{})
words=L('words_parsed.json',[]);nw=L('notes_words.json',{})
manual=L('notes_manual.json',{})
notes={}
for p in poems:
    n=np.get(p['id'],{})
    p['theme']=n.get('theme') or p.get('theme') or 'Өлеңдер'
    g=dict(n.get('gloss') or {});g.update(p.get('gloss') or {})   # Уикидереккөз түсіндірмесі басым
    notes['p:'+p['id']]={'idea':n.get('idea',''),'questions':n.get('questions',[]),'today':n.get('today',''),'gloss':g}
for w in words:
    n=nw.get('w'+str(w['n']),{})
    if not w.get('title'): w['title']=n.get('title','')
    notes['w'+str(w['n'])]={'idea':n.get('idea',''),'questions':n.get('questions',[]),'today':n.get('today',''),'gloss':n.get('gloss') or {}}
for k,v in manual.items(): notes[k]=v
json.dump([{k:p[k] for k in ('id','title','year','theme','stanzas')} for p in poems],open(os.path.join(D,'poems.json'),'w'),ensure_ascii=False)
json.dump(words,open(os.path.join(D,'words.json'),'w'),ensure_ascii=False)
json.dump(notes,open(os.path.join(D,'notes.json'),'w'),ensure_ascii=False)
print(len(poems),'poems',len(words),'words',len(notes),'notes')
