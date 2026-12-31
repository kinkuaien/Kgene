"""Build optional local illustrations. Never emit slide images into the website or source archive."""
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import base64, hashlib, json, subprocess, sys
import pymupdf
from inventory import ROOT, decks

out = ROOT/'.local/reader'
plates = json.loads((ROOT/'planning/plates.json').read_text())
info = json.loads((ROOT/'planning/sources.json').read_text())

def blocks(key):
    for span in plates[key].split():
        ends = list(map(int,span.split('-')))
        yield from range(ends[0],ends[-1]+1)

def render(arg):
    f, meta, overwrite = arg
    cid = meta['id']
    if hashlib.sha256(f.read_bytes()).hexdigest() != meta['sha256']:
        raise ValueError(cid+' 源文件版本不同')
    if meta['format']=='PPTX':
        folder=ROOT/'.local/slides'
        folder.mkdir(exist_ok=True, parents=True)
        pdf=folder/(f.stem+'.pdf')
        if not pdf.exists() or overwrite:
            opt='pdf:impress_pdf_Export:{"ExportHiddenSlides":{"type":"boolean","value":"true"},"UseLosslessCompression":{"type":"boolean","value":"false"},"Quality":{"type":"long","value":"91"}}'
            subprocess.run(['soffice','--headless','--norestore','--convert-to',opt,'--outdir',str(folder),str(f)],check=True)
    else: pdf=f
    with pymupdf.open(pdf) as doc:
        assert len(doc)==meta['count'], cid
        for n in blocks(cid):
            assert 1<=n<=len(doc)
            file=out/'pages'/f'{cid}-P{n:03}.webp'
            if file.exists() and not overwrite: continue
            p=doc[n-1]
            k=1500/p.rect.width
            pix=p.get_pixmap(matrix=pymupdf.Matrix(k,k),alpha=False)
            data=subprocess.run(['cwebp','-quiet','-q','89','-m','4','-sharp_yuv','-o','-','--','-'],input=pix.tobytes('png'),stdout=subprocess.PIPE,check=True).stdout
            if data[:4]!=b'RIFF' or data[8:12]!=b'WEBP' or len(data)<256: raise ValueError(str(file))
            file.write_bytes(data)
    return cid
def pack():
    offset,index,hashval = 0,{},hashlib.sha256()
    with (out/'content.b64').open('wb') as stream:
        for source in info:
            key=source['id']
            for n in blocks(key):
                tag=f'{key}-P{n:03}'
                assert tag not in index
                data=base64.b64encode((out/'pages'/(tag+'.webp')).read_bytes())
                index[tag]=[offset,len(data)]
                offset+=len(data)
                hashval.update(data)
                stream.write(data)
    result={'pages':index,'size':offset,'digest':hashval.hexdigest()}
    (out/'manifest.json').write_text(json.dumps(result,separators=(',',':')))
    print(len(index),'illustrations,',offset,'bytes')
if __name__=='__main__':
    (out/'pages').mkdir(exist_ok=True,parents=True)
    if sys.argv[1]!='--pack':
        with ProcessPoolExecutor(max_workers=3) as pool:
            for cid in pool.map(render,[(p,meta,'--fresh' in sys.argv) for p,meta in zip(decks(sys.argv[1]),info)]):
                print(cid,flush=True)
    pack()
