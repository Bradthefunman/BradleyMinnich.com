"""Read-only Printify catalog preview. Never publishes products, submits orders, or charges money."""
import json, os, pathlib, re, sys, urllib.request
root=pathlib.Path(__file__).resolve().parent.parent
config=json.loads((root/'content/site.json').read_text())
token=os.environ.get('PRINTIFY_API_TOKEN'); shop=os.environ.get('PRINTIFY_SHOP_ID')
if not token or not shop:
    print('Configure PRINTIFY_API_TOKEN and PRINTIFY_SHOP_ID server-side to preview the existing catalog.');sys.exit(0)
if not re.fullmatch(r'\d+',shop):raise ValueError('PRINTIFY_SHOP_ID must be numeric')
products=[];page=1
try:
    while True:
        req=urllib.request.Request('https://api.printify.com/v1/shops/'+shop+'/products.json?limit=50&page='+str(page),headers={'Authorization':'Bearer '+token,'User-Agent':'BradleyMinnichWebsite/2.0'})
        with urllib.request.urlopen(req,timeout=30)as response:result=json.load(response)
        for product in result.get('data',[]):
            variants=[{'id':v['id'],'title':v['title'],'price':v['price'],'available':v.get('is_available',False)}for v in product.get('variants',[])if v.get('is_enabled')]
            products.append({'id':product['id'],'name':product['title'],'description':re.sub('<[^>]+>','',product.get('description','')),'images':list(dict.fromkeys(i['src']for i in product.get('images',[]))),'variants':variants,'available':any(v['available']for v in variants),'checkoutUrl':config['commerce'].get('checkoutLinks',{}).get(product['id'],'')})
        if not result.get('next_page_url'):break
        page+=1
    target=root/'.cache/printify-catalog.json';target.parent.mkdir(exist_ok=True);target.write_text(json.dumps(products,indent=2)+'\n');print('Read %s products into private .cache/printify-catalog.json for review.'%len(products))
except Exception:
    print('Printify catalog could not be retrieved. Existing storefront configuration was preserved.',file=sys.stderr);sys.exit(1)
