/* ES-1000TON · capturas de progreso compartidas por las guías.
   Privadas por defecto (navegador o cuenta). El usuario puede ofrecerlas a ES-1000TON;
   los admins aprueban una por sección y se muestra a todos con la firma del autor. */
(()=>{
  const SHK='es1000ton-shots', MAXSH=4;
  const TX={
    add:'Añadir imagen|Add image|Ajouter une image', addHint:'La revisa un administrador antes de publicarse|An admin reviews it before it is published|Un administrateur la vérifie avant publication', max:'Máximo 4 capturas por apartado|Up to 4 screenshots per item|4 captures maximum par élément',
    ok:'📷 Captura guardada|📷 Screenshot saved|📷 Capture enregistrée', cloud:'☁ en tu cuenta|☁ in your account|☁ sur votre compte', local:'guardada en este navegador|saved in this browser|enregistrée dans ce navigateur',
    bad:'No se pudo leer la imagen|Could not read the image|Image illisible', del:'Borrar|Delete|Supprimer', delQ:'¿Borrar esta captura?|Delete this screenshot?|Supprimer cette capture ?',
    gone:'Esta captura está en tu cuenta: entra para verla.|This screenshot is in your account: sign in to see it.|Cette capture est sur votre compte : connectez-vous pour la voir.',
    upT:'Guardar captura|Save screenshot|Enregistrer la capture',
    offer:'Es una captura mía del juego, sin datos personales de otras personas, y la ofrezco a ES-1000TON para ilustrar este apartado con mi apodo. Un administrador la revisa antes de publicarla y puedo pedir que la retiren cuando quiera.|It is my own in-game screenshot, with no personal data of other people, and I offer it to ES-1000TON to illustrate this section with my nickname. An admin reviews it before it is published and I can ask for it to be removed at any time.|C\'est ma propre capture du jeu, sans données personnelles d\'autres personnes, et je la propose à ES-1000TON pour illustrer cette partie avec mon pseudo. Un administrateur la vérifie avant publication et je peux demander son retrait à tout moment.',
    nick:'Tu firma (apodo)|Your name (nickname)|Votre signature (pseudo)', need:'Para ofrecerla tienes que entrar con tu cuenta (☁ Sincronizar).|To offer it you need to sign in (☁ Sync).|Pour la proposer, connectez-vous (☁ Synchroniser).',
    priv:'Si no la ofreces, es privada: solo la ves tú.|If you do not offer it, it is private: only you can see it.|Si vous ne la proposez pas, elle reste privée : vous seul la voyez.',
    save:'Guardar|Save|Enregistrer', cancel:'Cancelar|Cancel|Annuler', close:'Cerrar|Close|Fermer',
    offerOk:'⭐ ¡Gracias! La revisaremos para la web|⭐ Thanks! We will review it for the site|⭐ Merci ! Nous l\'examinerons pour le site', offerErr:'No se pudo enviar a ES-1000TON; queda guardada para ti.|Could not send to ES-1000TON; it is saved for you.|Envoi à ES-1000TON impossible ; elle reste enregistrée pour vous.',
    by:'Captura de|Screenshot by|Capture de',
    admH:'🛡 Capturas ofrecidas por los usuarios|🛡 Screenshots offered by users|🛡 Captures proposées par les utilisateurs',
    admX:'Aprueba una para que aparezca en su apartado de esta página. Se muestra la aprobada más reciente de cada apartado.|Approve one to show it in its part of this page. The latest approved one per item is shown.|Approuvez-en une pour l\'afficher dans sa partie de cette page. La plus récente approuvée par élément est affichée.',
    admNone:'No hay capturas ofrecidas todavía.|No screenshots offered yet.|Aucune capture proposée pour l\'instant.',
    approve:'✓ Usar en la web|✓ Use on site|✓ Utiliser sur le site', reject:'✕ Rechazar|✕ Reject|✕ Refuser', dl:'⤓ Descargar|⤓ Download|⤓ Télécharger',
    pending:'Pendiente|Pending|En attente', approved:'Aprobada|Approved|Approuvée', rejected:'Rechazada|Rejected|Refusée', err:'No se pudo guardar el cambio|Could not save the change|Modification impossible'
  };
  const CSS=`
  .shots{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}.shots:empty{display:none}
  .shots button{width:86px;height:54px;border-radius:9px;border:1px solid rgba(255,255,255,.16);padding:0;overflow:hidden;background:#15151b;cursor:zoom-in;position:relative}
  .shots img{width:100%;height:100%;object-fit:cover;display:block}
  .shots .cl{position:absolute;right:3px;bottom:3px;font-size:10px;background:rgba(0,0,0,.65);border-radius:5px;padding:0 3px}
  .shots .of{position:absolute;left:3px;top:3px;font-size:10px;background:rgba(0,0,0,.65);border-radius:5px;padding:0 3px}
  .shotb{display:inline-flex;align-items:center;gap:6px;white-space:nowrap;font:600 13px Inter,system-ui,sans-serif;line-height:1;padding:6px 11px;border-radius:9px;border:1px solid rgba(255,255,255,.16);background:transparent;color:#fff;cursor:pointer}
  .cover{margin:10px 0 2px;border-radius:12px;overflow:hidden;border:1px solid rgba(255,255,255,.1);max-width:380px;cursor:zoom-in;background:#111}
  .cover img{display:block;width:100%;height:auto;max-height:220px;object-fit:cover}
  .cover figcaption{font-size:12px;color:#9aa3b2;padding:6px 10px}
  .esd{border:1px solid rgba(255,255,255,.16);border-radius:18px;background:#0e0e13;color:#eef0f4;padding:22px;max-width:min(560px,94vw)}
  .esd::backdrop{background:rgba(0,0,0,.7)}
  .esd.big{max-width:min(1100px,96vw)}
  .esd img{display:block;max-width:100%;max-height:70vh;margin:0 auto;border-radius:10px}
  .esd label{display:flex;gap:8px;align-items:flex-start;font-size:14px;color:#c9d3df;margin:10px 0 8px}
  .esd input[type=text]{width:100%;padding:9px 12px;border-radius:10px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.04);color:#fff;font:inherit}
  .esd .acts{display:flex;gap:8px;justify-content:flex-end;margin-top:12px;flex-wrap:wrap}
  .esd .b{padding:8px 13px;border-radius:999px;border:1px solid rgba(255,255,255,.16);background:transparent;color:#dfe5ee;font:600 13px Inter,system-ui,sans-serif;cursor:pointer}
  .esd .b.p{background:linear-gradient(90deg,#ff3d8b,#ff9a3d);color:#1a0710;border-color:transparent}
  .esd p{color:#9aa3b2;font-size:13px;margin:8px 0 0}
  .adm{margin-top:40px}
  .adm .row{display:grid;grid-template-columns:150px 1fr auto;gap:12px;align-items:center;padding:10px;border:1px solid rgba(255,255,255,.1);border-radius:14px;margin-bottom:8px;background:rgba(255,255,255,.02)}
  .adm .row img{width:150px;height:90px;object-fit:cover;border-radius:8px;cursor:zoom-in;background:#111}
  .adm .row .bb{display:flex;gap:6px;flex-wrap:wrap}
  .adm .row .bb button{padding:7px 12px;border-radius:999px;border:1px solid rgba(255,255,255,.16);background:transparent;color:#dfe5ee;font:600 12.5px Inter,system-ui,sans-serif;cursor:pointer}
  .adm .row .bb button.p{background:linear-gradient(90deg,#ff3d8b,#ff9a3d);color:#1a0710;border-color:transparent}
  .adm .st{font-size:11px;font-weight:700;padding:2px 8px;border-radius:999px;background:rgba(255,255,255,.08)}
  .adm .st.approved{background:rgba(74,222,128,.15);color:#86efac}.adm .st.rejected{background:rgba(248,113,113,.15);color:#fca5a5}
  @media (max-width:640px){.adm .row{grid-template-columns:1fr}.adm .row img{width:100%;height:auto}}`;
  let cfg={L:s=>String(s).split('|')[0],loc:()=>'es-ES',toast:()=>{},name:id=>id,own:()=>true,refresh:()=>{}};
  const t=k=>cfg.L(TX[k]);
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const S=()=>window.ES1000Sync;
  let SH=[]; const load=()=>{ try{ SH=JSON.parse(localStorage.getItem(SHK)||'[]')||[]; }catch(e){ SH=[]; } }; load();
  const save=()=>{ try{ localStorage.setItem(SHK,JSON.stringify(SH)); }catch(e){} if(S()) S().touch(); };
  let dbp=null; const db=()=>dbp||(dbp=new Promise((ok,ko)=>{ const q=indexedDB.open('es1000ton-shots',1); q.onupgradeneeded=()=>q.result.createObjectStore('img'); q.onsuccess=()=>ok(q.result); q.onerror=()=>ko(q.error); }));
  const idb=(mode,fn)=>db().then(d=>new Promise((ok,ko)=>{ const tx=d.transaction('img',mode); const q=fn(tx.objectStore('img')); tx.oncomplete=()=>ok(q&&q.result); tx.onerror=()=>ko(tx.error); }));
  const put=(id,b)=>idb('readwrite',st=>st.put(b,id)), get=id=>idb('readonly',st=>st.get(id)), del=id=>idb('readwrite',st=>st.delete(id));
  const URLS=new Map(), COVU=new Map(); let COV={};
  async function url(x){
    if(URLS.has(x.id)) return URLS.get(x.id);
    let b=await get(x.id).catch(()=>null);
    if(!b&&x.c&&S()&&S().signedIn){ b=await S().stGet(x.c).catch(()=>null); if(b) put(x.id,b).catch(()=>{}); }
    if(!b) return null; const u=URL.createObjectURL(b); URLS.set(x.id,u); return u;
  }
  /* diálogos */
  let dUp,dView,inp;
  function dom(){
    if(dUp) return;
    const st=document.createElement('style'); st.textContent=CSS; document.head.appendChild(st);
    dUp=document.createElement('dialog'); dUp.className='esd';
    dUp.innerHTML='<h3 style="margin-top:0" data-k="t"></h3><img alt="" data-k="img"><label><input type="checkbox" data-k="off"> <span data-k="offL"></span></label><input type="text" maxlength="30" data-k="nick" hidden><p data-k="hint"></p><div class="acts"><button class="b" data-k="c"></button><button class="b p" data-k="go"></button></div>';
    dView=document.createElement('dialog'); dView.className='esd big';
    dView.innerHTML='<img alt="" data-k="img"><p data-k="info"></p><div class="acts"><button class="b" data-k="del"></button><button class="b p" data-k="close"></button></div>';
    dView.onclick=e=>{ if(e.target===dView) dView.close(); };
    inp=document.createElement('input'); inp.type='file'; inp.accept='image/*'; inp.hidden=true;
    document.body.append(dUp,dView,inp);
  }
  const q=(d,k)=>d.querySelector(`[data-k="${k}"]`);
  function view(u,info,onDel){
    dom(); const im=q(dView,'img'); im.src=u||''; im.hidden=!u; q(dView,'info').textContent=info;
    const bd=q(dView,'del'); bd.textContent=t('del'); bd.hidden=!onDel; bd.onclick=onDel||null;
    const bc=q(dView,'close'); bc.textContent=t('close'); bc.onclick=()=>dView.close(); dView.showModal();
  }
  function compress(file){ return new Promise((ok,ko)=>{ const img=new Image(), u=URL.createObjectURL(file); img.onload=()=>{ const k=Math.min(1,1920/Math.max(img.naturalWidth,img.naturalHeight)); const c=document.createElement('canvas'); c.width=Math.round(img.naturalWidth*k); c.height=Math.round(img.naturalHeight*k); c.getContext('2d').drawImage(img,0,0,c.width,c.height); URL.revokeObjectURL(u); const tryQ=qq=>c.toBlob(b=>{ if(!b) return ko(new Error('blob')); if(b.size>2.8e6&&qq>0.5) return tryQ(qq-0.15); ok(b); },'image/webp',qq); tryQ(0.82); }; img.onerror=()=>{ URL.revokeObjectURL(u); ko(new Error('img')); }; img.src=u; }); }
  async function upShot(x,b){
    if(!S()||!S().signedIn||x.c) return !!x.c;
    try{ b=b||await get(x.id); if(!b) return false; x.c=await S().stUp(x.r.replace(/[^a-z0-9_-]/gi,'_')+'/'+x.id+'.webp',b); save(); fill(x.r); return true; }catch(e){ return false; }
  }
  let upBusy=false; async function pending(){ if(upBusy) return; upBusy=true; for(const x of SH.filter(x=>!x.c)) await upShot(x); upBusy=false; }
  function pick(rid){
    dom(); if(SH.filter(x=>x.r===rid).length>=MAXSH) return cfg.toast(t('max'));
    inp.value=''; inp.onchange=async()=>{
      const f=inp.files&&inp.files[0]; if(!f) return;
      let b; try{ b=await compress(f); }catch(err){ return cfg.toast(t('bad')); }
      const si=S()&&S().signedIn, pu=URL.createObjectURL(b);
      q(dUp,'t').textContent=t('upT')+' · '+cfg.name(rid); q(dUp,'img').src=pu; q(dUp,'offL').textContent=t('offer');
      const off=q(dUp,'off'), nk=q(dUp,'nick'); off.checked=false; off.disabled=!si; nk.hidden=true; nk.placeholder=t('nick');
      let v=''; try{ v=(localStorage.getItem('es1000ton-nick')||'').replace(/^"|"$/g,''); }catch(_){} nk.value=v;
      q(dUp,'hint').textContent=(si?'':t('need')+' ')+t('priv');
      off.onchange=()=>{ nk.hidden=!off.checked; if(off.checked) nk.focus(); };
      const bc=q(dUp,'c'), bg=q(dUp,'go'); bc.textContent=t('cancel'); bg.textContent=t('save');
      bc.onclick=()=>{ URL.revokeObjectURL(pu); dUp.close(); };
      bg.onclick=async()=>{
        const offer=off.checked&&si, nick=(nk.value.trim()||'Anónimo').slice(0,30);
        if(offer) try{ localStorage.setItem('es1000ton-nick',JSON.stringify(nick)); }catch(_){}
        URL.revokeObjectURL(pu); dUp.close();
        const x={id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),r:rid,t:Date.now(),c:null};
        await put(x.id,b).catch(()=>{}); SH.push(x); save(); fill(rid);
        const up=await upShot(x,b);
        if(offer&&up){ try{ await S().req('/rest/v1/capturas_web',{method:'POST',headers:{'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify({path:x.c,req:rid,nick})}); x.w=1; save(); fill(rid); cfg.toast(t('offerOk')); }catch(err){ cfg.toast(t('offerErr')); } }
        else cfg.toast(t('ok')+' · '+(up?t('cloud'):t('local')));
      };
      dUp.showModal();
    };
    inp.click();
  }
  async function fill(rid){
    const box=document.querySelector(`.shots[data-r="${rid}"]`); if(!box) return;
    const list=SH.filter(x=>x.r===rid);
    box.innerHTML=list.map(x=>`<button data-sid="${esc(x.id)}" aria-label="📷"><img alt="">${x.c?'<span class="cl">☁</span>':''}${x.w?'<span class="of">⭐</span>':''}</button>`).join('');
    for(const x of list){ const b=box.querySelector(`[data-sid="${x.id}"]`); if(!b) continue;
      b.onclick=async()=>{ const u=await url(x); view(u,cfg.name(x.r)+' · '+new Date(x.t).toLocaleString(cfg.loc())+' · '+(x.c?t('cloud'):t('local'))+(u?'':' — '+t('gone')),async()=>{
        if(!confirm(t('delQ'))) return; SH=SH.filter(y=>y.id!==x.id); save(); del(x.id).catch(()=>{});
        if(x.c&&S()){ S().stDel(x.c); if(x.w) S().req('/rest/v1/capturas_web?path=eq.'+encodeURIComponent(x.c),{method:'DELETE'}).catch(()=>{}); }
        if(URLS.has(x.id)){ URL.revokeObjectURL(URLS.get(x.id)); URLS.delete(x.id); } dView.close(); fill(x.r); }); };
      const u=await url(x); if(u) b.querySelector('img').src=u; else b.querySelector('img').alt='☁'; }
  }
  async function fillCover(rid){
    const fig=document.querySelector(`[data-cov="${rid}"]`), w=COV[rid]; if(!fig||!w||!S()) return;
    let u=COVU.get(w.path); if(!u){ try{ u=URL.createObjectURL(await S().stAny(w.path)); COVU.set(w.path,u); }catch(e){ fig.remove(); return; } }
    fig.querySelector('img').src=u; fig.onclick=()=>view(u,t('by')+' '+w.nick,null);
  }
  async function loadCovers(){
    if(!S()) return;
    try{ const rows=await S().any('/rest/v1/capturas_web?select=path,req,nick,created_at&status=eq.approved&order=created_at.desc');
      const m={}; (rows||[]).forEach(w=>{ if(cfg.own(w.req)&&!m[w.req]) m[w.req]=w; }); COV=m; cfg.refresh(); }catch(e){}
  }
  let ADM=false, tried=false;
  async function admin(box){
    if(!box) return; if(!S()||!S().signedIn){ ADM=false; box.hidden=true; return; }
    try{ ADM=!!(await S().req('/rest/v1/rpc/is_admin',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'})); }catch(e){ ADM=false; }
    if(!ADM){ box.hidden=true; return; }
    let rows=[]; try{ rows=(await S().req('/rest/v1/capturas_web?select=id,path,req,nick,status,created_at&order=created_at.desc&limit=500')||[]).filter(w=>cfg.own(w.req)); }catch(e){}
    box.hidden=false; box.classList.add('adm');
    box.innerHTML=`<h2>${esc(t('admH'))}</h2><p style="color:#8f98a6;font-size:13px">${esc(t('admX'))}</p>`+(rows.length?rows.map(w=>`<div class="row" data-w="${w.id}"><img alt=""><div><b>${esc(cfg.name(w.req))}</b><br><span style="color:#9aa3b2;font-size:13px">${esc(w.nick)} · ${esc(new Date(w.created_at).toLocaleString(cfg.loc()))}</span> <span class="st ${w.status}">${esc(t(w.status))}</span></div><div class="bb"><button class="p" data-a="approved">${esc(t('approve'))}</button><button data-a="rejected">${esc(t('reject'))}</button><button data-a="dl">${esc(t('dl'))}</button></div></div>`).join(''):`<p style="color:#9aa3b2">${esc(t('admNone'))}</p>`);
    rows.forEach(async w=>{ const row=box.querySelector(`[data-w="${w.id}"]`); if(!row) return; let u=null;
      try{ u=URL.createObjectURL(await S().stGet(w.path)); row.querySelector('img').src=u; row.querySelector('img').onclick=()=>view(u,w.nick,null); }catch(e){}
      row.querySelectorAll('[data-a]').forEach(bt=>bt.onclick=async()=>{
        if(bt.dataset.a==='dl'){ if(!u) return; const a=document.createElement('a'); a.href=u; a.download=`${w.req}-${w.nick}.webp`.replace(/[^\w.-]+/g,'_'); a.click(); return; }
        try{ await S().req('/rest/v1/capturas_web?id=eq.'+w.id,{method:'PATCH',headers:{'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify({status:bt.dataset.a})}); cfg.toast('✓ '+t(bt.dataset.a)); admin(box); loadCovers(); }catch(e){ cfg.toast(t('err')); }
      }); });
  }
  window.ESShots={
    init(o){ cfg=Object.assign(cfg,o); dom(); loadCovers();
      if(S()) S().on((st,info)=>{ if(info&&info.changed){ load(); cfg.refresh(); } if(st==='ok'){ pending(); if(!tried){ tried=true; admin(cfg.admBox); } } if(st==='off'){ tried=false; ADM=false; if(cfg.admBox) cfg.admBox.hidden=true; } });
      window.addEventListener('storage',e=>{ if(e.key===SHK){ load(); cfg.refresh(); } }); },
    button:id=>`<button class="shotb" data-shot="${esc(id)}" title="${esc(t('addHint'))}" aria-label="${esc(t('add'))}">📷 <span>${esc(t('add'))}</span></button>`,
    thumbs:id=>`<div class="shots" data-r="${esc(id)}"></div>`,
    cover:(id,alt)=>COV[id]?`<figure class="cover" data-cov="${esc(id)}"><img alt="${esc(alt||'')}"><figcaption>📷 ${esc(t('by'))} ${esc(COV[id].nick)}</figcaption></figure>`:'',
    bind(root){ root.querySelectorAll('[data-shot]').forEach(b=>{ b.onclick=()=>pick(b.dataset.shot); }); root.querySelectorAll('.shots[data-r]').forEach(s=>fill(s.dataset.r)); root.querySelectorAll('[data-cov]').forEach(f=>fillCover(f.dataset.cov)); },
    count:id=>SH.filter(x=>x.r===id).length,
    reload(){ load(); }
  };
})();
