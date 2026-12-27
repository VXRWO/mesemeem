import json, re, time
from pathlib import Path
from urllib.request import Request, urlopen
from urllib.parse import urljoin, urlsplit, urlunsplit, unquote
from html.parser import HTMLParser
from collections import deque

ROOT = Path(__file__).resolve().parents[1] / 'meow.average'
START = 'https://yakutmuseum.ru/'
class Links(HTMLParser):
    def __init__(self):
        super().__init__(); self.links=[]; self.title=''; self.in_title=False
    def handle_starttag(self, tag, attrs):
        attrs=dict(attrs)
        if tag=='a' and attrs.get('href'): self.links.append(attrs['href'])
        if tag=='title': self.in_title=True
    def handle_endtag(self, tag):
        if tag=='title': self.in_title=False
    def handle_data(self, data):
        if self.in_title: self.title+=data

def canonical(url):
    p=urlsplit(url)
    if p.scheme not in ('http','https') or p.netloc.lower() not in ('yakutmuseum.ru','www.yakutmuseum.ru'): return None
    if p.query: return None
    if re.search(r'\.(?:pdf|jpg|jpeg|png|gif|svg|zip|rar|docx?|xlsx?|pptx?|mp[34]|avi|css|js|webp|ico)$',p.path,re.I): return None
    return urlunsplit(('https','yakutmuseum.ru',p.path or '/','',''))

def safe(value):
    value=re.sub(r'[<>:"/\\|?*\x00-\x1f]', '-', unquote(value)).strip(' .')[:90]
    return value or 'page'

def run():
    ROOT.mkdir(exist_ok=True)
    queue=deque([(START, None)]); seen={START}; report=[]
    while queue:
        url,parent=queue.popleft()
        try:
            with urlopen(Request(url,headers={'User-Agent':'MuseumHTMLArchive/1.0'}),timeout=30) as response:
                if 'text/html' not in response.headers.get('Content-Type',''): continue
                data=response.read(); charset=response.headers.get_content_charset() or 'utf-8'
            parser=Links(); parser.feed(data.decode(charset,errors='replace'))
            parts=[safe(x) for x in urlsplit(url).path.split('/') if x]
            folder=ROOT.joinpath(*parts) if parts else ROOT
            if folder.suffix.lower() in ('.html','.htm','.php'): folder=folder.with_suffix('')
            folder.mkdir(parents=True,exist_ok=True)
            target=folder/'index.html'
            if target.exists():
                # Never overwrite existing user files.
                target=folder/'downloaded.html'
                if target.exists(): raise RuntimeError('Destination already exists')
            target.write_bytes(data)
            report.append({'url':url,'title':parser.title.strip(),'file':str(target.relative_to(ROOT.parent)),'linked_from':parent})
            for href in parser.links:
                link=canonical(urljoin(url,href))
                if link and link not in seen:
                    seen.add(link); queue.append((link,url))
            print(f'{len(report)} saved, {len(queue)} pending: {url}',flush=True)
        except Exception as error:
            report.append({'url':url,'error':str(error)})
            print(f'ERROR {url}: {error}',flush=True)
        (ROOT/'manifest.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
        time.sleep(.15)
    print('DONE',flush=True)

if __name__=='__main__': run()
