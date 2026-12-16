#!/usr/bin/env python3
"""Pasa la web de github.io/es-1000ton-web a un dominio propio.  Uso: python3 scripts/dominio.py gtaeston.com"""
import os, re, subprocess, sys
d = sys.argv[1].strip().lower().removeprefix('https://').removeprefix('http://').strip('/')
os.chdir(subprocess.check_output(['git', 'rev-parse', '--show-toplevel'], text=True).strip())
OLD = 'https://contactoes1000ton-web.github.io/es-1000ton-web'
n = 0
for root, dirs, files in os.walk('.'):
    if root.startswith(('./.git', './pruebas', './tiles', './img')): continue
    for f in files:
        if not f.endswith(('.html', '.js', '.xml', '.txt', '.json', 'README.md')): continue
        p = os.path.join(root, f); s = open(p, encoding='utf-8').read(); o = s
        s = s.replace(OLD, 'https://' + d)
        if f == '404.html': s = s.replace('"/es-1000ton-web/', '"/')
        if s != o: open(p, 'w', encoding='utf-8').write(s); n += 1
open('CNAME', 'w').write(d + '\n')
p = 'scripts/pruebas.py'; s = open(p).read()
s = s.replace("s = s.replace('/es-1000ton-web/', '/es-1000ton-web/pruebas/')",
              "s = s.replace('\"/es-1000ton-web/', '\"/pruebas/').replace('\"/favicon', '\"/pruebas/favicon').replace('\"/img/', '\"/pruebas/img/').replace('href=\"/\"', 'href=\"/pruebas/\"').replace('href=\"/mapa.html\"', 'href=\"/pruebas/mapa.html\"')")
s = s.replace("'CNAME', ", "'CNAME', ")
open(p, 'w').write(s)
print(f'{n} archivos cambiados · CNAME = {d}')
