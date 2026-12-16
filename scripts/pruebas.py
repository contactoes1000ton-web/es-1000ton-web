#!/usr/bin/env python3
"""Flujo de publicación ES-1000TON.

  python3 scripts/pruebas.py pruebas   -> copia la rama `dev` a /pruebas/ (web de pruebas) en `main`
  python3 scripts/pruebas.py publicar  -> pasa los archivos de `dev` a la web oficial (raíz de `main`)

Se trabaja SIEMPRE en la rama `dev`. La web oficial solo cambia con `publicar`, cuando el dueño lo aprueba.
"""
import os, re, shutil, subprocess, sys, tempfile
ROOT = subprocess.check_output(['git', 'rev-parse', '--show-toplevel'], text=True).strip()
os.chdir(ROOT)
NO_COPIAR = {'tiles', 'pruebas', 'scripts', '.git', '.github', 'README.md', 'robots.txt', 'sitemap.xml',
             'CNAME', '_redirects', 'googlebcdf19473350e3b6.html'}
BANNER = ('<div id="esPruebas" style="position:fixed;left:50%;top:0;transform:translateX(-50%);z-index:2147483647;'
          'background:#facc15;color:#111;font:700 11px/1 Inter,system-ui,sans-serif;letter-spacing:.08em;padding:5px 12px;'
          'border-radius:0 0 8px 8px;box-shadow:0 4px 14px rgba(0,0,0,.4);pointer-events:none">VERSIÓN DE PRUEBAS</div>')
def sh(*a): subprocess.check_call(a)
def git_out(*a): return subprocess.check_output(['git', *a], text=True)
def need_clean():
    if git_out('status', '--porcelain').strip(): sys.exit('Hay cambios sin guardar: haz commit primero.')
def export_dev(dest):
    with tempfile.NamedTemporaryFile(suffix='.tar') as t:
        sh('git', 'archive', '-o', t.name, 'dev'); sh('tar', '-xf', t.name, '-C', dest)
def pruebas():
    need_clean(); sh('git', 'checkout', '-q', 'main')
    shutil.rmtree('pruebas', ignore_errors=True); os.makedirs('pruebas')
    tmp = tempfile.mkdtemp(); export_dev(tmp)
    for n in os.listdir(tmp):
        if n in NO_COPIAR: continue
        s, d = os.path.join(tmp, n), os.path.join('pruebas', n)
        shutil.copytree(s, d) if os.path.isdir(s) else shutil.copy2(s, d)
    for f in os.listdir('pruebas'):
        if not f.endswith('.html'): continue
        p = os.path.join('pruebas', f); s = open(p, encoding='utf-8').read()
        s = re.sub(r'<meta name="robots"[^>]*>', '', s)
        s = s.replace('<head>', '<head>\n<meta name="robots" content="noindex,nofollow">', 1)
        s = s.replace('"/es-1000ton-web/', '"/pruebas/').replace('"/favicon', '"/pruebas/favicon').replace('"/img/', '"/pruebas/img/').replace('href="/"', 'href="/pruebas/"').replace('href="/mapa.html"', 'href="/pruebas/mapa.html"')
        s = s.replace("im.src='tiles/'", "im.src='../tiles/'")
        s = re.sub(r'(<body[^>]*>)', r'\1' + BANNER, s, count=1)
        open(p, 'w', encoding='utf-8').write(s)
    sh('git', 'add', '-A', 'pruebas')
    rev = git_out('rev-parse', '--short', 'dev').strip()
    sh('git', 'commit', '-q', '-m', f'Web de pruebas: dev@{rev}')
    sh('git', 'checkout', '-q', 'dev'); print('Listo: haz push de main y dev.')
def publicar():
    need_clean(); sh('git', 'checkout', '-q', 'main')
    keep = NO_COPIAR - {'robots.txt', 'sitemap.xml', 'README.md', 'scripts', '_redirects', 'googlebcdf19473350e3b6.html'}
    tmp = tempfile.mkdtemp(); export_dev(tmp)
    for n in os.listdir('.'):  # borrar lo que ya no exista en dev (salvo lo protegido)
        if n in keep or n in os.listdir(tmp): continue
        shutil.rmtree(n) if os.path.isdir(n) else os.remove(n)
    for n in os.listdir(tmp):
        if n in {'pruebas', '.git'}: continue
        s = os.path.join(tmp, n)
        if os.path.isdir(s): shutil.rmtree(n, ignore_errors=True); shutil.copytree(s, n)
        else: shutil.copy2(s, n)
    sh('git', 'add', '-A')
    rev = git_out('rev-parse', '--short', 'dev').strip()
    sh('git', 'commit', '-q', '-m', f'Publicar en la web oficial: dev@{rev}')
    sh('git', 'checkout', '-q', 'dev'); print('Publicado: haz push de main y dev.')
if __name__ == '__main__':
    {'pruebas': pruebas, 'publicar': publicar}.get(sys.argv[1] if len(sys.argv) > 1 else '', lambda: sys.exit(__doc__))()
