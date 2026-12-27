"""Build offline distribution. Python 3.9+ and standard library only."""
from pathlib import Path
import base64,re,sys
root=Path(__file__).resolve().parent
read=lambda name:(root/name).read_text(encoding="utf-8")
def data_url(match):
    f=root/match[0]
    kind='svg+xml' if f.suffix=='.svg' else f.suffix[1:]
    return 'data:image/'+kind+';base64,'+base64.b64encode(f.read_bytes()).decode()
s=read('index.html').replace('<link rel="stylesheet" href="style.css">','<style>\n'+read('style.css')+'\n</style>')
s=s.replace('art/fusion-pixel-12px-proportional-zh_hans.ttf.woff2','data:font/woff2;base64,'+base64.b64encode((root/'art/fusion-pixel-12px-proportional-zh_hans.ttf.woff2').read_bytes()).decode())
s=s.replace('</head>','<!--\n'+read('art/OFL.txt')+'\n-->\n</head>')
s=re.sub(r'art/[a-z0-9-]+\.(?:svg|webp|png)',data_url,s)
s=re.sub(r'<script src="([\w.-]+)"></script>',lambda m:'<script>\n'+read(m[1])+'\n</script>',s)
out=Path(sys.argv[1]) if len(sys.argv)>1 else root/'八时岛V6.html'
with out.open('w',encoding='utf-8',newline='\n') as f:
 f.write(s)
print(out.name,len(s))
