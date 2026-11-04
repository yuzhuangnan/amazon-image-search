"""Render the bilingual static policy page from the two reviewed Markdown policies."""
from pathlib import Path
import html
import re

HERE=Path(__file__).resolve().parent
ROOT=HERE.parent

def inline(text):
    text=html.escape(text)
    text=re.sub(r'\[([^]]+)\]\(([^)]+)\)',lambda m:'<a href="'+({'PRIVACY.md':'#chinese','PRIVACY_EN.md':'#english'}.get(m[2],m[2]))+'">'+m[1]+'</a>',text)
    text=re.sub(r'`([^`]+)`',r'<code>\1</code>',text)
    return re.sub(r'\*\*([^*]+)\*\*',r'<strong>\1</strong>',text)

def render(text):
    out=[]; paragraph=[]; listing=None
    def flush():
        if paragraph:out.append('<p>'+inline(' '.join(paragraph))+'</p>');paragraph.clear()
    for line in text.splitlines()+['']:
        heading=re.match(r'^(#{1,3}) (.+)',line)
        item=re.match(r'^(?:- |\d+\. )(.+)',line)
        if item:
            flush(); tag='ul' if line.startswith('- ') else 'ol'
            if listing!=tag:
                if listing:out.append('</'+listing+'>')
                out.append('<'+tag+'>');listing=tag
            out.append('<li>'+inline(item[1])+'</li>');continue
        if listing:out.append('</'+listing+'>');listing=None
        if heading:
            flush();level=len(heading[1]);out.append(f'<h{level}>'+inline(heading[2])+f'</h{level}>')
        elif not line.strip():flush()
        elif line.startswith('<https://') and line.endswith('>'):
            flush();url=line[1:-1];out.append('<p><a href="'+html.escape(url)+'">'+html.escape(url)+'</a></p>')
        else:paragraph.append(line)
    return '\n'.join(out)

style='''body{margin:0;background:#f5f7fa;color:#202124;font:16px/1.8 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}main{max-width:860px;margin:32px auto;padding:32px;background:white;border:1px solid #ddd;border-radius:12px}nav{padding:12px 0;border-bottom:1px solid #ddd}a{color:#165ca1}h1,h2,h3{line-height:1.4}h2{margin-top:2em}code{background:#f0f2f4;padding:2px 4px}section+section{border-top:3px solid #ddd;margin-top:48px;padding-top:24px}p,li{overflow-wrap:anywhere}@media(max-width:700px){main{margin:0;padding:20px;border:0}}'''
page='<!doctype html>\n<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>图片找同款 for Amazon / Find Similar Images for Amazon - Privacy Policy</title><style>'+style+'</style></head><body><main><nav><a href="#chinese">简体中文</a> | <a href="#english">English</a></nav>\n'
for anchor,lang,filename in [('chinese','zh-CN','PRIVACY.md'),('english','en','PRIVACY_EN.md')]:
    page+='<section id="'+anchor+'" lang="'+lang+'">\n'+render((ROOT/filename).read_text())+'\n</section>\n'
page+='</main></body></html>\n'
(HERE/'index.html').write_text(page)
print('Generated bilingual docs/index.html from PRIVACY.md and PRIVACY_EN.md')
