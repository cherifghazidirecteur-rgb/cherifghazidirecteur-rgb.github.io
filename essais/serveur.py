import http.server,functools,json,os
R=os.path.dirname(os.path.abspath(__file__));S=os.path.join(R,'..','soie')
class H(http.server.SimpleHTTPRequestHandler):
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.mjs':'text/javascript','.webmanifest':'application/manifest+json'}
    def log_message(s,*a):pass
    def do_POST(s):
        b=s.rfile.read(int(s.headers['Content-Length']));open(os.path.join(R,'rapport.jsonl'),'ab').write(b+b'\n');s.send_response(204);s.end_headers()
    def do_GET(s):
        p=s.path.split('?')[0]
        if p.startswith('/tf/') or p=='/auto.js':
            f=os.path.join(R,p.strip('/').replace('%20',' '));d=open(f,'rb').read();s.send_response(200);s.send_header('Content-Type','text/javascript' if p.endswith('js') else 'application/octet-stream');s.send_header('Content-Length',str(len(d)));s.end_headers();s.wfile.write(d);return
        if p=='/' and 'auto' in s.path:
            d=open(os.path.join(S,'index.html')).read().replace('</body>','<script src="auto.js"></script></body>').encode();s.send_response(200);s.send_header('Content-Type','text/html');s.send_header('Content-Length',str(len(d)));s.end_headers();s.wfile.write(d);return
        super().do_GET()
http.server.ThreadingHTTPServer(('127.0.0.1',8123),functools.partial(H,directory=S)).serve_forever()
