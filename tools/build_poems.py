# Уикидереккөз wikitext → data/poems.json
import json,re,os,sys
D=os.path.dirname(os.path.abspath(__file__))
raw=json.load(open(os.path.join(D,'poems_raw.json')))
TR=dict(zip('абвгғдеёжзийкқлмнңоөпрстуұүфхһцчшщъыіьэюяә',['a','b','v','g','g','d','e','e','zh','z','i','i','k','q','l','m','n','n','o','o','p','r','s','t','u','u','u','f','h','h','ts','ch','sh','sh','','y','i','','e','yu','ya','a']))
def slug(t):
    s=''.join(TR.get(c,c) for c in t.lower())
    return re.sub(r'[^a-z0-9]+','-',s).strip('-')[:60]
def clean(s):
    s=re.sub(r'\{\{[^{}]*\}\}','',s)
    s=re.sub(r'\[\[(?:[^|\]]*\|)?([^\]]*)\]\]',r'\1',s)
    s=re.sub(r"'{2,}",'',s)
    s=re.sub(r'<br\s*/?>','',s)
    s=re.sub(r'</?(?:poem|center|div|span|small|big|b|i|p)[^>]*>','',s)
    s=re.sub(r'&nbsp;',' ',s)
    return s
out=[];seen=set()
for title,w in raw.items():
    w=re.sub(r'\[\[Category:[^\]]*\]\]','',w)
    w=w.split('== Ескертпелер')[0].split('==Ескертпелер')[0]
    m=re.findall(r'<poem>(.*?)</poem>',w,re.S)
    body='\n\n'.join(m) if m else re.sub(r"^.*?Абай Құнанбайұлы'*\s*",'',w,count=1,flags=re.S)
    gloss={}
    def ref(mo):
        word=mo.group(1); g=clean(mo.group(2)).strip()
        key=word.strip(' ,.;:!?—-–()«»"')
        if key and g and len(g)<200: gloss.setdefault(key,g)
        return word
    body=re.sub(r'([^\s<>]+)<ref[^>/]*>(.*?)</ref>',ref,body,flags=re.S)
    body=re.sub(r'<ref[^>]*/>|<ref[^>]*>.*?</ref>','',body,flags=re.S)
    body=clean(body)
    lines=[l.rstrip() for l in body.strip().split('\n')]
    # шумақтарға бөлу
    st=[];cur=[]
    for l in lines:
        if l.strip()=='' :
            if cur:st.append(cur);cur=[]
        else:cur.append(l.strip())
    if cur:st.append(cur)
    stanzas=['\n'.join(s) for s in st if s]
    if not stanzas: continue
    t=re.sub(r'\s*\(.*?\)\s*$','',title).strip()
    sid=slug(t) or 'olen'
    while sid in seen: sid+='-2'
    seen.add(sid)
    yr=re.findall(r'\b(18[5-9]\d|190[0-4])\b',w)
    out.append({'id':sid,'title':t,'year':int(yr[0]) if len(set(yr))==1 else None,'theme':'','stanzas':stanzas,'gloss':gloss})
out.sort(key=lambda p:p['title'])
json.dump(out,open(os.path.join(D,'poems_parsed.json'),'w'),ensure_ascii=False,indent=0)
print(len(out),'poems;',sum(len(p['gloss']) for p in out),'glosses;',sum(1 for p in out if p['year']),'with year')
