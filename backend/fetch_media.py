import json, urllib.request, urllib.parse, os, re, time, sys
from concurrent.futures import ThreadPoolExecutor
ROOT = '/home/user/travelnest'
IMG = f'{ROOT}/images'
HOT = f'{IMG}/hotels'
os.makedirs(HOT, exist_ok=True)
UA = {'User-Agent': 'WanderlyDemo/1.0 (educational travel demo; contact: demo@example.com)'}

# destination id -> (wikipedia title, commons search fallback, hotel city label)
DESTS = {
 'manali': ('Manali', 'Manali Himachal Pradesh', 'Manali'),
 'ladakh': ('Ladakh', 'Pangong Lake Ladakh', 'Leh Ladakh'),
 'goa': ('Goa', 'Goa beach', 'Goa'),
 'jaipur': ('Jaipur', 'Hawa Mahal Jaipur', 'Jaipur'),
 'udaipur': ('Udaipur', 'Lake Pichola Udaipur', 'Udaipur'),
 'alleppey': ('Alappuzha', 'Alleppey backwaters houseboat', 'Alleppey Kerala'),
 'munnar': ('Munnar', 'Munnar tea plantation', 'Munnar'),
 'andaman': ('Havelock Island', 'Radhanagar beach Havelock', 'Havelock Island Andaman'),
 'varanasi': ('Varanasi', 'Varanasi ghats Ganges', 'Varanasi'),
 'rishikesh': ('Rishikesh', 'Rishikesh Ganges Laxman Jhula', 'Rishikesh'),
 'darjeeling': ('Darjeeling', 'Darjeeling toy train', 'Darjeeling'),
 'hampi': ('Hampi', 'Hampi Vittala temple', 'Hampi'),
 'jaisalmer': ('Jaisalmer', 'Jaisalmer Fort', 'Jaisalmer'),
 'gulmarg': ('Gulmarg', 'Gulmarg Kashmir meadow', 'Gulmarg'),
 'bhutan': ('Paro Taktsang', 'Tiger\'s Nest Paro', 'Paro Bhutan'),
 'bali': ('Bali', 'Tegallalang rice terrace Bali', 'Bali'),
 'maldives': ('Maldives', 'Maldives overwater bungalow', 'Maldives'),
 'singapore': ('Singapore', 'Marina Bay Sands Singapore', 'Singapore'),
 'bangkok': ('Bangkok', 'Wat Arun Bangkok', 'Bangkok'),
 'phuket': ('Phuket', 'Phuket Phi Phi beach', 'Phuket'),
 'tokyo': ('Tokyo', 'Shibuya Crossing Tokyo', 'Tokyo'),
 'kyoto': ('Kyoto', 'Fushimi Inari Kyoto', 'Kyoto'),
 'paris': ('Paris', 'Eiffel Tower Paris', 'Paris'),
 'interlaken': ('Interlaken', 'Jungfrau Interlaken Alps', 'Interlaken'),
 'santorini': ('Santorini', 'Oia Santorini', 'Santorini'),
 'rome': ('Rome', 'Colosseum Rome', 'Rome'),
 'venice': ('Venice', 'Grand Canal Venice gondola', 'Venice'),
 'amalfi': ('Amalfi Coast', 'Positano Amalfi Coast', 'Amalfi Coast'),
 'london': ('London', 'Tower Bridge London', 'London'),
 'iceland': ('Golden Circle', 'Gullfoss waterfall Iceland', 'Reykjavik'),
 'norway': ('Bergen', 'Bryggen Bergen', 'Bergen Norway'),
 'cairo': ('Giza pyramid complex', 'Great Pyramid of Giza', 'Cairo'),
 'petra': ('Petra', 'Al Khazneh Petra', 'Petra Jordan'),
 'dubai': ('Dubai', 'Burj Khalifa Dubai', 'Dubai'),
 'marrakech': ('Marrakesh', 'Jemaa el-Fnaa Marrakesh', 'Marrakech'),
 'capetown': ('Cape Town', 'Table Mountain Cape Town', 'Cape Town'),
 'serengeti': ('Serengeti', 'Serengeti wildlife migration', 'Serengeti Tanzania'),
 'masaimara': ('Maasai Mara', 'Maasai Mara safari', 'Masai Mara'),
 'machupicchu': ('Machu Picchu', 'Machu Picchu Inca', 'Machu Picchu Cusco'),
 'rio': ('Rio de Janeiro', 'Christ the Redeemer Rio', 'Rio de Janeiro'),
 'newyork': ('New York City', 'Manhattan skyline', 'New York City'),
 'grandcanyon': ('Grand Canyon', 'Grand Canyon South Rim', 'Grand Canyon Arizona'),
 'sydney': ('Sydney', 'Sydney Opera House harbour', 'Sydney'),
 'queenstown': ('Queenstown, New Zealand', 'Queenstown Lake Wakatipu', 'Queenstown New Zealand'),
 'bora': ('Bora Bora', 'Bora Bora lagoon overwater', 'Bora Bora'),
}
HOTEL_STYLE = {'Beaches':'resort','Islands':'resort','Mountains':'lodge','Snow':'lodge','Hills':'resort','Adventure':'lodge','Heritage':'heritage hotel','Spiritual':'guesthouse','Desert':'camp','Wildlife':'lodge','Nature':'lodge','City':'hotel'}

def get(url):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=40) as r:
        return json.loads(r.read())

def clean(s): return re.sub(r'<[^>]+>', '', s or '').strip()

def commons_search(q, width, limit=14):
    api = 'https://commons.wikimedia.org/w/api.php?' + urllib.parse.urlencode({
        'action': 'query', 'format': 'json', 'generator': 'search', 'gsrsearch': q,
        'gsrnamespace': 6, 'gsrlimit': limit, 'prop': 'imageinfo',
        'iiprop': 'url|mime|size|extmetadata', 'iiurlwidth': width})
    d = get(api)
    pages = sorted(d.get('query', {}).get('pages', {}).values(), key=lambda p: p.get('index', 0))
    out = []
    for p in pages:
        ii = (p.get('imageinfo') or [{}])[0]
        if ii.get('mime') not in ('image/jpeg', 'image/png'): continue
        if ii.get('width', 0) < 1000: continue
        if re.search(r'logo|map|flag|coat|seal|icon', p['title'], re.I): continue
        meta = ii.get('extmetadata', {})
        out.append({'title': p['title'], 'thumb': ii.get('thumburl'),
                    'artist': clean(meta.get('Artist', {}).get('value', 'Unknown'))[:140] or 'Unknown',
                    'license': clean(meta.get('LicenseShortName', {}).get('value', '')),
                    'page': ii.get('descriptionurl')})
    return [o for o in out if o['thumb']]

def download(url, path):
    req = urllib.request.Request(url, headers=UA)
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                data = r.read()
            if len(data) < 15000: return False
            with open(path, 'wb') as f: f.write(data)
            return True
        except Exception as e:
            time.sleep(2 + attempt * 2)
    return False

def wiki_main_photo(title):
    s = get('https://en.wikipedia.org/api/rest_v1/page/summary/' + urllib.parse.quote(title.replace(' ', '_')))
    src = (s.get('originalimage') or {}).get('source', '')
    if not src or not re.search(r'\.(jpe?g|png)$', src, re.I): return None
    m = re.search(r'/wikipedia/commons/([0-9a-f]/[0-9a-f]{2}/([^/]+))$', src)
    if not m: return None
    fname = m.group(2)
    thumb = f'https://upload.wikimedia.org/wikipedia/commons/thumb/{m.group(1)}/1280px-{fname}'
    # credit
    info = get('https://commons.wikimedia.org/w/api.php?' + urllib.parse.urlencode({
        'action': 'query', 'format': 'json', 'titles': 'File:' + fname, 'prop': 'imageinfo', 'iiprop': 'extmetadata|url'}))
    page = list(info['query']['pages'].values())[0]
    ii = (page.get('imageinfo') or [{}])[0]
    meta = ii.get('extmetadata', {})
    return {'thumb': thumb, 'title': 'File:' + fname,
            'artist': clean(meta.get('Artist', {}).get('value', 'Unknown'))[:140] or 'Unknown',
            'license': clean(meta.get('LicenseShortName', {}).get('value', '')),
            'page': ii.get('descriptionurl', '')}

def do_dest(did):
    wtitle, fallback, city = DESTS[did]
    result = {'dest': did, 'photo': None, 'hotels': {}}
    try:
        p = wiki_main_photo(wtitle)
    except Exception as e:
        p = None
    if not p:
        cands = commons_search(fallback, 1280)
        p = cands[0] if cands else None
    if p and download(p['thumb'], f'{IMG}/{did}.jpg'):
        result['photo'] = {'src': f'images/{did}.jpg', 'artist': p['artist'], 'license': p['license'], 'page': p['page']}
    return result

def do_hotels(did, style):
    wtitle, fallback, city = DESTS[did]
    try:
        cands = commons_search(f'{city} {style}', 960)
        if len(cands) < 4:
            cands += [c for c in commons_search(f'{city} hotel', 960) if c not in cands]
    except Exception:
        cands = []
    hotels = {}
    tiers = ['h1', 'h2', 'h3']
    used = 0
    for ti, hk in enumerate(tiers):
        pics = []
        for n in range(2):
            if used >= len(cands): break
            c = cands[used]; used += 1
            path = f'{HOT}/{did}-{hk}-{n+1}.jpg'
            if download(c['thumb'], path):
                pics.append({'src': f'images/hotels/{did}-{hk}-{n+1}.jpg', 'artist': c['artist'], 'license': c['license'], 'page': c['page']})
        hotels[f'{did}-{hk}'] = pics
    return hotels

if __name__ == '__main__':
    results = {}
    with ThreadPoolExecutor(max_workers=6) as ex:
        dest_results = list(ex.map(do_dest, list(DESTS.keys())))
    for r in dest_results:
        results[r['dest']] = r
        print('dest', r['dest'], 'photo' if r['photo'] else 'MISSING', flush=True)
    jobs = []
    from concurrent.futures import ThreadPoolExecutor as TPE
    def job(did):
        cat = None
        return did
    # hotels: style per category
    import importlib
    cats = {}
    with open(f'{ROOT}/src/data.js') as f: pass
    category_of = {
        'manali':'Mountains','ladakh':'Mountains','goa':'Beaches','jaipur':'Heritage','udaipur':'Heritage','alleppey':'Nature','munnar':'Hills','andaman':'Islands','varanasi':'Spiritual','rishikesh':'Adventure','darjeeling':'Hills','hampi':'Heritage','jaisalmer':'Desert','gulmarg':'Snow','bhutan':'Spiritual','bali':'Beaches','maldives':'Islands','singapore':'City','bangkok':'City','phuket':'Beaches','tokyo':'City','kyoto':'Heritage','paris':'City','interlaken':'Mountains','santorini':'Islands','rome':'Heritage','venice':'Heritage','amalfi':'Beaches','london':'City','iceland':'Nature','norway':'Nature','cairo':'Heritage','petra':'Heritage','dubai':'City','marrakech':'Heritage','capetown':'Nature','serengeti':'Wildlife','masaimara':'Wildlife','machupicchu':'Heritage','rio':'Beaches','newyork':'City','grandcanyon':'Nature','sydney':'City','queenstown':'Adventure','bora':'Islands'}
    hotel_media = {}
    with ThreadPoolExecutor(max_workers=4) as ex:
        futs = {did: ex.submit(do_hotels, did, HOTEL_STYLE[category_of[did]]) for did in DESTS}
        for did, fu in futs.items():
            hotel_media.update(fu.result())
            print('hotels', did, flush=True)
    out = {'dest': {k: v['photo'] for k, v in results.items() if v['photo']}, 'hotels': {k: v for k, v in hotel_media.items() if v}}
    with open(f'{ROOT}/src/media.js', 'w') as f:
        f.write('// Real photos downloaded from Wikipedia / Wikimedia Commons (see credits in each item).\n')
        f.write('window.MEDIA = ' + json.dumps(out, ensure_ascii=False, indent=1) + ';\n')
    print('DONE', len(out['dest']), 'dest photos;', sum(len(v) for v in out['hotels'].values()), 'hotel photos', flush=True)
