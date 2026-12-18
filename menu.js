/* ES-1000TON · menú común: todo lo de la web a un clic.
   - data-bar en la etiqueta <script> → barra superior en las páginas internas.
   - ESMenu.nav(el) → menús desplegables (portada).
   - ESMenu.hub(el) → tarjetas de acceso con tu progreso (portada).
   - ESMenu.button(el) → solo el botón ☰ (mapa).
   - ESMenu.open() → abre el panel con todo. */
(function(){
const ME=document.currentScript;
const lg=()=>{ const l=(document.documentElement.getAttribute('data-ui')||document.documentElement.lang||'es').slice(0,2); return ['es','en','fr'].includes(l)?l:'es'; };
const L=s=>{ const a=String(s).split('|'); return a[{es:0,en:1,fr:2}[lg()]]||a[0]; };
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const J=k=>{ try{ return JSON.parse(localStorage.getItem(k)||'null'); }catch(e){ return null; } };
const page=(location.pathname.split('/').pop()||'index.html');
const onIndex=page===''||page==='index.html';
const H=h=>h.startsWith('#')?(onIndex?h:'index.html'+h):h;

/* progreso guardado por cada herramienta */
const P={
 map:()=>{ const f=J('es1000ton-map-found'); return f&&f.length?L(`${f.length.toLocaleString('es-ES')} encontrados|${f.length.toLocaleString('en-US')} found|${f.length.toLocaleString('fr-FR')} trouvés`):''; },
 g100:()=>{ const s=J('es1000ton-sum'); return s&&s.g100!=null?s.g100+'%':''; },
 sf:()=>{ const o=J('es1000ton-sf')||{}; const n=Object.keys(o).filter(k=>/:\d+$/.test(k)&&o[k]).length; return n?`${n}/77 `+L('misiones|missions|missions'):''; },
 pr:()=>{ const o=J('es1000ton-props')||{}; const n=Object.keys(o.g||{}).length; return n?`${n}/21 `+L('garajes|garages|garages'):''; },
 ms:()=>{ const o=J('es1000ton-missions')||{}; const n=Object.keys(o.m||{}).length; return n?`${n}/93 `+L('misiones|missions|missions'):''; },
 act:()=>{ const o=J('es1000ton-100')||{}; const ks=['races','rchal','drones','stunts','range','hoops','pool','mgolf','vgames','bret','medit']; const n=ks.filter(k=>+o[k]>0).length; return n?`${n}/11 `+L('empezadas|started|commencées'):''; },
 'g-cheats':()=>{ const o=J('es1000ton-cheats')||{}; const n=Object.keys(o.u||{}).length; return n?`${n}/61 `+L('trucos|cheats|codes'):''; },
 tr:()=>{ const o=J('es1000ton-trophies')||{}; let n=Object.keys(o.t||{}).length; if(n>=54) n=55; return n?`${n}/55 🏆`:''; }
};

const GROUPS=[
 {k:'play', ico:'🎮', n:'Para jugar|To play|Pour jouer', d:'Herramientas que guardan tu progreso|Tools that save your progress|Des outils qui enregistrent votre progression', items:[
  {id:'map', ico:'🗺', n:'Mapa interactivo|Interactive map|Carte interactive', d:'8.267 ubicaciones de Leonida|8,267 locations in Leonida|8 267 lieux de Leonida', href:'mapa.html', hot:1},
  {id:'g100', ico:'💯', n:'Guía 100%|100% guide|Guide 100 %', d:'Los 35 requisitos del 100%|The 35 requirements for 100%|Les 35 conditions du 100 %', href:'guia-100.html'},
  {id:'tr', ico:'🏆', n:'Trofeos y logros|Trophies & achievements|Trophées et succès', d:'Los 55 y la ruta al platino|All 55 and the road to Platinum|Les 55 et la route du platine', href:'trofeos.html'},
  {id:'sf', ico:'🎭', n:'Extraños y locos|Strangers & Freaks|Étrangers et fêlés', d:'31 tramas y misiones secundarias|31 strands and side missions|31 séries et missions secondaires', href:'extranos.html'},
  {id:'act', ico:'🏁', n:'Actividades|Activities|Activités', d:'Carreras, tiro, drones, caza y más|Races, shooting, drones, hunting and more|Courses, tir, drones, chasse et plus', href:'actividades.html'},
  {id:'pr', ico:'🏠', n:'Propiedades y garajes|Properties & garages|Propriétés et garages', d:'21 garajes y 5 casas seguras|21 garages and 5 safehouses|21 garages et 5 planques', href:'propiedades.html'}
 ]},
 {k:'guides', ico:'📖', n:'Guías|Guides|Guides', d:'Para entender el juego|To understand the game|Pour comprendre le jeu', items:[
  {id:'ms', ico:'🚩', n:'Misiones de la historia|Story missions|Missions de l\'histoire', d:'Las 93, por capítulos y sin spoilers|All 93, by chapter, spoiler-free|Les 93, par chapitre, sans spoilers', href:'misiones.html'},
  {id:'g-collect', ico:'⭐', n:'Coleccionables|Collectibles|Objets à collectionner', d:'Qué hay y cuántos son|What there is and how many|Quoi et combien', href:'#g-collect'},
  {id:'g-cheats', ico:'⌨️', n:'Trucos|Cheats|Codes de triche', d:'Los 61 códigos para PS5 y Xbox|All 61 codes for PS5 and Xbox|Les 61 codes pour PS5 et Xbox', href:'trucos.html'},
  {id:'g-map', ico:'🧭', n:'Regiones de Leonida|Leonida\'s regions|Régions de Leonida', d:'Las 6 zonas, de sur a norte|The 6 regions, south to north|Les 6 zones, du sud au nord', href:'#g-map'},
  {id:'g-story', ico:'📕', n:'Historia y final|Story and ending|Histoire et fin', d:'⚠ Con spoilers|⚠ Spoilers|⚠ Spoilers', href:'#guias'}
 ]},
 {k:'db', ico:'🗂', n:'Base de datos|Database|Base de données', d:'Fichas con imágenes|Cards with pictures|Fiches illustrées', items:[
  {id:'arm', ico:'🔫', n:'Armas|Weapons|Armes', d:'211 armas con estadísticas|211 weapons with stats|211 armes avec statistiques', href:'armas.html'},
  {id:'gal-vehiculos', ico:'🚗', n:'Vehículos|Vehicles|Véhicules', d:'Coches, motos, barcos y aviones|Cars, bikes, boats and aircraft|Voitures, motos, bateaux, avions', href:'vehiculos.html'},
  {id:'gal-personajes', ico:'🧑', n:'Personajes|Characters|Personnages', d:'Jason, Lucia y compañía|Jason, Lucia and co.|Jason, Lucia et cie', href:'index.html?s=personajes'},
  {id:'gal-animales', ico:'🐊', n:'Animales|Wildlife|Animaux', d:'La fauna de Leonida|Leonida\'s wildlife|La faune de Leonida', href:'animales.html'},
  {id:'w-radio', ico:'📻', n:'Radio|Radio|Radio', d:'Emisoras y lista de Spotify|Stations and Spotify playlist|Stations et playlist Spotify', href:'#w-radio'}
 ]},
 {k:'leo', ico:'🌴', n:'Leonida y comunidad|Leonida & community|Leonida et communauté', d:'Noticias, vídeos y más|News, videos and more|Actus, vidéos et plus', items:[
  {id:'news', ico:'📰', n:'Novedades|News|Actualités', d:'Lo último de GTA VI|The latest on GTA VI|Les dernières infos', href:'#lanzamiento'},
  {id:'trailers', ico:'🎬', n:'Tráilers|Trailers|Bandes-annonces', d:'Los vídeos oficiales|The official videos|Les vidéos officielles', href:'#trailers'},
  {id:'leonida', ico:'🏙', n:'Viaje por Leonida|Leonida tour|Voyage à Leonida', d:'De Vice City a Mount Kalaga|From Vice City to Mount Kalaga|De Vice City au mont Kalaga', href:'#leonida'},
  {id:'test', ico:'🎲', n:'¿Qué personaje eres?|Which character are you?|Quel personnage êtes-vous ?', d:'Test de 1 minuto|1-minute quiz|Quiz d\'une minute', href:'#test'},
  {id:'faq', ico:'❓', n:'Preguntas frecuentes|FAQ|Questions fréquentes', d:'Precio, tamaño, PC, online…|Price, size, PC, online…|Prix, taille, PC, en ligne…', href:'#faq'},
  {id:'rank', ico:'🏆', n:'Ranking de la comunidad|Community leaderboard|Classement de la communauté', d:'Top 10 y cómo ganar puntos|Top 10 and how to earn points|Top 10 et comment gagner des points', href:'#ranking'},
  {id:'comm', ico:'💬', n:'Comunidad|Community|Communauté', d:'Discord, redes y quién soy|Discord, socials and about me|Discord, réseaux et qui suis-je', href:'#comunidad'}
 ]}
];
const T={legal:'Aviso legal y privacidad|Legal notice & privacy|Mentions légales et confidentialité',credits:'Créditos|Credits|Crédits',menu:'Todo ES-1000TON|All of ES-1000TON|Tout ES-1000TON', close:'Cerrar|Close|Fermer', home:'Inicio|Home|Accueil', map:'🗺 Mapa|🗺 Map|🗺 Carte', search:'Buscar en la web…|Search the site…|Rechercher sur le site…', none:'Nada con ese nombre.|Nothing by that name.|Rien à ce nom.'};
const cur=it=>!it.href.startsWith('#')&&(it.href===page||(it.href.includes('?s=')&&onIndex&&it.href.endsWith('?s='+new URLSearchParams(location.search).get('s'))));

/* estilos */
const css=`
.esm-bar{position:sticky;top:0;z-index:40;display:flex;align-items:center;gap:10px;padding:10px max(14px,calc((100% - 1100px)/2));background:rgba(5,5,7,.82);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border-bottom:1px solid rgba(255,255,255,.08);font-family:Inter,system-ui,sans-serif}
.esm-brand span{line-height:1.1}.esm-brand small{display:block;font-size:8.5px;letter-spacing:.26em;color:#ff7ab0;font-weight:700;margin-top:2px}
.esm-brand{display:flex;align-items:center;gap:8px;color:#fff;text-decoration:none;font-weight:800;letter-spacing:.02em;font-size:14px;margin-right:auto}
.esm-brand img{width:28px;height:28px;border-radius:8px}
.esm-quick{display:flex;gap:4px;overflow:hidden;min-width:0;flex:0 1 auto}.esm-quick>a{flex:none}.esm-brand span{white-space:nowrap}.esm-quick::-webkit-scrollbar{display:none}
.esm-quick a{white-space:nowrap;color:#aab3c0;text-decoration:none;font-size:13px;padding:7px 11px;border-radius:999px}
.esm-quick a:hover{color:#fff;background:rgba(255,255,255,.07)}.esm-quick a[aria-current]{color:#fff;background:rgba(255,255,255,.1)}
.esm-auth{display:inline-flex;align-items:center;gap:6px;white-space:nowrap}
.esm-login{display:inline-flex;align-items:center;gap:6px;background:none;border:0;color:#eef0f4;font:600 13.5px Inter,system-ui,sans-serif;padding:8px 6px;cursor:pointer}
.esm-login svg{width:18px;height:18px;fill:currentColor}.esm-login:hover span{text-decoration:underline}
.esm-signup{background:#fff;color:#0a0a0f;border:0;border-radius:999px;font:700 13px Inter,system-ui,sans-serif;padding:9px 15px;cursor:pointer}
.esm-signup:hover{background:#ffe1ee}
.esm-av{display:inline-flex;align-items:center;gap:6px;background:none;border:0;cursor:pointer;padding:2px;color:#eef0f4;font:700 12.5px Inter,system-ui,sans-serif}
.esm-ini{--p:0;width:36px;height:36px;border-radius:50%;display:grid;place-items:center;background:conic-gradient(#ff3d8b 0,#ff9a3d calc(var(--p)*1%),rgba(255,255,255,.14) 0)}
.esm-ini b{display:grid;place-items:center;width:30px;height:30px;border-radius:50%;background:linear-gradient(135deg,#2a1b3d,#14101c);font-size:14px}
.esm-hd .esm-auth,.esm-hd .esm-av{margin-left:auto}
@media (max-width:640px){ .esm-login span,.esm-signup,.esm-pc{display:none} .esm-login{padding:6px;border:1px solid rgba(255,255,255,.16);border-radius:50%;width:36px;height:36px;justify-content:center} }
.esm-btn{display:inline-flex;align-items:center;gap:7px;font:700 13px Inter,system-ui,sans-serif;padding:8px 13px;border-radius:999px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.05);color:#fff;cursor:pointer;white-space:nowrap}
.esm-btn:hover{background:rgba(255,255,255,.1)}
.esm-map{background:linear-gradient(90deg,#ff3d8b,#ff9a3d);border:0;color:#1a0710;text-decoration:none}
body .mini{top:var(--esm-h,0px)}
@media (max-width:760px){.esm-quick{display:none}.esm-brand span{display:none}}
.esm-ov{position:fixed;inset:0;z-index:1000;background:rgba(3,3,6,.72);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);display:none;overflow-y:auto;font-family:Inter,system-ui,sans-serif;color:#fff}
.esm-ov.on{display:block}
.esm-pan{max-width:1160px;margin:0 auto;padding:22px 18px 40px}
.esm-hd{display:flex;align-items:center;gap:12px;margin-bottom:16px}
.esm-hd b{font-size:20px;margin-right:auto}
.esm-q{width:100%;padding:12px 16px;border-radius:14px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.05);color:#fff;font:15px Inter,system-ui,sans-serif;margin-bottom:18px}
.esm-gs{display:grid;grid-template-columns:repeat(4,1fr);gap:14px}
@media (max-width:1000px){.esm-gs{grid-template-columns:repeat(2,1fr)}}
@media (max-width:560px){.esm-gs{grid-template-columns:1fr}}
.esm-g{border:1px solid rgba(255,255,255,.1);border-radius:20px;padding:14px;background:rgba(255,255,255,.025)}
.esm-g h3{margin:2px 4px 10px;font-size:13px;letter-spacing:.14em;text-transform:uppercase;color:#ff9ac4}
.esm-i{display:flex;gap:10px;align-items:flex-start;padding:9px 10px;border-radius:12px;color:#fff;text-decoration:none}
.esm-i:hover,.esm-i:focus-visible{background:rgba(255,255,255,.07);outline:none}
.esm-i[aria-current]{background:rgba(255,61,139,.12)}
.esm-i .e{font-size:19px;line-height:1.2;width:24px;text-align:center;flex:none}
.esm-i b{display:block;font-size:14.5px;font-weight:650}
.esm-i small{display:block;color:#98a1ae;font-size:12.5px;margin-top:1px}
.esm-i em{display:inline-block;font-style:normal;font-size:11.5px;font-weight:700;color:#86efac;background:rgba(74,222,128,.12);border-radius:999px;padding:1px 8px;margin-top:4px}
.esm-hub{display:grid;grid-template-columns:repeat(4,1fr);gap:14px}
@media (max-width:1000px){.esm-hub{grid-template-columns:repeat(2,1fr)}}
@media (max-width:560px){.esm-hub{grid-template-columns:1fr}}
.esm-hub .esm-g{background:rgba(10,8,14,.55);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}
.esm-hub .esm-g p{margin:-6px 4px 8px;color:#98a1ae;font-size:12.5px}
.esm-hub .hot{background:linear-gradient(90deg,rgba(255,61,139,.18),rgba(255,154,61,.12));border:1px solid rgba(255,154,61,.3)}
.esm-dd{position:relative}
.esm-dd>button{font:inherit;font-size:13px;color:var(--muted,#aab3c0);background:none;border:0;padding:8px 12px;border-radius:999px;cursor:pointer;white-space:nowrap}
.esm-dd>button:hover,.esm-dd.on>button{color:#fff;background:rgba(255,255,255,.08)}
.esm-dd .esm-g{position:absolute;top:calc(100% + 10px);left:50%;transform:translateX(-50%);width:320px;display:none;background:rgba(12,10,16,.97);box-shadow:0 24px 60px -20px rgba(0,0,0,.8);z-index:50}
.esm-dd.on .esm-g{display:block}
`;
const st=document.createElement('style'); st.textContent=css; document.head.appendChild(st);

const item=it=>{ const p=P[it.id]?P[it.id]():''; return `<a class="esm-i${it.hot?' hot':''}" href="${H(it.href)}"${cur(it)?' aria-current="page"':''} data-esm="${it.id}" data-s="${esc((it.n+'|'+it.d).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,''))}"><span class="e">${it.ico}</span><span><b>${esc(L(it.n))}</b><small>${esc(L(it.d))}</small>${p?`<em>${esc(p)}</em>`:''}</span></a>`; };
const group=(g,desc)=>`<section class="esm-g"><h3>${g.ico} ${esc(L(g.n))}</h3>${desc?`<p>${esc(L(g.d))}</p>`:''}${g.items.map(item).join('')}</section>`;

/* panel */
let ov;
function build(){
  ov=document.createElement('div'); ov.className='esm-ov'; ov.setAttribute('role','dialog'); ov.setAttribute('aria-modal','true');
  ov.addEventListener('click',e=>{ if(e.target===ov||e.target.closest('[data-esm-close]')) close(); else if(e.target.closest('.esm-i')) close(); });
  document.body.appendChild(ov);
}
function fill(){
  ov.innerHTML=`<div class="esm-pan"><div class="esm-hd"><b>${esc(L(T.menu))}</b>${accHTML()}<button class="esm-btn" data-esm-close>✕ ${esc(L(T.close))}</button></div><input class="esm-q" type="search" placeholder="${esc(L(T.search))}" aria-label="${esc(L(T.search))}"><div class="esm-gs">${GROUPS.map(g=>group(g)).join('')}</div><p style="margin:22px 4px 0;font-size:13px;color:#98a1ae"><a style="color:#c9d3df" href="legal.html">${esc(L(T.legal))}</a> · <a style="color:#c9d3df" href="creditos.html">${esc(L(T.credits))}</a></p></div>`;
  const q=ov.querySelector('.esm-q');
  q.oninput=()=>{ const v=q.value.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
    ov.querySelectorAll('.esm-i').forEach(a=>{ a.style.display=!v||a.dataset.s.includes(v)?'':'none'; });
    ov.querySelectorAll('.esm-g').forEach(s=>{ s.style.display=[...s.querySelectorAll('.esm-i')].some(a=>a.style.display!=='none')?'':'none'; }); };
}
function open(){ if(!ov) build(); fill(); ov.classList.add('on'); document.documentElement.style.overflow='hidden'; setTimeout(()=>{ const q=ov.querySelector('.esm-q'); if(q&&matchMedia('(pointer:fine)').matches) q.focus(); },30); }
function close(){ if(!ov) return; ov.classList.remove('on'); document.documentElement.style.overflow=''; }
document.addEventListener('keydown',e=>{ if(e.key==='Escape'){ close(); document.querySelectorAll('.esm-dd.on').forEach(d=>d.classList.remove('on')); } });

const accHTML=()=>{ const S=window.ES1000Sync, ttl=esc(L('Mi cuenta y progreso|My account & progress|Mon compte et progression'));
  if(S&&S.signedIn){ const p=S.progress?Math.round(S.progress().total):0, ini=esc(((S.email||'?')[0]||'?').toUpperCase());
    return `<button class="esm-av" data-esm-acc title="${ttl} · ${esc(S.email)}" aria-label="${ttl}"><span class="esm-ini" style="--p:${p}"><b>${ini}</b></span><span class="esm-pc">${p}%</span></button>`; }
  return `<span class="esm-auth"><button class="esm-login" data-esm-acc="in"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zm0 2c-4.4 0-8 2.2-8 5v2h16v-2c0-2.8-3.6-5-8-5z"/></svg><span>${esc(L('Iniciar sesión|Sign in|Connexion'))}</span></button><button class="esm-signup" data-esm-acc="up">${esc(L('Registrarse|Sign up|S\'inscrire'))}</button></span>`; };
document.addEventListener('click',e=>{ const ab=e.target.closest('[data-esm-acc]'); if(ab){ e.preventDefault(); close(); const md=ab.dataset.esmAcc||undefined; const go=()=>window.ES1000Sync&&ES1000Sync.openAccount&&ES1000Sync.openAccount(md); if(window.ES1000Sync&&ES1000Sync.openAccount) go(); else { const s=document.createElement('script'); s.src='sync.js?v=20261210i'; s.onload=go; document.head.appendChild(s); } } });
const btnHTML=()=>`<button class="esm-btn" data-esm-open aria-label="${esc(L(T.menu))}">☰ <span>${esc(L(T.menu))}</span></button>`;
document.addEventListener('click',e=>{ if(e.target.closest('[data-esm-open]')){ e.preventDefault(); open(); } });

/* barra para páginas internas */

/* títulos de pestaña traducidos */
const TT={
 'mapa.html':['GTA 6 interactive map: 8,200+ Leonida locations','Carte interactive de GTA 6 : plus de 8 200 lieux de Leonida'],
 'guia-100.html':['GTA 6 100% guide: interactive checklist of all 35 requirements','Guide GTA 6 à 100 % : liste interactive des 35 conditions'],
 'trofeos.html':['GTA 6 trophies and achievements: full list, guide and platinum','Trophées et succès de GTA 6 : liste complète, guide et platine'],
 'misiones.html':['GTA 6 missions: full story mission list by chapter','Missions de GTA 6 : liste complète de l’histoire par chapitre'],
 'extranos.html':['GTA 6 Strangers & Freaks: every side mission with checklist','Inconnus et détraqués de GTA 6 : toutes les missions secondaires'],
 'actividades.html':['GTA 6 activities: full list, what counts for 100% and where','Activités de GTA 6 : liste complète, 100 % et emplacements'],
 'propiedades.html':['GTA 6 properties and garages: full list, prices and safehouses','Propriétés et garages de GTA 6 : liste complète, prix et planques'],
 'trucos.html':['GTA 6 cheats for PS5 and Xbox: all 61 codes and how to unlock them','Codes de triche GTA 6 pour PS5 et Xbox : les 61 codes'],
 'armas.html':['GTA 6 weapons: list with images and stats','Armes de GTA 6 : liste avec images et statistiques'],
 'vehiculos.html':['GTA 6 vehicles: cars, bikes, boats, helicopters and planes','Véhicules de GTA 6 : voitures, motos, bateaux, hélicoptères et avions'],
 'animales.html':['GTA 6 wildlife: hunting, fishing and Leonida animals','Animaux de GTA 6 : chasse, pêche et faune de Leonida'],
 'creditos.html':['Credits','Crédits'],
 'legal.html':['Legal notice, privacy and rules','Mentions légales, confidentialité et règles']
};
const PG=(location.pathname.split('/').pop()||'index.html');
const T0=document.title;
function setTitle(){ const t=TT[PG]; if(!t) return; const l=lg(); document.title=l==='es'?T0:t[l==='en'?0:1]+' | GTAESTON · ES-1000TON'; }
let bar;
function fitQuick(){ const q=bar&&bar.querySelector('.esm-quick'); if(!q) return; const a=[...q.children]; a.forEach(x=>x.style.display=''); const r=q.getBoundingClientRect().right+1; for(let k=a.length-1;k>=0;k--){ if(a[k].getBoundingClientRect().right>r) a[k].style.display='none'; } }
addEventListener('resize',()=>fitQuick());
function renderBar(){
  if(!bar) return;
  const quick=GROUPS[0].items.concat([GROUPS[1].items[0],GROUPS[2].items[0]]);
  bar.innerHTML=`<a class="esm-brand" href="./"><img src="img/logo.webp" alt=""><span>ES-1000TON<small>GTAESTON</small></span></a><nav class="esm-quick" aria-label="${esc(L(T.menu))}">${quick.filter(i=>i.id!=='map').map(i=>`<a href="${i.href}"${cur(i)?' aria-current="page"':''}>${i.ico} ${esc(L(i.n))}</a>`).join('')}</nav>${btnHTML()}<a class="esm-btn esm-map" href="mapa.html">${esc(L(T.map))}</a>${accHTML()}`;
  fitQuick();
}
if(ME&&ME.hasAttribute('data-bar')){
  bar=document.createElement('header'); bar.className='esm-bar';
  const add=()=>{ document.body.insertBefore(bar,document.body.firstChild); renderBar(); const fix=()=>document.documentElement.style.setProperty('--esm-h',bar.offsetHeight+'px'); fix(); addEventListener('resize',fix); };
  document.body?add():document.addEventListener('DOMContentLoaded',add);
}

/* menús desplegables (portada) */
let navEl;
function renderNav(){
  if(!navEl) return;
  navEl.innerHTML=GROUPS.map(g=>`<div class="esm-dd" data-g="${g.k}"><button aria-expanded="false">${esc(L(g.n).replace(/ y comunidad| & community| et communauté/,''))} ▾</button>${group(g)}</div>`).join('');
  navEl.querySelectorAll('.esm-dd').forEach(d=>{
    const b=d.querySelector('button');
    b.onclick=e=>{ e.stopPropagation(); const on=matchMedia('(hover:hover)').matches?true:!d.classList.contains('on'); navEl.querySelectorAll('.esm-dd').forEach(x=>{ x.classList.remove('on'); x.querySelector('button').setAttribute('aria-expanded','false'); }); if(on){ d.classList.add('on'); b.setAttribute('aria-expanded','true'); } };
    if(matchMedia('(hover:hover)').matches){ d.onmouseenter=()=>{ navEl.querySelectorAll('.esm-dd').forEach(x=>x.classList.toggle('on',x===d)); }; d.onmouseleave=()=>d.classList.remove('on'); }
  });
}
document.addEventListener('click',e=>{ if(navEl&&!e.target.closest('.esm-dd')) navEl.querySelectorAll('.esm-dd.on').forEach(d=>d.classList.remove('on')); if(e.target.closest('.esm-dd .esm-i')) navEl.querySelectorAll('.esm-dd.on').forEach(d=>d.classList.remove('on')); });

/* tarjetas de acceso (portada) */
let hubEl;
function renderHub(){ if(hubEl) hubEl.innerHTML=`<div class="esm-hub">${GROUPS.map(g=>group(g,true)).join('')}</div>`; }

let accEls=[];
function renderAcc(){ accEls.forEach(el=>{ el.innerHTML=accHTML(); }); }
function rerender(){ setTitle(); renderBar(); renderNav(); renderHub(); renderAcc(); if(ov&&ov.classList.contains('on')) fill(); }
new MutationObserver(rerender).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
window.addEventListener('storage',e=>{ if(/^es1000ton-/.test(e.key||'')) rerender(); });
window.addEventListener('pageshow',rerender);
window.addEventListener('es1000ton-account',rerender);
setTimeout(()=>{ if(window.ES1000Sync&&ES1000Sync.on) ES1000Sync.on(()=>{ renderBar(); renderAcc(); }); },0);


/* ---- pestaña lateral: Únete a la comunidad ---- */
const SOC=[
 ['Discord','Servidor ES-1000TON|ES-1000TON server|Serveur ES-1000TON','https://discord.gg/wuSJuvWuUK','#5865F2'],
 ['YouTube','@ES_1000TON','https://www.youtube.com/@ES_1000TON','#FF0033'],
 ['Twitch','es1000ton','https://www.twitch.tv/es1000ton','#9146FF'],
 ['TikTok','@es_1000ton','https://www.tiktok.com/@es_1000ton','#25F4EE'],
 ['Instagram','@miltongmoreno','https://www.instagram.com/miltongmoreno/','#E1306C'],
 ['X','@MiltonGMoreno1','https://x.com/MiltonGMoreno1','#e5e7eb'],
 ['Threads','@miltongmorenog_7','https://www.threads.com/@miltongmorenog_7','#cbd5e1'],
 ['Facebook','Milton G. Moreno','https://www.facebook.com/profile.php?id=100007426594002','#1877F2']];
const socLinks=()=>SOC.map(([n,h,u,c])=>`<a class="es-soc-a" href="${u}" target="_blank" rel="noopener" style="--c:${c}"><i></i><b>${n}</b><span>${esc(L(h))}</span></a>`).join('');
let socTab,socPan;
function socInit(){
  if(page==='mapa.html'||document.getElementById('esSocTab')) return;
  const st=document.createElement('style'); st.textContent=`
  #esSocTab{position:fixed;left:0;top:50%;transform:translateY(-50%);z-index:70;writing-mode:vertical-rl;rotate:180deg;border:0;cursor:pointer;
   padding:14px 6px;border-radius:10px 0 0 10px;background:rgba(20,20,28,.92);border:1px solid rgba(255,255,255,.22);border-left:0;color:#f4f4f5;backdrop-filter:blur(8px);font:600 11.5px/1 Inter,system-ui,sans-serif;letter-spacing:.04em;
   box-shadow:0 6px 20px rgba(0,0,0,.35);opacity:.92;transition:padding .25s,opacity .35s,transform .35s}
  #esSocTab:hover,#esSocTab[aria-expanded="true"]{padding-right:9px;opacity:1}
  #esSocTab.hid{transform:translate(-110%,-50%);opacity:0;pointer-events:none}
  #esSocPan{position:fixed;left:34px;top:50%;transform:translate(-12px,-50%);opacity:0;pointer-events:none;z-index:71;width:250px;max-height:86vh;overflow:auto;
   background:rgba(14,14,20,.96);border:1px solid rgba(255,255,255,.12);border-radius:16px;padding:14px;box-shadow:0 18px 50px rgba(0,0,0,.55);transition:.25s;color:#f4f4f5;font-family:Inter,system-ui,sans-serif}
  #esSocPan.on{opacity:1;transform:translate(0,-50%);pointer-events:auto}
  #esSocPan h4{margin:0 0 4px;font-size:15px}#esSocPan p{margin:0 0 10px;font-size:12.5px;color:#a1a1aa}
  .es-soc-a{display:grid;grid-template-columns:10px auto 1fr;align-items:center;gap:9px;padding:8px 10px;border-radius:10px;color:#f4f4f5;text-decoration:none;font-size:13px}
  .es-soc-a:hover{background:rgba(255,255,255,.07)}.es-soc-a i{width:10px;height:10px;border-radius:50%;background:var(--c)}
  .es-soc-a span{color:#a1a1aa;font-size:11.5px;text-align:right;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .es-tour .es-soc-a{padding:6px 8px}
  @media (max-width:700px){#esSocTab{padding:11px 4px;font-size:10.5px;opacity:.85}#esSocPan{left:26px;width:min(250px,calc(100vw - 40px))}}
  @media print{#esSocTab,#esSocPan{display:none}}`;
  document.head.appendChild(st);
  socTab=document.createElement('button'); socTab.id='esSocTab'; socTab.setAttribute('aria-expanded','false'); socTab.setAttribute('aria-controls','esSocPan');
  socPan=document.createElement('div'); socPan.id='esSocPan'; socPan.setAttribute('role','dialog');
  document.body.append(socTab,socPan); socRender();
  let st0; addEventListener('scroll',()=>{ if(socPan.classList.contains('on')) return; socTab.classList.add('hid'); clearTimeout(st0); st0=setTimeout(()=>socTab.classList.remove('hid'),700); },{passive:true});
  socTab.onclick=e=>{ e.stopPropagation(); const on=!socPan.classList.contains('on'); socPan.classList.toggle('on',on); socTab.setAttribute('aria-expanded',on); };
  document.addEventListener('click',e=>{ if(socPan.classList.contains('on')&&!e.target.closest('#esSocPan')){ socPan.classList.remove('on'); socTab.setAttribute('aria-expanded','false'); } });
  document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&socPan.classList.contains('on')){ socPan.classList.remove('on'); socTab.setAttribute('aria-expanded','false'); socTab.focus(); } });
}
function socRender(){ if(!socTab) return; socTab.textContent=L('📣 Únete a la comunidad|📣 Join the community|📣 Rejoins la communauté');
  socPan.innerHTML=`<h4>${esc(L('Únete a la comunidad|Join the community|Rejoins la communauté'))}</h4><p>${esc(L('Síguenos y comparte tus partidas con nosotros.|Follow us and share your games with us.|Suis-nous et partage tes parties avec nous.'))}</p>${socLinks()}`; }
if(document.body) socInit(); else document.addEventListener('DOMContentLoaded',socInit);
new MutationObserver(socRender).observe(document.documentElement,{attributes:true,attributeFilter:['lang','data-ui']});

window.ESMenu={GROUPS,open,close,socLinks,
  nav(el){ navEl=el; renderNav(); },
  hub(el){ hubEl=el; renderHub(); },
  button(el,label){ const s=document.createElement('span'); s.innerHTML=`<button class="esm-btn" data-esm-open aria-label="${esc(L(T.menu))}" title="${esc(L(T.menu))}">☰${label?' <span>'+esc(L(T.menu))+'</span>':''}</button>`; el.appendChild(s.firstChild); },
  account(el){ const s=document.createElement('span'); s.style.display='contents'; el.appendChild(s); accEls.push(s); renderAcc(); },
  refresh:rerender};
setTitle();
})();
