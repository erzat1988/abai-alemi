# Өлеңдерге тақырып, негізгі ой, сұрақтар, «Абай бүгін» жазу (OpenAI). Әкімші кейін өңдей алады.
import json,os,sys,urllib.request,concurrent.futures as cf
D=os.path.dirname(os.path.abspath(__file__))
kind=sys.argv[1]  # poems | words
src=json.load(open(os.path.join(D,'poems_parsed.json' if kind=='poems' else 'words_parsed.json')))
outp=os.path.join(D,f'notes_{kind}.json')
done=json.load(open(outp)) if os.path.exists(outp) else {}
THEMES=['Махаббат','Табиғат','Ғылым мен білім','Адам мен қоғам','Ақын мен өлең','Өмір мен уақыт','Жастарға']
SYS=("Сен қазақ әдебиетінің тәжірибелі оқытушысысың, колледж студенттеріне Абай Құнанбайұлының шығармаларын түсіндіресің. "
"Тек қазақ тілінде, әдеби, қате жоқ, қарапайым тілмен жаз. Мәтінде жоқ деректі (жыл, оқиға, адам) ойдан шығарма. "
"Әр мәтінге JSON қайтар: "+("\"theme\" (мына тізімнің біреуі: "+", ".join(THEMES)+"), " if kind=='poems' else "\"title\" (сөздің мазмұнын 2–5 сөзбен ашатын тақырып, мысалы «Бірлік пен күншілдік»), ")+
"\"idea\" (негізгі ой, 1–2 сөйлем), \"questions\" (семинарға 3 сұрақ), \"today\" (бүгінгі студент өміріне байланыстыратын 1–2 сөйлем), "
"\"gloss\" (мәтіндегі бүгінгі студентке түсініксіз 3–8 ескі не араб-парсы сөз: кілті — мәтіндегі дәл жазылуы, мәні — қысқа түсіндірме). "
"Жауап: {\"items\": {<id>: {...}}}")
def call(batch):
    body='\n\n'.join(f"### id: {x['id']}\n{x['text'][:3500]}" for x in batch)
    req={'model':'gpt-5.5','messages':[{'role':'system','content':SYS},{'role':'user','content':body}],'response_format':{'type':'json_object'}}
    for a in range(3):
        try:
            r=urllib.request.urlopen(urllib.request.Request('https://api.openai.com/v1/chat/completions',data=json.dumps(req).encode(),headers={'Content-Type':'application/json','Authorization':'Bearer sk-dummy'}),timeout=600)
            return json.loads(json.loads(r.read())['choices'][0]['message']['content'])['items']
        except Exception as e: print('err',e,getattr(e,'read',lambda:b'')()[:200],flush=True)
    return {}
items=[{'id':(p['id'] if kind=='poems' else 'w'+str(p['n'])),'text':(p['title']+'\n'+'\n\n'.join(p['stanzas'])) if kind=='poems' else '\n\n'.join(p['paras'])} for p in src]
items=[x for x in items if x['id'] not in done]
B=[items[i:i+6] for i in range(0,len(items),6)]
with cf.ThreadPoolExecutor(4) as ex:
    for res in ex.map(call,B):
        done.update(res);json.dump(done,open(outp,'w'),ensure_ascii=False,indent=1);print(len(done),flush=True)
print('DONE')
