"""Finds verses that share wording, which is where people who memorise slip.
Compares the words of the verified text with the vowel marks removed. Only
what the text itself shows: no outside list and no opinion."""
import json,re,sys
from collections import defaultdict
root=sys.argv[1]
marks=re.compile('[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]')
def plain(t): return [w for w in (re.sub('[ٱأإآ]','ا',marks.sub('',x)) for x in t.split()) if w]
V=[(s,a+1,plain(t)) for s in range(1,115) for a,t in enumerate(json.load(open(f'{root}/surah/{s}.json'))['ar'])]
grams=defaultdict(list)
for i,(_,_,w) in enumerate(V):
    for k in range(len(w)-2): grams[tuple(w[k:k+3])].append((i,k))
def longest(a,b):
    best=0;prev=[0]*(len(b)+1)
    for x in a:
        cur=[0]*(len(b)+1)
        for j,y in enumerate(b,1):
            if x==y: cur[j]=prev[j-1]+1; best=max(best,cur[j])
        prev=cur
    return best
out={}
for i,(s,a,w) in enumerate(V):
    seen=defaultdict(int)
    for k in range(len(w)-2):
        g=grams[tuple(w[k:k+3])]
        if len(g)<=60:
            for j,_ in g:
                if j!=i: seen[j]+=1
    found=[]
    for j,_ in sorted(seen.items(),key=lambda x:-x[1])[:25]:
        n=longest(w,V[j][2]); m=min(len(w),len(V[j][2]))
        if n>=5 or (n>=3 and n/m>=0.6): found.append((-n/max(len(w),len(V[j][2]))-n*0.05,V[j][0],V[j][1]))
    if found: out[f'{s}:{a}']=[[x,y] for _,x,y in sorted(found)[:6]]
json.dump(out,open(f'{root}/similar.json','w'),separators=(',',':'))
print(len(out),'verses have similar ones'); print('2:35',out.get('2:35'),'| 2:62',out.get('2:62'),'| 55:13',out.get('55:13'),'| 7:19',out.get('7:19'))
