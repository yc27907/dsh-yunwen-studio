"""Yunwen's original object-to-OpenXML and self-contained HTML exporter.
No browser capture/converter dependency. Input is explicit layout JSON.
"""
import base64
import copy
import html
import json
import math
import mimetypes
import os
import re
import tempfile
from pathlib import Path
from text_engine import bounds

TYPES={'text','rect','line','image'}

def text_deck(text,title='Yunwen presentation'):
    """Deterministic first draft with paragraph-level editable objects.
    Character widths only estimate wrapping; export reports retain visual pending.
    Original code lines remain in the deck as source content.
    """
    import unicodedata
    if not isinstance(text,str) or not text.strip(): raise ValueError('presentation_text_required')
    wrapped=[]
    for line in text.splitlines():
        current='';units=0
        for c in line:
            width=2 if unicodedata.east_asian_width(c) in ('W','F') else 1
            if units+width>76 and current:
                wrapped.append(current);current='';units=0
            current+=c;units+=width
        wrapped.append(current)
    slides=[]
    for start in range(0,len(wrapped),11):
        n=len(slides)+1
        slides.append({'id':f'slide-{n}','title':str(title),'background':'#FFFFFF','notes':'','objects':[
            {'id':f'title-{n}','type':'text','x':80,'y':60,'w':1440,'h':110,'text':str(title),'fontSize':56,'fontFamily':'Microsoft YaHei','color':'#182633','bold':True},
            {'id':f'body-{n}','type':'text','x':80,'y':220,'w':1440,'h':600,'text':'\n'.join(wrapped[start:start+11]),'fontSize':36,'fontFamily':'Microsoft YaHei','color':'#243746'}]})
    return {'title':str(title),'width':1600,'height':900,'slides':slides}

def normalize_deck(source):
    if not isinstance(source,dict): raise ValueError('deck_required')
    deck=copy.deepcopy(source)
    for key,default in (('width',1600),('height',900)):
        value=deck.get(key,default)
        if isinstance(value,bool) or not isinstance(value,(float,int)) or not math.isfinite(value) or value<=0 or value>20000: raise ValueError('invalid_canvas_'+key)
        deck[key]=value
    slides=deck.get('slides')
    if not isinstance(slides,list) or not slides or len(slides)>500: raise ValueError('slides_required_1_to_500')
    count=0
    for si,s in enumerate(slides):
        if not isinstance(s,dict): raise ValueError('invalid_slide')
        s.setdefault('id',f'slide-{si+1}'); s.setdefault('background','#FFFFFF')
        objects=s.setdefault('objects',[])
        if not isinstance(objects,list): raise ValueError('invalid_objects')
        for oi,o in enumerate(objects):
            count+=1
            if not isinstance(o,dict) or o.get('type') not in TYPES: raise ValueError('unsupported_object_type')
            o.setdefault('id',f'object-{oi+1}')
            if o['type']=='text' and o.get('runs') and not o.get('text'):
                if not isinstance(o['runs'],list): raise ValueError('invalid_rich_text_runs')
                o['text']=''.join(str(r.get('text','')) if isinstance(r,dict) else str(r) for r in o['runs'])
            for paint in ('color','fill','stroke'):
                if o.get(paint) and o[paint]!='transparent': o[paint]='#'+color(o[paint])
            stroke_width=o.get('strokeWidth',1)
            if isinstance(stroke_width,bool) or not isinstance(stroke_width,(int,float)) or not math.isfinite(stroke_width) or not 0<=stroke_width<=1000: raise ValueError('invalid_stroke_width')
            for k in ('x','y','w','h'):
                val=o.get(k)
                if isinstance(val,bool) or not isinstance(val,(int,float)) or not math.isfinite(val) or abs(val)>100000: raise ValueError('invalid_geometry_'+k)
                if k in ('w','h') and val<0: raise ValueError('negative_object_size')
            if o['type']!='line' and (o['w']==0 or o['h']==0): raise ValueError('zero_object_size')
            if o.get('align','left') not in ('left','center','right','justify'): raise ValueError('invalid_alignment')
            font=o.get('fontSize',32)
            if not isinstance(font,(int,float)) or not math.isfinite(font) or not 1<=font<=1000: raise ValueError('invalid_font_size')
    if count>20000: raise ValueError('too_many_objects')
    return deck

def color(value, default='000000'):
    value=str(value or default).lstrip('#')
    if re.fullmatch(r'[0-9a-fA-F]{3}',value): value=''.join(c*2 for c in value)
    if not re.fullmatch(r'[0-9a-fA-F]{6}',value): raise ValueError('invalid_color')
    return value.upper()

def output_path(value,suffix):
    if not value: raise ValueError('output_required')
    p=Path(value).resolve()
    if p.suffix.lower()!=suffix: raise ValueError('output_extension_must_be_'+suffix)
    p.parent.mkdir(parents=True,exist_ok=True)
    return p

def atomic_text(path,text):
    fd,tmp=tempfile.mkstemp(prefix='.yunwen-',suffix=path.suffix,dir=path.parent)
    try:
        with os.fdopen(fd,'w',encoding='utf-8',newline='\n') as f: f.write(text)
        os.replace(tmp,path)
    finally:
        if os.path.exists(tmp): os.unlink(tmp)

def image_asset(src):
    if not isinstance(src,str) or not src: raise ValueError('image_src_required')
    if src.startswith('data:'):
        m=re.fullmatch(r'data:(image/(?:png|jpeg|gif|webp));base64,([A-Za-z0-9+/=\r\n]+)',src)
        if not m: raise ValueError('unsupported_image_data_uri')
        data=base64.b64decode(m.group(2),validate=True)
        mime=m.group(1)
    else:
        if re.match(r'^[a-zA-Z][a-zA-Z0-9+.-]*://',src): raise ValueError('image_must_be_local')
        p=Path(src).resolve()
        if not p.is_file(): raise ValueError('image_not_found')
        if p.stat().st_size>25_000_000: raise ValueError('image_too_large')
        data=p.read_bytes(); mime=mimetypes.guess_type(p.name)[0] or 'image/png'
    if len(data)>25_000_000: raise ValueError('image_too_large')
    import io
    from PIL import Image
    with Image.open(io.BytesIO(data)) as image:
        if image.width*image.height>60_000_000: raise ValueError('image_dimensions_too_large')
        # Decode at export time to reject corrupt or deceptive files.
        image.load()
        if image.format not in ('PNG','JPEG','GIF','BMP','TIFF','WEBP'): raise ValueError('unsupported_image_format')
        if image.format not in ('PNG','JPEG'):
            stream=io.BytesIO(); image.convert('RGBA').save(stream,format='PNG'); data=stream.getvalue();mime='image/png'
        else: mime='image/png' if image.format=='PNG' else 'image/jpeg'
    return data,mime

def base_report(deck):
    outside,native=bounds(deck)
    return {'schemaVersion':1,'slideCount':len(deck['slides']),'canvas':{'width':deck['width'],'height':deck['height']},
            'aspectRatio':round(deck['width']/deck['height'],6),'outside':outside,'native':native,
            'editableObjects':0,'rasterization':[],'animations':[],'fonts':[], 'warnings':[],
            'visualReview':'not_performed','slideshowReview':'not_performed'}

def append_animation(slide, entries):
    """Create a single click sequence, one native entrance behavior per object.
    Filters use PowerPoint's presentation animation vocabulary. Playback remains
    an external PowerPoint check, never inferred from XML existence.
    """
    from lxml import etree
    from pptx.oxml.ns import qn
    def node(parent,tag,**attrs): return etree.SubElement(parent,qn('p:'+tag),{k:str(v) for k,v in attrs.items()})
    timing=node(slide._element,'timing')
    root=node(node(timing,'tnLst'),'par')
    time=node(root,'cTn',id=1,dur='indefinite',restart='never',nodeType='tmRoot')
    seq=node(node(time,'childTnLst'),'seq',concurrent=1,nextAc='seek')
    main=node(seq,'cTn',id=2,dur='indefinite',nodeType='mainSeq')
    children=node(main,'childTnLst'); identity=3
    for shape_id,kind,duration in entries:
        outer=node(children,'par'); outertime=node(outer,'cTn',id=identity,fill='hold');identity+=1
        node(node(outertime,'stCondLst'),'cond',delay='indefinite')
        group=node(node(outertime,'childTnLst'),'par'); c=node(group,'cTn',id=identity,fill='hold');identity+=1
        node(node(c,'stCondLst'),'cond',delay=0)
        behavior_parent=node(c,'childTnLst')
        wrapper=node(behavior_parent,'par')
        preset={'fade':10,'wipe':22,'fly-up':2}[kind]
        leaf=node(wrapper,'cTn',id=identity,presetID=preset,presetClass='entr',presetSubtype=4 if kind=='fly-up' else 0,fill='hold',nodeType='clickEffect');identity+=1
        node(node(leaf,'stCondLst'),'cond',delay=0)
        effects=node(leaf,'childTnLst')
        # Visibility set ensures click-triggered shapes have the entrance state.
        setnode=node(effects,'set'); cb=node(setnode,'cBhvr'); ct=node(cb,'cTn',id=identity,dur=1,fill='hold');identity+=1
        node(node(ct,'stCondLst'),'cond',delay=0)
        node(node(cb,'tgtEl'),'spTgt',spid=shape_id)
        node(node(cb,'attrNameLst'),'attrName').text='style.visibility'
        node(node(setnode,'to'),'strVal',val='visible')
        if kind in ('fade','wipe'):
            effect=node(effects,'animEffect',transition='in',filter='fade' if kind=='fade' else 'wipe(up)')
            cb=node(effect,'cBhvr'); node(cb,'cTn',id=identity,dur=duration);identity+=1
            node(node(cb,'tgtEl'),'spTgt',spid=shape_id)
        else:
            effect=node(effects,'anim',calcmode='lin',valueType='num',**{'from':'1.15','to':'#ppt_y'})
            cb=node(effect,'cBhvr',additive='base');node(cb,'cTn',id=identity,dur=duration,fill='hold');identity+=1
            node(node(cb,'tgtEl'),'spTgt',spid=shape_id)
            node(node(cb,'attrNameLst'),'attrName').text='ppt_y'
    for name,evt in (('prevCondLst','onPrev'),('nextCondLst','onNext')):
        cond=node(node(seq,name),'cond',evt=evt,delay=0);node(node(cond,'tgtEl'),'sldTgt')

def export_pptx(request):
    import io
    from pptx import Presentation
    from pptx.util import Inches,Pt
    from pptx.dml.color import RGBColor
    from pptx.enum.shapes import MSO_SHAPE,MSO_CONNECTOR
    from pptx.enum.text import PP_ALIGN
    from pptx.oxml.xmlchemy import OxmlElement
    deck=normalize_deck(request.get('deck')); dest=output_path(request.get('output'),'.pptx');report=base_report(deck)
    prs=Presentation();prs.slide_width=Inches(13.333333);prs.slide_height=Inches(13.333333*deck['height']/deck['width'])
    prs.core_properties.title=str(deck.get('title','Yunwen presentation'))
    sx=prs.slide_width/deck['width'];sy=prs.slide_height/deck['height']; fonts=set()
    for si,s in enumerate(deck['slides']):
        slide=prs.slides.add_slide(prs.slide_layouts[6]);slide.background.fill.solid();slide.background.fill.fore_color.rgb=RGBColor.from_string(color(s.get('background'),'FFFFFF'))
        if s.get('notes'): slide.notes_slide.notes_text_frame.text=str(s['notes'])
        animations=[]
        for o in s['objects']:
            box=[round(o['x']*sx),round(o['y']*sy),round(o['w']*sx),round(o['h']*sy)]
            typ=o['type']
            if typ=='text':
                shape=slide.shapes.add_textbox(*box);tf=shape.text_frame;tf.clear();tf.word_wrap=True
                tf.margin_left=tf.margin_right=tf.margin_top=tf.margin_bottom=0
                for pi,line in enumerate(str(o.get('text','')).split('\n')):
                    p=tf.paragraphs[0] if pi==0 else tf.add_paragraph()
                    p.alignment={'left':PP_ALIGN.LEFT,'center':PP_ALIGN.CENTER,'right':PP_ALIGN.RIGHT,'justify':PP_ALIGN.JUSTIFY}[o.get('align','left')]
                    p.space_before=Pt(0);p.space_after=Pt(0)
                    run=p.add_run();run.text=line;run.font.size=Pt(o.get('fontSize',32)*sx/12700)
                    family=str(o.get('fontFamily','Microsoft YaHei'));run.font.name=family;fonts.add(family)
                    run.font.bold=bool(o.get('bold',False));run.font.color.rgb=RGBColor.from_string(color(o.get('color')))
                    east=OxmlElement('a:ea');east.set('typeface',family);run._r.get_or_add_rPr().append(east)
                if o.get('runs'): report['warnings'].append({'object':o['id'],'issue':'rich_text_flattened_to_plain_paragraphs'})
            elif typ=='rect': shape=slide.shapes.add_shape(MSO_SHAPE.RECTANGLE,*box)
            elif typ=='line': shape=slide.shapes.add_connector(MSO_CONNECTOR.STRAIGHT,box[0],box[1],box[0]+box[2],box[1]+box[3])
            else:
                data,mime=image_asset(o.get('src'));shape=slide.shapes.add_picture(io.BytesIO(data),*box)
                report['rasterization'].append({'slide':si+1,'object':o['id'],'type':'local_image','wholeSlide':False,'mime':mime})
            shape.name=str(o['id'])
            # Avoid the default Office shape-style shadow/effect on an otherwise
            # plain rectangle. Explicit JSON appearance wins over theme refs.
            from pptx.oxml.ns import qn
            theme_style=shape._element.find(qn('p:style'))
            if theme_style is not None: shape._element.remove(theme_style)
            if typ in ('rect','text'):
                fill=o.get('fill')
                if fill and fill!='transparent': shape.fill.solid();shape.fill.fore_color.rgb=RGBColor.from_string(color(fill))
                else: shape.fill.background()
            if typ in ('rect','text','line'):
                if o.get('stroke') or typ=='line':
                    shape.line.color.rgb=RGBColor.from_string(color(o.get('stroke'),'000000'));shape.line.width=Pt(float(o.get('strokeWidth',1))*sx/12700)
                else: shape.line.fill.background()
            report['editableObjects']+=1
            if o.get('animation'):
                a=o['animation'];kind=a.get('type') if isinstance(a,dict) else a
                kind={'up':'fly-up','move-up':'fly-up','slide-up':'fly-up'}.get(kind,kind)
                supported=kind in ('fade','wipe','fly-up')
                report['animations'].append({'slide':si+1,'object':o['id'],'requested':a,'status':'native_xml_approximation' if supported else 'static_fallback','playbackVerified':False})
                if supported:
                    duration=max(1,min(60000,int(a.get('duration',500) if isinstance(a,dict) else 500)))
                    animations.append((shape.shape_id,kind,duration))
        if animations: append_animation(slide,animations)
    report['fonts']=[{'requested':f,'embedded':False,'availability':'viewer_dependent','substitution':'not_measured'} for f in sorted(fonts)]
    report['warnings'].append('Native entrance XML is approximate; easing and browser choreography are not preserved. PowerPoint slideshow verification is pending.')
    fd,tmp=tempfile.mkstemp(prefix='.yunwen-',suffix='.pptx',dir=dest.parent);os.close(fd)
    try:
        prs.save(tmp)
        validation=validate_pptx({'path':tmp})
        if not validation['valid']: raise ValueError('pptx_structure_validation_failed')
        os.replace(tmp,dest)
    finally:
        if os.path.exists(tmp):os.unlink(tmp)
    report['validation']=validation
    report_path=dest.with_suffix('.report.json');atomic_text(report_path,json.dumps(report,ensure_ascii=False,indent=2))
    return {'output':str(dest),'reportPath':str(report_path),'report':report}

def validate_pptx(request):
    from pptx import Presentation
    from zipfile import ZipFile
    from lxml import etree
    path=Path(request.get('path',request.get('input',''))).resolve()
    if not path.is_file():raise ValueError('pptx_not_found')
    with ZipFile(path) as z:
        if sum(i.file_size for i in z.infolist())>200_000_000: raise ValueError('pptx_expansion_too_large')
        bad=z.testzip()
        if bad: raise ValueError('pptx_corrupt_zip')
        xml_count=0
        for name in z.namelist():
            if name.endswith(('.xml','.rels')):
                etree.fromstring(z.read(name),etree.XMLParser(resolve_entities=False,no_network=True));xml_count+=1
    prs=Presentation(str(path));outside=[];texts=[];notes=[];shapes=0
    for si,s in enumerate(prs.slides):
        notes.append(s.notes_slide.notes_text_frame.text if s.has_notes_slide else '')
        for shape in s.shapes:
            shapes+=1
            if shape.has_text_frame:texts.append({'slide':si+1,'name':shape.name,'text':shape.text,'paragraphs':len(shape.text_frame.paragraphs),'runs':sum(len(p.runs) for p in shape.text_frame.paragraphs)})
            if shape.left<0 or shape.top<0 or shape.left+shape.width>prs.slide_width+100 or shape.top+shape.height>prs.slide_height+100:outside.append({'slide':si+1,'object':shape.name})
    return {'valid':True,'slideCount':len(prs.slides),'shapeCount':shapes,'texts':texts,'notes':notes,'outside':outside,'xmlPartsChecked':xml_count,'visualReview':'not_performed','slideshowReview':'not_performed'}

def export_html(request):
    deck=normalize_deck(request.get('deck'));dest=output_path(request.get('output'),'.html');report=base_report(deck)
    # Clone sources to embedded image data so HTML has no external assets.
    for si,s in enumerate(deck['slides']):
        for o in s['objects']:
            if o['type']=='image':
                data,mime=image_asset(o.get('src'));o['src']='data:'+mime+';base64,'+base64.b64encode(data).decode('ascii')
                report['rasterization'].append({'slide':si+1,'object':o['id'],'type':'embedded_image','wholeSlide':False})
            if o.get('animation'):report['animations'].append({'slide':si+1,'object':o['id'],'status':'css_entrance','playbackVerified':False})
    fonts=sorted({str(o.get('fontFamily','Microsoft YaHei')) for s in deck['slides'] for o in s['objects'] if o['type']=='text'})
    report['fonts']=[{'requested':f,'embedded':False,'availability':'viewer_dependent'} for f in fonts]
    # Escaping the layout block prevents closing-script injection and retains JSON roundtrip.
    layout=json.dumps(deck,ensure_ascii=False).replace('<','\\u003c').replace('>','\\u003e').replace('&','\\u0026')
    document='''<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'''+html.escape(str(deck.get('title','Yunwen')))+'''</title><style>
*{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;overflow:hidden;background:#151820;color:#fff;font-family:"PingFang SC","Microsoft YaHei","Hiragino Sans GB",sans-serif}body{height:100dvh;--controls-height:76px}#viewport{position:fixed;inset:0 0 var(--controls-height);overflow:hidden;min-width:0;min-height:0}#stage{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%)}#canvas{position:relative;transform-origin:0 0;overflow:hidden}.object{position:absolute;white-space:pre-wrap;overflow-wrap:break-word;line-height:1.2}.slide{position:absolute;inset:0;overflow:hidden}.slide[hidden]{display:none}#bar{position:fixed;bottom:max(10px,env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);display:flex;align-items:center;justify-content:center;gap:8px;max-width:calc(100% - 16px);padding:6px 10px;border:1px solid #ffffff26;border-radius:12px;background:#111e;color:#fff;font-size:14px;white-space:nowrap}button{color:inherit;background:none;border:0;cursor:pointer;font:inherit;min-width:44px;min-height:44px;padding:6px}button:disabled{opacity:.35;cursor:default}button:focus-visible{outline:2px solid #b6dcff;outline-offset:-2px;border-radius:4px}#counter{min-width:48px;text-align:center;font-variant-numeric:tabular-nums}#notes{display:none;position:fixed;bottom:calc(var(--controls-height) + 8px);left:max(12px,env(safe-area-inset-left));right:max(12px,env(safe-area-inset-right));max-height:45dvh;overflow:auto;background:#fff;color:#20242a;padding:18px;border:1px solid #bbb;white-space:pre-wrap;line-height:1.55;overscroll-behavior:contain}#notes.open{display:block}.capture #bar,.capture #notes{display:none}.capture #viewport{inset:0}.capture #stage{left:0;top:0;transform:none}.capture #canvas{transform:none!important}@keyframes fade{from{opacity:0}to{opacity:1}}@keyframes wipe{from{clip-path:inset(100% 0 0 0)}to{clip-path:inset(0)}}@keyframes fly-up{from{opacity:0;translate:0 60px}to{opacity:1;translate:0 0}}@media(prefers-reduced-motion:reduce){.object{animation:none!important;transition:none!important}}@media(max-width:420px){#bar{gap:2px;padding:4px}#toggle{font-size:12px}#fullscreen{font-size:12px}}@media(max-width:300px){#bar{flex-wrap:wrap;width:calc(100% - 16px)}}@media print{#bar,#notes{display:none!important}html,body{height:auto;overflow:visible;background:white}#viewport{display:block;position:static;overflow:visible}#stage{position:static;transform:none;width:auto!important;height:auto!important}#canvas{transform:none!important}.slide{display:block!important;position:relative;width:100%;height:100%;break-after:page;page-break-after:always}.object{animation:none!important}}
</style></head><body><main id="viewport" aria-label="演示舞台"><div id="stage"><div id="canvas"></div></div></main><nav id="bar" aria-label="演示控制"><button id="prev" type="button" aria-label="上一页">←</button><span id="counter" role="status" aria-live="polite" aria-atomic="true"></span><button id="next" type="button" aria-label="下一页">→</button><button id="toggle" type="button" aria-label="讲稿" aria-expanded="false" aria-controls="notes">讲稿 N</button><button id="fullscreen" type="button" aria-label="全屏演示">全屏</button></nav><aside id="notes" aria-label="本页讲稿" tabindex="0"></aside><script type="application/json" id="yunwen-deck">'''+layout+'''</script><script>
'use strict';const deck=JSON.parse(document.getElementById('yunwen-deck').textContent);const canvas=document.getElementById('canvas'),notes=document.getElementById('notes'),viewport=document.getElementById('viewport'),stage=document.getElementById('stage'),bar=document.getElementById('bar');const params=new URLSearchParams(location.search),capture=params.get('capture')==='1'||params.get('export')==='1',reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');let index=0;document.documentElement.classList.toggle('capture',capture);canvas.style.width=deck.width+'px';canvas.style.height=deck.height+'px';
const safeColor=(v,f)=>/^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(v||'')?v:f;
for(const slide of deck.slides){const el=document.createElement('section');el.className='slide';el.style.background=safeColor(slide.background,'#fff');el.setAttribute('aria-label',slide.title||slide.id);for(const o of slide.objects){const item=document.createElement(o.type==='image'?'img':'div');item.className='object';item.dataset.id=o.id;Object.assign(item.style,{left:o.x+'px',top:o.y+'px',width:o.w+'px',height:o.h+'px'});if(o.type==='text'){item.textContent=o.text||'';Object.assign(item.style,{fontFamily:o.fontFamily||'Microsoft YaHei',fontSize:(o.fontSize||32)+'px',fontWeight:o.bold?'700':'400',color:safeColor(o.color,'#000'),textAlign:o.align||'left'});}if(o.type==='image'){item.src=o.src;item.alt=o.alt||'';}if(o.fill)item.style.background=safeColor(o.fill,'transparent');if(o.type==='line'){item.style.height='0';const length=Math.hypot(o.w,o.h);item.style.width=length+'px';item.style.transformOrigin='0 0';item.style.transform='rotate('+Math.atan2(o.h,o.w)+'rad)';item.style.borderTop=(o.strokeWidth||1)+'px solid '+safeColor(o.stroke,'#000');}else if(o.stroke)item.style.border=(o.strokeWidth||1)+'px solid '+safeColor(o.stroke,'#000');if(o.animation){const a=typeof o.animation==='string'?{type:o.animation}:o.animation;const kind=['up','move-up','slide-up'].includes(a.type)?'fly-up':a.type;if(['fade','wipe','fly-up'].includes(kind)){item.dataset.motion=kind;item.dataset.duration=Math.max(1,Math.min(60000,a.duration||500));}}el.append(item);}canvas.append(el);}
function show(i){index=Math.max(0,Math.min(deck.slides.length-1,i));[...canvas.children].forEach((el,n)=>{el.hidden=n!==index;el.setAttribute('aria-hidden',String(n!==index));if(n===index)for(const item of el.children){item.style.animation='none';if(!capture&&!reducedMotion.matches&&item.dataset.motion){void item.offsetWidth;item.style.animation=item.dataset.motion+' '+item.dataset.duration+'ms ease-out both';}}});notes.textContent=deck.slides[index].notes||'本页暂无讲稿';document.getElementById('counter').textContent=(index+1)+' / '+deck.slides.length;document.getElementById('prev').disabled=index===0;document.getElementById('next').disabled=index===deck.slides.length-1;try{history.replaceState(null,'','#'+(index+1));}catch{}}
function resize(){document.body.style.setProperty('--controls-height',capture?'0px':Math.ceil(bar.getBoundingClientRect().height+24)+'px');const box=viewport.getBoundingClientRect(),scale=capture?1:Math.max(0,Math.min(box.width/deck.width,box.height/deck.height));stage.style.width=(deck.width*scale)+'px';stage.style.height=(deck.height*scale)+'px';canvas.style.transform='scale('+scale+')';}
function toggle(force){const opened=typeof force==='boolean'?force:!notes.classList.contains('open');notes.classList.toggle('open',opened);document.getElementById('toggle').setAttribute('aria-expanded',String(opened));}
document.getElementById('prev').onclick=()=>show(index-1);document.getElementById('next').onclick=()=>show(index+1);document.getElementById('toggle').onclick=()=>toggle();const fullscreen=document.getElementById('fullscreen');fullscreen.hidden=!document.fullscreenEnabled;fullscreen.onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{fullscreen.hidden=true;}};
addEventListener('resize',resize);addEventListener('fullscreenchange',resize);if(window.visualViewport)window.visualViewport.addEventListener('resize',resize);if(typeof ResizeObserver!=='undefined'){const observer=new ResizeObserver(resize);observer.observe(viewport);observer.observe(bar);}addEventListener('hashchange',()=>show((parseInt(location.hash.slice(1),10)||1)-1));reducedMotion.addEventListener?.('change',()=>show(index));
addEventListener('keydown',e=>{if(e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||e.isComposing)return;if(e.key==='Escape'){toggle(false);return;}if(e.target.closest?.('button,a,input,textarea,select,[contenteditable="true"],#notes'))return;let target;if(['ArrowRight','ArrowDown','PageDown',' '].includes(e.key))target=index+(e.shiftKey&&e.key===' '?-1:1);else if(['ArrowLeft','ArrowUp','PageUp'].includes(e.key))target=index-1;else if(e.key==='Home')target=0;else if(e.key==='End')target=deck.slides.length-1;else if(e.key.toLowerCase()==='n'){e.preventDefault();toggle();return;}if(target!==undefined){e.preventDefault();show(target);}});resize();show((parseInt(capture?params.get('slide'):location.hash.slice(1),10)||1)-1);
</script></body></html>'''
    atomic_text(dest,document)
    report['editableObjects']=sum(len(s['objects']) for s in deck['slides'])
    report_path=dest.with_suffix('.html.report.json');atomic_text(report_path,json.dumps(report,ensure_ascii=False,indent=2))
    return {'output':str(dest),'reportPath':str(report_path),'report':report}
