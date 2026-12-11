#!/usr/bin/env python3
"""Yunwen engine: one UTF-8 JSON request on stdin, one JSON reply on stdout.
Usage: python worker.py <command> < request.json
The command may alternatively be the request's `command` field.
No background service, directory discovery, user profile reads or telemetry.
"""
import json
import sys
from pathlib import Path

# The script directory alone supplies Yunwen modules, independent of caller cwd.
sys.path.insert(0,str(Path(__file__).resolve().parent))
from text_engine import analyze, extract_style, diff, native_call
from importer import import_document
from deck_engine import export_html, export_pptx, validate_pptx

COMMANDS=('health','analyze','extract_style','export_pptx','export_html','diff','import_document','validate_pptx')

def dispatch(command, request):
    if command=='health':
        import importlib.metadata
        dependencies={}
        for name in ('python-pptx','Pillow','lxml','python-docx'):
            try: dependencies[name]=importlib.metadata.version(name)
            except importlib.metadata.PackageNotFoundError: dependencies[name]=None
        result,status=native_call('analyze','Native health 1')
        return {'version':'1.0.0','commands':list(COMMANDS),'python':sys.version.split()[0], 'dependencies':dependencies,'native':status,'ready':all(dependencies.values())}
    if command=='analyze': return analyze(request.get('text',request.get('content','')))
    if command=='extract_style': return extract_style(request)
    if command=='diff':
        before,after=request.get('before',request.get('old','')),request.get('after',request.get('new',''))
        if not isinstance(before,str) or not isinstance(after,str): raise ValueError('diff_text_must_be_string')
        return diff(before,after)
    if command=='import_document': return import_document(request)
    if command=='validate_pptx': return validate_pptx(request)
    if command in ('export_pptx','export_html'):
        if not request.get('deck') and request.get('input'):
            imported=import_document({'path':request['input'],'format':'html'})
            if not imported.get('deck'):raise ValueError('html_layout_json_required')
            request=dict(request,deck=imported['deck'])
        if not request.get('deck') and (request.get('text') or request.get('content')):
            from deck_engine import text_deck
            request=dict(request,deck=text_deck(request.get('text',request.get('content','')),request.get('title','Yunwen presentation')))
        if request.get('dataOnlyImages'):
            for slide in (request.get('deck') or {}).get('slides',[]):
                for obj in slide.get('objects',[]):
                    if obj.get('type')=='image' and not str(obj.get('src','')).startswith('data:image/'):
                        raise ValueError('host_requires_embedded_image_data')
        return export_pptx(request) if command=='export_pptx' else export_html(request)
    raise ValueError('unknown_command')

def main():
    if hasattr(sys.stdout,'reconfigure'): sys.stdout.reconfigure(encoding='utf-8',errors='strict')
    if hasattr(sys.stderr,'reconfigure'): sys.stderr.reconfigure(encoding='utf-8',errors='replace')
    command=sys.argv[1] if len(sys.argv)>1 else None
    try:
        raw=sys.stdin.buffer.read(32_000_001)
        if len(raw)>32_000_000: raise ValueError('request_too_large')
        request=json.loads(raw.decode('utf-8-sig')) if raw.strip() else {}
        if not isinstance(request,dict): raise ValueError('request_must_be_object')
        command=command or request.get('command')
        if not isinstance(command,str) or command not in COMMANDS:raise ValueError('unknown_command')
        result=dispatch(command,request)
        print(json.dumps({'ok':True,'command':command,**result},ensure_ascii=False,allow_nan=False))
        return 0
    except Exception as exc:
        # Deliberately no traceback or request contents: style samples stay private.
        category=type(exc).__name__
        detail=str(exc) if isinstance(exc,(ValueError,FileNotFoundError)) else category
        print(json.dumps({'ok':False,'command':command,'error':{'code':category,'message':detail}},ensure_ascii=False))
        return 1

if __name__=='__main__':sys.exit(main())
