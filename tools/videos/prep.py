# prep.py <race end, UTC, e.g. 2026-12-23T14:00:00> <every-attempt part files...>: run live.py first.
# Makes site/runs/ (swarm), named.json (RIDER1-10, SLOWRIDER, GUESTRIDER, MOSTRIDER), hundred.json, crash.json, lead2.json, cum.json and prints the stats.
import json,os,sys,struct,base64,collections,datetime as dt
D=os.environ['VW']+'/'; END=sys.argv[1]; A=[]
for f in sys.argv[2:]: A+=json.load(open(f))['tries']
A.sort(key=lambda x:x['at']); T=[x for x in A if x['at']<END]; os.makedirs(D+'site/runs',exist_ok=True)
def enc(fr):
    p=0;o=bytearray()
    for f in fr:
        v=[round(f[0]*100),round(f[1]*100),round(f[2]*100),round(f[3]*1000),round(f[4]*1000),int(f[5])]; o+=struct.pack('<6h',*[max(-32000,min(32000,q)) for q in [v[0]-p]+v[1:]]); p=v[0]
    return base64.b64encode(o).decode()
g=lambda x,k: list(x['fields'][k].values())[0] if k in x['fields'] else None
B=json.load(open(D+'best.json'))['documents']; by=collections.defaultdict(list)
for x in T: by[x['rider']].append(x)
def run(b): # a board row's run, matched by account so a rename doesn't matter; else by name (rode as a guest, then signed in)
    ok=lambda x: x['finished'] and abs(x['time']-float(g(b,'time')))<.0015
    return next((x for x in by[b['name'].split('/')[-1]] if ok(x)),None) or next((x for x in T if ok(x) and x['name']==g(b,'name')),None)
def rec(x,name=None,c=None): return {'name':name or x['name'],'country':c if c is not None else x['country'],'time':x['time'],'at':x['at'],'replay':enc(x['frames']),'dnf':not x['finished'] or len(x['frames'])/20<x['time']-2} # dnf: the saved replay stops at 2 minutes
N={}; H=[]
for i,b in enumerate(B[:100]):
    x=run(b)
    if not x: print('no run found for place',i+1,g(b,'name')); continue
    r=rec(x,g(b,'name'),g(b,'country') or ''); H.append({'id':f'h{i}',**r})
    if i<10: N[f'RIDER{i+1}']=r
F=[x for x in T if x['finished']]; gu=[x for x in F if not x['signedIn']]; mo=max(by.values(),key=len)
N['SLOWRIDER']=rec(max(F,key=lambda x:x['time'])); N['MOSTRIDER']=rec(max(mo,key=lambda x:len(x['frames'])))
if gu: N['GUESTRIDER']=rec(min(gu,key=lambda x:x['time']))
json.dump(N,open(D+'named.json','w'),ensure_ascii=False); json.dump(H,open(D+'hundred.json','w'),ensure_ascii=False)
W=run(B[0]); O=[W]+[x for x in T if x is not W and len(x['frames'])>1]; n=(len(O)+7)//8
for k in range(8): json.dump([{'id':f'r{k*n+i}','name':N['RIDER1']['name'] if x is W else '','country':'','time':x['time'],'replay':enc(x['frames']),'gear':None,'dnf':not x['finished']} for i,x in enumerate(O[k*n:(k+1)*n])],open(D+f'site/runs/s{k}.json','w'))
C=[]
for x in T:
    q=0
    for f in x['frames']:
        c=int(f[5])&4
        if c and not q: C.append((round(f[0],2),round(f[1],2)))
        q=c
json.dump(C,open(D+'crash.json','w')); P=lambda a: (dt.datetime.fromisoformat(a[:19])-dt.datetime.fromisoformat(END)).total_seconds()/3600+24
b={}; ev=[]; cum=[0]*97
for x in T:
    h=P(x['at']); cum[max(0,min(96,int(h*4)+1))]+=1
    if x['finished'] and x['signedIn'] and not (x['rider'] in b and b[x['rider']][0]<=x['time']):
        o=sorted(b.values())[:8]; b[x['rider']]=(x['time'],x['name'],x['country']); w=sorted(b.values())[:8]
        if w!=o: ev.append([round(h,4),[[q[1],q[0],q[2]] for q in w]])
for i in range(1,97): cum[i]+=cum[i-1]
json.dump(ev,open(D+'lead2.json','w'),ensure_ascii=False); json.dump(cum,open(D+'cum.json','w'))
print('attempts',len(T),'after close',len(A)-len(T),'| swarm runs',len(O),'| finished',len(F),'| riders',len(by),'| countries',len({x['country'] for x in T if x['country']}),'| crashes',len(C),'| top 8 changes',len(ev))
print('most attempts',[(v[-1]['name'],len(v),sum(x['finished'] for x in v)) for v in sorted(by.values(),key=len,reverse=True)[:6]])
print('named',{k:(v['name'],v['time']) for k,v in N.items()}); print('crash spots (5 m)',collections.Counter(int(c[0]//5)*5 for c in C).most_common(10))
E=collections.defaultdict(list); [E[g(x,'country')].append(float(g(x,'time'))) for x in B if g(x,'country')]
print('attempts by country',collections.Counter(x['country'] for x in T if x['country']).most_common(12)); print('average best, 3+ riders',sorted((round(sum(v)/len(v),3),c,len(v)) for c,v in E.items() if len(v)>2))
