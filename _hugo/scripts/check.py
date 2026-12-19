"""Check generated links, anchors, search entries, feeds, and manuscript visibility."""
import sys, json, re, xml.etree.ElementTree as ET
from html.parser import HTMLParser
from urllib.parse import unquote, urlsplit, urljoin
from pathlib import Path

root=Path(sys.argv[1]).resolve()
class Document(HTMLParser):
    def __init__(self, f):
        super().__init__()
        self.ids=set()
        self.links=[]
        self.math=0
        self.feed(f.read_text(encoding="utf8"))
        self.close()
    def handle_starttag(self, tag, attrs):
        a=dict(attrs)
        if 'id' in a:
            assert a['id'] not in self.ids, (tag, 'Duplicate ID',a['id'])
            self.ids.add(a['id'])
        if tag=='math': self.math+=1
        if tag in ['a','link','img','script']:
            link=a.get('href',a.get('src',''))
            if link: self.links.append(link)

docs={file:Document(file) for file in root.rglob('*.html')}
for path in root.rglob('*.xml'): ET.parse(path)
for path in root.rglob('*.svg'): ET.parse(path)
index=json.loads((root/'index.json').read_text(encoding="utf8"))
def check(path, link):
    target=urlsplit(urljoin('https://namjoonsuh.github.io/'+path.relative_to(root).as_posix(), link))
    assert target.scheme in {'https','http','mailto'}, link
    if target.netloc!='namjoonsuh.github.io':return
    dest=root/unquote(target.path).lstrip('/')
    if dest.is_dir():dest=dest/'index.html'
    assert dest.is_file(),(path,link,dest)
    if target.fragment and dest in docs:
        assert unquote(target.fragment) in docs[dest].ids, (path, link)
for path,doc in docs.items():
    for link in doc.links:check(path,link)
for item in index:
    check(root/'index.html',item['url'])
for asset in re.findall(r'url\([\'"]?(/[^\'")]+)',(root/'assets/css/stylesheet.css').read_text(encoding='utf8')):
    check(root/'index.html',asset)
for part in ('','lectures','notes','talks','notes/reading','notes/archive'):
    assert root/part/'index.html' in docs
# Keep bookmarks working without listing the retired page.
scholar=next(link for link in docs[root/'index.html'].links if link.startswith('https://scholar.google.com/citations?user='))
redirect=root/'publications/index.html'
assert scholar in docs[redirect].links and f'content="0; url={scholar}"' in redirect.read_text(encoding='utf8')
assert not any(item['url'].startswith('/publications/') for item in index)
for name in ('sitemap.xml','index.xml'):
    assert '/publications/' not in (root/name).read_text(encoding='utf8')
if root.name=='public':
    for f in Path('content/notes').glob('*.md'):
        if re.search(r'(?m)^draft: true\s*$',f.read_text(encoding='utf8')):
            assert not (root/'notes'/f.stem/'index.html').exists(), f
            assert not any('/notes/'+f.stem+'/'==i['url'] for i in index), f
print(f'{len(docs)} pages including aliases, {len(index)} search entries, {sum(d.math for d in docs.values())} equations. All local links resolve.')

