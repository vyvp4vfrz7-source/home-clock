import json, urllib.request, urllib.parse
UA={'User-Agent':'home-clock/1.0'}
Q=["Mercury MESSENGER","Mercury BepiColombo","Venus Parker Solar Probe","Venus Mariner 10","Venus Akatsuki","Mars Hope","Mars Hubble","Mars Odyssey THEMIS","Mars Webb","Jupiter Juno","Jupiter Webb","Jupiter Hubble","Saturn Webb","Saturn Cassini","Saturn Hubble","Uranus Webb","Uranus Voyager","Neptune Webb","Neptune Voyager"]
for q in Q:
  u='https://images-api.nasa.gov/search?'+urllib.parse.urlencode({'q':q,'media_type':'image'})
  try:
    items=json.loads(urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=30).read())['collection']['items']
  except Exception as e:
    print(q,'ERR',e); continue
  rows=sorted([((i['data'][0].get('date_created') or '')[:10], i['data'][0]['nasa_id'], i['data'][0]['title'][:70]) for i in items], reverse=True)
  print('##',q,len(items))
  for r in rows[:12]: print('  ',*r)
for u in ['https://sdo.gsfc.nasa.gov/assets/img/latest/mpeg/latest_512_0171.mp4','https://sdo.gsfc.nasa.gov/assets/img/latest/latest_1024_0171.jpg','https://sdo.gsfc.nasa.gov/assets/img/latest/latest_256_HMIIC.jpg','https://soho.nasa.gov/data/realtime/c3/512/latest.jpg','https://sdo.gsfc.nasa.gov/assets/img/latest/latest_1024_0304.jpg']:
  try:
    r=urllib.request.urlopen(urllib.request.Request(u,headers=UA,method='HEAD'),timeout=30); print(r.status,r.headers.get('Content-Length'),r.headers.get('Last-Modified'),u)
  except Exception as e: print('ERR',e,u)
