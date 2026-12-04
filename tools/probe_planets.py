import json, urllib.request, urllib.parse
UA={'User-Agent':'home-clock/1.0'}
def g(u): return json.loads(urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=30).read())
Q=["Mars globe","Mars full disk","Emirates Mars Mission","Mars Hubble opposition","Saturn portrait Cassini","Saturn mosaic","Saturn equinox","Uranus true color","Uranus full disk","Uranus Hubble","Neptune full disk","Neptune Great Dark Spot","Mercury global","Venus global view","Jupiter Juno perijove","Jupiter Cassini portrait"]
for q in Q:
  try: items=g('https://images-api.nasa.gov/search?'+urllib.parse.urlencode({'q':q,'media_type':'image'}))['collection']['items']
  except Exception as e: print(q,'ERR',e); continue
  rows=sorted([((i['data'][0].get('date_created') or '')[:10], i['data'][0]['nasa_id'], i['data'][0]['title'][:70]) for i in items], reverse=True)
  print('##',q,len(items))
  for r in rows[:10]: print('  ',*r)
for n in ['PIA01492','PIA00143','PIA00032','PIA23791','PIA25726','GSFC_20171208_Archive_e001870','PIA17172','PIA14922','PIA00407','PIA04591','PIA11141','PIA18182','PIA01384']:
  try:
    d=g('https://images-api.nasa.gov/search?nasa_id='+n)['collection']['items'][0]['data'][0]; print('ID',n,d.get('date_created','')[:10],d['title'][:80])
  except Exception as e: print('ID',n,'ERR',e)
