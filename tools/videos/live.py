# live.py <track> <yyyymmdd>: saves the public leaderboard (best.json) and top 10 replays (ridge.json) into $VW. Works during and after a race.
import json,os,re,sys,urllib.request
D=os.environ['VW']; t,d=sys.argv[1:3]; K=re.search(r'AIza[^"]*',open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../public/firebase-config.js')).read()).group(0)
U='https://firestore.googleapis.com/v1/projects/bmxel-f6895/databases/(default)/documents/'
def get(c):
    out=[];k=''
    while 1:
        r=json.load(urllib.request.urlopen(f'{U}{c}?pageSize=300&key={K}'+(f'&pageToken={k}' if k else ''),timeout=30)); out+=r.get('documents',[]); k=r.get('nextPageToken')
        if not k: return out
g=lambda x,k: list(x['fields'][k].values())[0] if k in x['fields'] else None
def rec(x):
    m=x['fields'].get('gear',{}).get('mapValue',{}).get('fields') or {}
    return {'name':g(x,'name'),'country':g(x,'country') or '','time':round(float(g(x,'time')),3),'replay':g(x,'replay'),'gear':{a:list(v.values())[0] for a,v in m.items()} or None}
B=sorted(get(f'best-{t}-{d}'),key=lambda x:float(g(x,'time'))); T=sorted(get(f'top-{t}-{d}'),key=lambda x:float(g(x,'time')))
json.dump({'documents':B},open(D+'/best.json','w')); json.dump({'top':[rec(x) for x in T],'mine':[],'board':[[g(x,'name'),g(x,'country') or '',round(float(g(x,'time')),3)] for x in B]},open(D+'/ridge.json','w'))
print(len(B),'riders'); [print(i+1,g(x,'name'),g(x,'country'),g(x,'time')) for i,x in enumerate(B[:10])]
