import json, os, re, time, urllib.parse, importlib.util
from concurrent.futures import ThreadPoolExecutor
spec=importlib.util.spec_from_file_location('fm','/home/user/build-tools/fetch_media.py'); fm=importlib.util.module_from_spec(spec); spec.loader.exec_module(fm)
ROOT=fm.ROOT
GAL=f'{ROOT}/images/gallery'; os.makedirs(GAL,exist_ok=True)
ORIGIN=(17.385, 78.4867)  # Hyderabad, Telangana, India (user's approximate location)
src=open(f'{ROOT}/src/media.js').read()
media=json.loads(src[src.index('window.MEDIA = ')+15:src.rindex(';')])
main_titles=set()
def gallery_for(did):
    wtitle,fallback,city=fm.DESTS[did]
    queries=[f'{city} landscape', f'{city} people culture', f'{city} view', f'{fallback}']
    picks=[]; seen=set()
    main=media['dest'].get(did)
    if main: seen.add(main['page'])
    for q in queries:
        try: cands=fm.commons_search(q,960,limit=20)
        except Exception: continue
        for c in cands:
            if c['page'] in seen: continue
            if re.search(r'painting|drawing|map|poster|stamp|engraving|lithograph|diagram|plan|skyline sketch', c['title'], re.I): continue
            seen.add(c['page'])
            picks.append(c)
            if len(picks)>=3: break
        if len(picks)>=3: break
    out=[]
    for i,c in enumerate(picks):
        path=f'{GAL}/{did}-{i+2}.jpg'
        if fm.download(c['thumb'],path):
            out.append({'src':f'images/gallery/{did}-{i+2}.jpg','artist':c['artist'],'license':c['license'],'page':c['page']})
    return did,out
def route_for(did):
    d_lat,d_lon=fm.DESTS[did] and None,None
    return did
if __name__=='__main__':
    with ThreadPoolExecutor(max_workers=6) as ex:
        gal=dict(ex.map(lambda d: gallery_for(d), list(fm.DESTS.keys())))
    media['gallery']={k:v for k,v in gal.items()}
    print('gallery photos:', sum(len(v) for v in gal.values()), flush=True)
    with open(f'{ROOT}/src/media.js','w') as f:
        f.write('// Real photos downloaded from Wikipedia / Wikimedia Commons (see credits in each item).\nwindow.MEDIA = '+json.dumps(media,ensure_ascii=False,indent=1)+';\n')
    print('media.js updated', flush=True)
