import json, urllib.request, time, re
ROOT='/home/user/travelnest'
ORIGIN=(17.385, 78.4867)
src=open(f'{ROOT}/src/data.js').read()
# read destinations with coordinates by evaluating data.js
import subprocess
js=subprocess.run(['node','-e',"global.window={};eval(require('fs').readFileSync('/home/user/travelnest/src/data.js','utf8'));console.log(JSON.stringify(window.DESTINATIONS.map(d=>({id:d.id,lat:d.lat,lon:d.lon}))))"],capture_output=True,text=True).stdout
dests=json.loads(js)
UA={'User-Agent':'WanderlyDemo/1.0 (educational travel demo)'}
routes={}
for d in dests:
    url=f"https://router.project-osrm.org/route/v1/driving/{ORIGIN[1]},{ORIGIN[0]};{d['lon']},{d['lat']}?overview=full&geometries=geojson"
    entry={'mode':'air'}
    try:
        req=urllib.request.Request(url,headers=UA)
        r=json.loads(urllib.request.urlopen(req,timeout=40).read())
        if r.get('code')=='Ok':
            rt=r['routes'][0]; km=rt['distance']/1000; hrs=rt['duration']/3600
            if km<4000:
                coords=rt['geometry']['coordinates']
                step=max(1,len(coords)//160)
                pts=[[round(c[1],4),round(c[0],4)] for c in coords[::step]]
                if pts[-1]!=[round(d['lat'],4),round(d['lon'],4)]: pts.append([round(d['lat'],4),round(d['lon'],4)])
                entry={'mode':'road','km':round(km),'hours':round(hrs,1),'coords':pts}
    except Exception as e:
        entry={'mode':'air','note':str(e)[:80]}
    routes[d['id']]=entry
    print(d['id'], entry['mode'], entry.get('km',''), flush=True)
    time.sleep(0.4)
with open(f'{ROOT}/src/routes.js','w') as f:
    f.write('// Road routes from Hyderabad (computed with OSRM). Destinations without a road route use a flight arc.\nwindow.ROUTES = '+json.dumps(routes,separators=(',',':'))+';\n')
print('ROUTES DONE', sum(1 for v in routes.values() if v['mode']=='road'), 'road routes', flush=True)
