"""Content-only document importer; no browser execution or implicit directory scans."""
import json
from html.parser import HTMLParser
from pathlib import Path
from text_engine import prose

class ContentParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.parts=[]; self.hidden=[]; self.layout=[]; self.in_layout=False; self.pre=0
    def handle_starttag(self, tag, attrs):
        attrs=dict(attrs)
        if tag=='script' and attrs.get('id')=='yunwen-deck' and attrs.get('type')=='application/json':
            self.in_layout=True
        if tag in ('script','style','noscript','template'): self.hidden.append(tag)
        if not self.hidden and tag in ('p','div','section','article','h1','h2','h3','br','li','tr'): self.parts.append('\n')
        if not self.hidden and tag=='pre': self.parts.append('\n```\n'); self.pre+=1
    def handle_endtag(self, tag):
        if tag=='script': self.in_layout=False
        if self.hidden:
            if tag==self.hidden[-1]: self.hidden.pop()
            return
        if tag=='pre': self.parts.append('\n```\n'); self.pre=max(0,self.pre-1)
        if tag in ('p','div','section','article','h1','h2','h3','li','tr'): self.parts.append('\n')
    def handle_data(self,data):
        if self.in_layout: self.layout.append(data)
        if not self.hidden: self.parts.append(data)

def import_document(request):
    path = request.get('path',request.get('input'))
    kind = str(request.get('format','')).lower().lstrip('.')
    if path:
        p=Path(path).resolve()
        if not p.is_file(): raise ValueError('document_not_found')
        if p.stat().st_size>25_000_000: raise ValueError('document_too_large')
        kind=kind or p.suffix.lower().lstrip('.')
        if kind=='docx':
            import zipfile
            with zipfile.ZipFile(p) as z:
                if sum(i.file_size for i in z.infolist())>100_000_000: raise ValueError('document_expansion_too_large')
            from docx import Document
            doc=Document(p)
            learning=request.get('purpose') in ('style','style_learning') or request.get('skipCode')
            parts=[]
            for para in doc.paragraphs:
                style_name=(para.style.name or '').lower() if para.style else ''
                is_code=any(word in style_name for word in ('code','代码','preformatted'))
                if learning and is_code: continue
                parts.append(para.text)
            text='\n'.join(parts)
            for table in doc.tables:
                text+='\n'+'\n'.join('\t'.join(cell.text for cell in row.cells) for row in table.rows)
        else: text=p.read_text(encoding='utf-8-sig')
    else:
        text=request.get('content', request.get('text',''))
        if not isinstance(text,str): raise ValueError('document_content_must_be_string')
        kind=kind or 'txt'
    result={'format':kind,'text':text,'warnings':[]}
    if kind in ('html','htm'):
        parser=ContentParser(); parser.feed(text)
        result['text']='\n'.join(line.strip() for line in ''.join(parser.parts).splitlines() if line.strip())
        if parser.layout:
            deck=json.loads(''.join(parser.layout))
            if not isinstance(deck,dict) or not isinstance(deck.get('slides'),list): raise ValueError('invalid_embedded_deck')
            result['deck']=deck
            result['warnings'].append('Embedded layout JSON imported as data; scripts were not executed.')
    elif kind not in ('txt','md','markdown','docx'): raise ValueError('unsupported_document_format')
    if request.get('purpose') in ('style','style_learning') or request.get('skipCode'):
        result['text']=prose(result['text']); result['codeExcluded']=True
    else: result['codeExcluded']=False
    return result
