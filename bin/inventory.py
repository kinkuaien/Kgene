"""Read local slides in presentation order. Private extracts never go to dist."""
from pathlib import Path
import hashlib, json, re, sys, zipfile, posixpath
from xml.etree import ElementTree as ET
import pymupdf

ROOT = Path(__file__).resolve().parents[1]
TMP = ROOT / '.local/study'
def chapter(name):
    m = re.search(r'chapter\s*(\d+)', name, flags=re.I)
    return int(m[1]) if m else "〇一二三四五六七八九".index(re.search('第([一二三四五])章',name)[1])
def decks(directory):
    files = sorted((p for p in Path(directory).iterdir() if p.suffix.lower() in ('.pptx','.pdf') and not p.name.startswith(('~','.'))),key=lambda p: chapter(p.name))
    total = len(json.loads((ROOT / "project.json").read_text())["chapters"])
    if [chapter(f.name) for f in files] != list(range(1, total + 1)):
        raise ValueError(f"需要 {total} 章，按原文件命名")
    return files
def paras(root):
    return [''.join(t.text or '' for t in p.iterfind('.//{*}t')) for p in root.iterfind('.//{*}p')]
def ppt(f):
    with zipfile.ZipFile(f) as z:
        rel = {e.get('Id'): e.get('Target') for e in ET.fromstring(z.read('ppt/_rels/presentation.xml.rels'))}
        ids = ET.fromstring(z.read('ppt/presentation.xml')).findall('./{*}sldIdLst/{*}sldId')
        for item in ids:
            path=rel[next(v for k,v in item.attrib.items() if k.endswith('}id'))]
            doc=ET.fromstring(z.read(posixpath.normpath('/ppt/'+path).lstrip('/')))
            yield ' | '.join(s.strip() for s in paras(doc) if s.strip()), doc.get('show','1') in ('0','false')
def pdf(f):
    with pymupdf.open(f) as d:
        for p in d:
            yield ' | '.join(v.strip() for v in p.get_text().splitlines() if v.strip()),False
def inventory(directory):
    TMP.mkdir(parents=True,exist_ok=True)
    items=[]
    for file in decks(directory):
        rows=list((ppt if file.suffix.lower()=='.pptx' else pdf)(file))
        code=f'C{chapter(file.name):02}'
        (TMP/(code+'.txt')).write_text(''.join(f'{n:03d} '+re.sub(r'\s+',' ',t)+'\n' for n,(t,_) in enumerate(rows,1)))
        data={'id':code,'format':file.suffix[1:].upper(),'count':len(rows),'hidden':[i for i,(_,h) in enumerate(rows,1) if h],'sha256':hashlib.sha256(file.read_bytes()).hexdigest()}
        print(code, data['format'], data['count'], '隐藏',data['hidden'], '少文字',sum(len(t)<5 for t,_ in rows))
        items.append(data)
    print("总页数",sum(x['count'] for x in items))
    (TMP/'inventory.json').write_text(json.dumps(items,indent=2))
if __name__=='__main__': inventory(sys.argv[1])
