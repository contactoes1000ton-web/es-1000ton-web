/* ES-1000TON · sincroniza el progreso (guía 100% + encontrados del mapa) con la cuenta del usuario */
(()=>{
  const SB_URL='https://lbttnbwmrqpxrblrtgqi.supabase.co', SB_KEY='sb_publishable_cTGfoscy1S60_sVzXqww3Q_T9MQCTpR';
  const KEYS=['es1000ton-100','es1000ton-map-found','es1000ton-shots','es1000ton-sf','es1000ton-props','es1000ton-trophies','es1000ton-missions','es1000ton-acts','es1000ton-cheats'], TS='es1000ton-sync-ts', SK='es1000ton-sb';
  const get=k=>{ try{ return JSON.parse(localStorage.getItem(k)); }catch(e){ return null; } };
  const put=(k,v)=>{ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} };
  let state='off', info=null, timer=null; const subs=[];
  const emit=(s,i)=>{ state=s; info=i||null; subs.forEach(f=>{ try{ f(s,info); }catch(e){} }); };
  const sess=()=>get(SK);
  async function auth(path,body){
    const r=await fetch(SB_URL+'/auth/v1/'+path,{method:'POST',headers:{apikey:SB_KEY,'Content-Type':'application/json'},body:JSON.stringify(body)});
    const j=await r.json().catch(()=>({})); if(!r.ok){ const e=new Error((j&&(j.msg||j.message||j.error_description||j.error))||'auth'); e.auth=1; throw e; } return j;
  }
  function keep(j){ const o=sess()||{}; const s={at:j.access_token,rt:j.refresh_token,exp:Date.now()+(j.expires_in||3600)*1000-60000,uid:(j.user&&j.user.id)||o.uid,email:(j.user&&j.user.email)||o.email}; put(SK,s); return s; }
  async function token(){
    const s=sess(); if(!s) return null; if(Date.now()<s.exp) return s.at;
    try{ return keep(await auth('token?grant_type=refresh_token',{refresh_token:s.rt})).at; }catch(e){ if(e.auth) localStorage.removeItem(SK); return null; }
  }
  function uid(at){ const s=sess(); if(s&&s.uid) return s.uid; try{ return JSON.parse(atob(at.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).sub; }catch(e){ return null; } }
  async function req(path,opt={}){
    const at=await token(); if(!at) throw new Error('nosess');
    const r=await fetch(SB_URL+path,Object.assign({},opt,{headers:Object.assign({apikey:SB_KEY,Authorization:'Bearer '+at},opt.headers||{})}));
    if(!r.ok){ const j=await r.json().catch(()=>({})); const e=new Error((j&&(j.code||j.message))||('http'+r.status)); if(r.status===404||/PGRST205|42P01/.test(e.message)) e.notable=1; throw e; }
    return r.status===204||r.status===201?null:r.json().catch(()=>null);
  }
  async function push(){
    const at=await token(); if(!at) return emit('off');
    const data={}; KEYS.forEach(k=>data[k]=get(k)); const now=new Date();
    await req('/rest/v1/progreso?on_conflict=user_id',{method:'POST',headers:{'Content-Type':'application/json',Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify({user_id:uid(at),data,updated_at:now.toISOString()})});
    localStorage.setItem(TS,String(now.getTime())); emit('ok');
  }
  async function pull(){
    const at=await token(); if(!at) return emit('off');
    emit('busy');
    try{
      const rows=await req('/rest/v1/progreso?select=data,updated_at&user_id=eq.'+encodeURIComponent(uid(at)));
      const loc=+localStorage.getItem(TS)||0;
      if(rows&&rows[0]){
        const rt=Date.parse(rows[0].updated_at);
        if(rt>loc){ KEYS.forEach(k=>{ if(rows[0].data&&rows[0].data[k]!=null) put(k,rows[0].data[k]); }); localStorage.setItem(TS,String(rt)); return emit('ok',{changed:true}); }
        if(rt===loc) return emit('ok');
      }
      await push();
    }catch(e){ emit(e.message==='nosess'?'off':e.notable?'notable':'err'); }
  }
  function touch(){
    localStorage.setItem(TS,String(Date.now()));
    if(!sess()) return; clearTimeout(timer); emit('busy');
    timer=setTimeout(()=>push().catch(e=>emit(e.notable?'notable':'err')),1500);
  }
  async function login(email,password){ keep(await auth('token?grant_type=password',{email,password})); await pull(); }
  function logout(){ localStorage.removeItem(SK); emit('off'); }
  /* capturas privadas: bucket 'capturas', carpeta = id del usuario */
  async function stUp(rel,blob){ const at=await token(); if(!at) throw new Error('nosess'); const path=uid(at)+'/'+rel;
    const r=await fetch(SB_URL+'/storage/v1/object/capturas/'+path,{method:'POST',headers:{apikey:SB_KEY,Authorization:'Bearer '+at,'Content-Type':blob.type||'image/webp','x-upsert':'true'},body:blob});
    if(!r.ok) throw new Error('up'+r.status); return path; }
  async function stGet(path){ const at=await token(); if(!at) throw new Error('nosess');
    const r=await fetch(SB_URL+'/storage/v1/object/authenticated/capturas/'+path,{headers:{apikey:SB_KEY,Authorization:'Bearer '+at}});
    if(!r.ok) throw new Error('get'+r.status); return r.blob(); }
  async function stDel(path){ const at=await token(); if(!at) return;
    await fetch(SB_URL+'/storage/v1/object/capturas',{method:'DELETE',headers:{apikey:SB_KEY,Authorization:'Bearer '+at,'Content-Type':'application/json'},body:JSON.stringify({prefixes:[path]})}).catch(()=>{}); }
  /* peticiones públicas (sin sesión usan la clave pública) */
  async function any(path,opt={}){ const at=await token().catch(()=>null);
    const r=await fetch(SB_URL+path,Object.assign({},opt,{headers:Object.assign({apikey:SB_KEY,Authorization:'Bearer '+(at||SB_KEY)},opt.headers||{})}));
    if(!r.ok){ const e=new Error('http'+r.status); if(r.status===404) e.notable=1; throw e; }
    const ct=r.headers.get('content-type')||''; return r.status===204||r.status===201?null:/json/.test(ct)?r.json():r.blob(); }
  const stAny=path=>any('/storage/v1/object/authenticated/capturas/'+path);
  window.ES1000Sync={req,any,stAny,stUp,stGet,stDel,uid:async()=>{ const at=await token(); return at?uid(at):null; },pull,push,touch,login,logout,on:f=>{ subs.push(f); f(state,info); },get state(){ return state; },get email(){ const s=sess(); return s&&s.email||''; },get signedIn(){ return !!sess(); }};
})();
/* ===== Cuenta común y progreso general (todas las páginas) ===== */
(()=>{
  const S=window.ES1000Sync; if(!S) return;
  const SB_URL='https://lbttnbwmrqpxrblrtgqi.supabase.co', SB_KEY='sb_publishable_cTGfoscy1S60_sVzXqww3Q_T9MQCTpR', SK='es1000ton-sb';
  const lang=()=>{ let l=''; try{ l=localStorage.getItem('leonida-lang')||''; }catch(e){} if(!['es','en','fr'].includes(l)) l=(document.documentElement.lang||navigator.language||'es').slice(0,2); return ['es','en','fr'].includes(l)?l:'es'; };
  const L=s=>{ const a=String(s).split('|'); return a[{es:0,en:1,fr:2}[lang()]]||a[0]; };
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const J=k=>{ try{ return JSON.parse(localStorage.getItem(k)); }catch(e){ return null; } };
  const back=()=>location.origin+location.pathname;
  function msg(j){ const m=(j&&(j.msg||j.message||j.error_description||j.error))||'';
    return /Invalid login/i.test(m)?L('Correo o contraseña incorrectos|Wrong email or password|E-mail ou mot de passe incorrect')
     :/not confirmed/i.test(m)?L('Confirma tu cuenta con el enlace que te enviamos al correo|Confirm your account with the link we emailed you|Confirmez votre compte avec le lien reçu par e-mail')
     :/already registered|already exists/i.test(m)?L('Ese correo ya tiene cuenta: entra con él|That email already has an account: sign in|Cet e-mail a déjà un compte : connectez-vous')
     :/Password should|weak/i.test(m)?L('La contraseña debe tener al menos 8 caracteres|Password must be at least 8 characters|Le mot de passe doit faire au moins 8 caractères')
     :/rate limit|too many/i.test(m)?L('Demasiados intentos, espera unos minutos|Too many attempts, wait a few minutes|Trop de tentatives, patientez quelques minutes')
     :/fetch|network|Load failed/i.test(m)?L('No hay conexión con el servidor. Revisa tu internet e inténtalo de nuevo.|Cannot reach the server. Check your connection and try again.|Impossible de joindre le serveur. Vérifiez votre connexion et réessayez.')
     :L('No se pudo completar. Inténtalo de nuevo.|Could not complete. Please try again.|Impossible de terminer. Réessayez.'); }
  async function auth(path,body,at){ const r=await fetch(SB_URL+'/auth/v1/'+path,{method:body===undefined?'GET':(path==='user'?'PUT':'POST'),headers:Object.assign({apikey:SB_KEY,'Content-Type':'application/json'},at?{Authorization:'Bearer '+at}:{}),body:body===undefined?undefined:JSON.stringify(body)}); const j=await r.json().catch(()=>({})); if(!r.ok) throw new Error(msg(j)); return j; }
  function keep(j){ if(!j||!j.access_token) return false; const o=J(SK)||{}; localStorage.setItem(SK,JSON.stringify({at:j.access_token,rt:j.refresh_token,exp:Date.now()+(j.expires_in||3600)*1000-60000,uid:(j.user&&j.user.id)||o.uid,email:(j.user&&j.user.email)||o.email})); return true; }

  /* ---- progreso general ---- */
  const NEED={races:30,rchal:10,drones:42,stunts:300,range:42,hoops:90,pool:5,mgolf:2,vgames:4,bret:15,medit:15,kenton:5,under:33};
  function progress(){
    const g100=J('es1000ton-100')||{}, mf=J('es1000ton-map-found')||[], sum=J('es1000ton-sum')||{};
    const sf=J('es1000ton-sf')||{}, tr=J('es1000ton-trophies')||{}, ms=J('es1000ton-missions')||{}, pr=J('es1000ton-props')||{}, ch=J('es1000ton-cheats')||{};
    const actP=Object.keys(NEED).reduce((s,k)=>s+Math.min(1,(+g100[k]||0)/NEED[k]),0)/Object.keys(NEED).length;
    const sfN=Object.keys(sf).filter(k=>/:\d+$/.test(k)&&sf[k]).length, trN=Math.min(55,Object.keys(tr.t||{}).length+(Object.keys(tr.t||{}).length>=54?1:0));
    const ln=[
      {k:'map',ico:'🗺',n:'Mapa interactivo|Interactive map|Carte interactive',href:'mapa.html',v:mf.length,t:8267},
      {k:'g100',ico:'💯',n:'Guía 100%|100% guide|Guide 100 %',href:'guia-100.html',p:sum.g100!=null?+sum.g100/100:0,txt:(sum.g100!=null?sum.g100:0)+'%'},
      {k:'tr',ico:'🏆',n:'Trofeos y logros|Trophies & achievements|Trophées et succès',href:'trofeos.html',v:trN,t:55},
      {k:'ms',ico:'🚩',n:'Misiones de la historia|Story missions|Missions de l\'histoire',href:'misiones.html',v:Object.keys(ms.m||{}).length,t:93},
      {k:'sf',ico:'🎭',n:'Extraños y locos|Strangers & Freaks|Étrangers et fêlés',href:'extranos.html',v:sfN,t:77},
      {k:'act',ico:'🏁',n:'Actividades|Activities|Activités',href:'actividades.html',p:actP,txt:Math.round(actP*100)+'%'},
      {k:'pr',ico:'🏠',n:'Propiedades y garajes|Properties & garages|Propriétés et garages',href:'propiedades.html',v:Object.keys(pr.g||{}).length,t:21},
      {k:'ch',ico:'⌨️',n:'Trucos desbloqueados|Cheats unlocked|Codes débloqués',href:'trucos.html',v:Object.keys(ch.u||{}).length,t:61}
    ].map(x=>{ if(x.p==null) x.p=Math.min(1,x.v/x.t); if(!x.txt) x.txt=`${x.v.toLocaleString('es-ES')}/${x.t.toLocaleString('es-ES')}`; return x; });
    return {total:Math.round(ln.reduce((s,x)=>s+x.p,0)/ln.length*1000)/10, lines:ln};
  }

  /* ---- ventana ---- */
  let dlg;
  const CSS=`#esAcc{border:1px solid rgba(255,255,255,.14);border-radius:20px;background:#0e0e13;color:#eef0f4;width:min(480px,94vw);padding:0;font:15px/1.5 Inter,system-ui,sans-serif;max-height:92vh}
#esAcc::backdrop{background:rgba(0,0,0,.72)} #esAcc .in{padding:22px 22px 18px;overflow:auto;max-height:92vh}
#esAcc h3{margin:0 0 4px;font-size:1.25rem} #esAcc p.s{color:#9aa3b2;font-size:13.5px;margin:4px 0 12px}
#esAcc .tabs{display:flex;gap:6px;margin:4px 0 14px;padding:4px;border-radius:12px;background:rgba(255,255,255,.05)}
#esAcc .tabs button{flex:1;border:0;background:transparent;color:#c9d3df;font:700 13px Inter,system-ui,sans-serif;padding:8px;border-radius:9px;cursor:pointer}
#esAcc .tabs button[aria-pressed="true"]{background:#fff;color:#000}
#esAcc input{width:100%;box-sizing:border-box;padding:11px 12px;border-radius:11px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.04);color:#fff;font:inherit;margin:5px 0}
#esAcc .b{display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:10px 16px;border-radius:999px;border:1px solid rgba(255,255,255,.16);background:transparent;color:#eef0f4;font:700 14px Inter,system-ui,sans-serif;cursor:pointer;text-decoration:none}
#esAcc .b.p{background:linear-gradient(90deg,#ff3d8b,#ff9a3d);border-color:transparent;color:#1a0710;width:100%;margin-top:8px}
#esAcc .lk{background:none;border:0;color:#ff9ac4;font:600 13px Inter,system-ui,sans-serif;cursor:pointer;padding:6px 0;text-decoration:underline}
#esAcc .er{color:#fca5a5;font-size:13px;margin:6px 0 0} #esAcc .ok{color:#86efac;font-size:13.5px;margin:8px 0 0}
#esAcc .x{position:absolute;top:12px;right:12px;width:34px;height:34px;border-radius:50%;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.04);color:#fff;font-size:16px;cursor:pointer}
#esAcc .tot{display:flex;align-items:center;gap:16px;margin:10px 0 14px;padding:14px;border-radius:16px;background:rgba(255,255,255,.035);border:1px solid rgba(255,255,255,.08)}
#esAcc .rg{--p:0;width:86px;height:86px;flex:none;border-radius:50%;display:grid;place-items:center;background:conic-gradient(#ff3d8b 0,#ff9a3d calc(var(--p)*.5%),#ffd36b calc(var(--p)*1%),rgba(255,255,255,.08) 0)}
#esAcc .rg b{display:grid;place-items:center;width:68px;height:68px;border-radius:50%;background:#0e0e13;font-size:1.15rem}
#esAcc .ls{display:grid;gap:4px} #esAcc .ls a{display:grid;grid-template-columns:24px 1fr 90px;gap:8px;align-items:center;padding:7px 8px;border-radius:10px;color:#e3e8ef;text-decoration:none;font-size:13.5px}
#esAcc .ls a:hover{background:rgba(255,255,255,.05)} #esAcc .ls i{display:block;height:6px;border-radius:9px;background:rgba(255,255,255,.08);overflow:hidden;margin-top:4px}
#esAcc .ls i b{display:block;height:100%;background:linear-gradient(90deg,#ff3d8b,#ff9a3d)} #esAcc .ls small{color:#8f98a6;text-align:right;font-size:12px}
#esAcc .cta{margin-top:14px;padding:12px 14px;border-radius:14px;background:rgba(255,154,61,.08);border:1px solid rgba(255,154,61,.3);font-size:13.5px;color:#f3d9bf}
#esAcc .acts{display:flex;gap:8px;flex-wrap:wrap;margin-top:14px}`;
  function ensure(){ if(dlg) return; const st=document.createElement('style'); st.textContent=CSS; document.head.appendChild(st);
    dlg=document.createElement('dialog'); dlg.id='esAcc'; dlg.style.position='fixed'; document.body.appendChild(dlg);
    dlg.addEventListener('click',e=>{ if(e.target===dlg) dlg.close(); }); }
  function progHTML(){ const p=progress();
    return `<div class="tot"><div class="rg" style="--p:${p.total}"><b>${Math.round(p.total)}%</b></div><div><b>${esc(L('Progreso general|Overall progress|Progression générale'))}</b><p class="s" style="margin:2px 0 0">${esc(L('La media de todo lo que llevas en la web: mapa, guías, trofeos, trucos…|The average of everything you track on the site: map, guides, trophies, cheats…|La moyenne de tout ce que vous suivez : carte, guides, trophées, codes…'))}</p></div></div>
     <div class="ls">${p.lines.map(x=>`<a href="${x.href}"><span>${x.ico}</span><span>${esc(L(x.n))}<i><b style="width:${(x.p*100).toFixed(1)}%"></b></i></span><small>${esc(x.txt)}</small></a>`).join('')}</div>`; }
  let mode='in';
  function render(note){
    ensure(); const signed=S.signedIn;
    let h=`<div class="in"><button class="x" data-x aria-label="${esc(L('Cerrar|Close|Fermer'))}">✕</button>`;
    if(mode==='newpw'){
      h+=`<h3>🔑 ${esc(L('Nueva contraseña|New password|Nouveau mot de passe'))}</h3><p class="s">${esc(L('Escribe tu nueva contraseña (mínimo 8 caracteres).|Type your new password (at least 8 characters).|Saisissez votre nouveau mot de passe (8 caractères min.).'))}</p><form data-f="newpw"><input type="password" name="pw" minlength="8" autocomplete="new-password" required placeholder="${esc(L('Nueva contraseña|New password|Nouveau mot de passe'))}"><button class="b p">${esc(L('Guardar contraseña|Save password|Enregistrer'))}</button></form>`;
    } else if(signed&&mode!=='fg'){
      h+=`<h3>👤 ${esc(L('Mi cuenta|My account|Mon compte'))}</h3><p class="s">${esc(S.email)} · ☁ ${esc(L('Tu progreso se guarda en tu cuenta y lo tienes en el móvil y en el ordenador.|Your progress is saved to your account, on phone and computer.|Votre progression est enregistrée sur votre compte, sur mobile et ordinateur.'))}</p>${progHTML()}
        <div class="acts"><button class="b" data-sync>☁ ${esc(L('Sincronizar ahora|Sync now|Synchroniser'))}</button><button class="b" data-tour>🧭 ${esc(L('Ver el tour|Take the tour|Voir la visite'))}</button><button class="b" data-out>↩ ${esc(L('Cerrar sesión|Sign out|Se déconnecter'))}</button></div>`;
    } else {
      const tab=mode==='up'?'up':mode==='fg'?'fg':'in';
      h+=`<h3>👤 ${esc(L('Tu cuenta de ES-1000TON|Your ES-1000TON account|Votre compte ES-1000TON'))}</h3><p class="s">${esc(L('Una sola cuenta para toda la web: guarda tu progreso del mapa, guías, trofeos, misiones y trucos, y úsalo en el móvil y en el ordenador.|One account for the whole site: save your progress on the map, guides, trophies, missions and cheats, and use it on phone and computer.|Un seul compte pour tout le site : enregistrez votre progression (carte, guides, trophées, missions, codes) sur mobile et ordinateur.'))}</p>
       ${tab==='fg'?'':`<div class="tabs"><button data-m="in" aria-pressed="${tab==='in'}">${esc(L('Entrar|Sign in|Connexion'))}</button><button data-m="up" aria-pressed="${tab==='up'}">${esc(L('Crear cuenta|Create account|Créer un compte'))}</button></div>`}
       <form data-f="${tab}"><input type="email" name="em" autocomplete="email" required placeholder="${esc(L('Correo electrónico|Email|E-mail'))}" value="${esc(localStorage.getItem('es1000ton-email')||'')}">
       ${tab==='fg'?`<p class="s">${esc(L('Te enviaremos un enlace para crear una contraseña nueva.|We will send you a link to set a new password.|Nous vous enverrons un lien pour choisir un nouveau mot de passe.'))}</p>`:`<input type="password" name="pw" minlength="8" required autocomplete="${tab==='up'?'new-password':'current-password'}" placeholder="${esc(L('Contraseña (mín. 8 caracteres)|Password (min. 8 characters)|Mot de passe (8 caractères min.)'))}">`}
       <button class="b p">${esc(tab==='in'?L('Entrar|Sign in|Se connecter'):tab==='up'?L('Crear mi cuenta|Create my account|Créer mon compte'):L('Enviar enlace|Send link|Envoyer le lien'))}</button></form>
       ${tab==='in'?`<button class="lk" data-m="fg">${esc(L('¿Has olvidado la contraseña?|Forgot your password?|Mot de passe oublié ?'))}</button>`:tab==='fg'?`<button class="lk" data-m="in">← ${esc(L('Volver a entrar|Back to sign in|Retour à la connexion'))}</button>`:''}
       <p class="s" style="font-size:11.5px;margin-top:10px">${esc(L('Solo guardamos tu correo para iniciar sesión; no se muestra en la web ni se comparte.|We only keep your email to sign you in; it is never shown or shared.|Nous gardons votre e-mail uniquement pour la connexion ; il n’est ni affiché ni partagé.'))} <a href="legal.html" style="color:#ff9ac4">${esc(L('Privacidad|Privacy|Confidentialité'))}</a></p>
       <div class="cta">${progHTML()}<p class="s" style="margin:10px 0 0">${esc(L('Sin cuenta, este progreso solo se guarda en este navegador.|Without an account, this progress is only saved in this browser.|Sans compte, cette progression reste dans ce navigateur.'))}</p></div>`;
    }
    if(note) h+=note;
    h+='</div>'; dlg.innerHTML=h; bind();
  }
  function bind(){
    dlg.querySelector('[data-x]').onclick=()=>dlg.close();
    dlg.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{ mode=b.dataset.m; render(); });
    const out=dlg.querySelector('[data-out]'); if(out) out.onclick=async()=>{ const s=J(SK); if(s&&s.at) fetch(SB_URL+'/auth/v1/logout',{method:'POST',headers:{apikey:SB_KEY,Authorization:'Bearer '+s.at}}).catch(()=>{}); S.logout(); mode='in'; render(); changed(); };
    const tb=dlg.querySelector('[data-tour]'); if(tb) tb.onclick=()=>{ dlg.close(); S.tour&&S.tour(); };
    const sy=dlg.querySelector('[data-sync]'); if(sy) sy.onclick=async()=>{ sy.disabled=true; await S.pull().catch(()=>{}); render(`<p class="ok">✓ ${esc(L('Sincronizado|Synced|Synchronisé'))}</p>`); };
    const f=dlg.querySelector('form'); if(!f) return;
    f.onsubmit=async e=>{ e.preventDefault(); const btn=f.querySelector('.b.p'); btn.disabled=true; const em=f.em?f.em.value.trim():'', pw=f.pw?f.pw.value:'';
      if(em) try{ localStorage.setItem('es1000ton-email',em); }catch(x){}
      const err=t=>{ btn.disabled=false; let p=f.querySelector('.er'); if(!p){ p=document.createElement('p'); p.className='er'; f.appendChild(p); } p.textContent=t; };
      try{
        if(f.dataset.f==='fg'){ await auth('recover?redirect_to='+encodeURIComponent(back()),{email:em}); mode='in'; render(`<p class="ok">📨 ${esc(L('Si el correo tiene cuenta, te llegará un enlace en unos minutos (mira también en spam).|If that email has an account, a link will arrive in a few minutes (check spam too).|Si cet e-mail a un compte, un lien arrivera dans quelques minutes (vérifiez les spams).'))}</p>`); return; }
        if(f.dataset.f==='newpw'){ const s=J(SK); await auth('user',{password:pw},s&&s.at); mode='in'; render(`<p class="ok">✓ ${esc(L('Contraseña cambiada. Ya estás dentro.|Password changed. You are signed in.|Mot de passe modifié. Vous êtes connecté.'))}</p>`); return; }
        if(f.dataset.f==='up'){ const j=await auth('signup?redirect_to='+encodeURIComponent(back()),{email:em,password:pw});
          if(!keep(j)){ mode='in'; render(`<p class="ok">📨 ${esc(L('¡Cuenta creada! Te hemos enviado un correo: pulsa el enlace para confirmarla y luego entra aquí.|Account created! We sent you an email: click the link to confirm it, then sign in here.|Compte créé ! Cliquez sur le lien reçu par e-mail pour le confirmer, puis connectez-vous.'))}</p>`); return; }
          S._justSignedUp=true; await S.pull().catch(()=>{}); mode='in'; render(`<p class="ok">✓ ${esc(L('¡Bienvenido! Tu progreso ya se guarda en tu cuenta.|Welcome! Your progress is now saved to your account.|Bienvenue ! Votre progression est enregistrée.'))}</p>`); changed(); return; }
        try{ await S.login(em,pw); }catch(x){ throw new Error(msg({message:x.message})); }
        render(`<p class="ok">✓ ${esc(L('Sesión iniciada. Tu progreso está al día.|Signed in. Your progress is up to date.|Connecté. Votre progression est à jour.'))}</p>`); changed();
      }catch(x){ err(/fetch|network|Load failed/i.test(x.message||'')?msg({message:'fetch'}):(x.message||msg({}))); }
    };
  }
  const subs=[]; const changed=()=>{ subs.forEach(f=>{ try{ f(); }catch(e){} }); try{ window.dispatchEvent(new Event('es1000ton-account')); }catch(e){} };
  function openAccount(m){ ensure(); mode=m||(S.signedIn?'acc':'in'); render(); if(!dlg.open) dlg.showModal(); }
  /* volver desde los enlaces del correo (confirmar cuenta / nueva contraseña) en cualquier página */
  (()=>{ const h=new URLSearchParams(location.hash.slice(1)); if(!h.get('access_token')) return;
    keep({access_token:h.get('access_token'),refresh_token:h.get('refresh_token'),expires_in:+h.get('expires_in')||3600,user:null});
    history.replaceState(null,'',location.pathname+location.search); const type=h.get('type'); if(type==='signup') S._justSignedUp=true;
    fetch(SB_URL+'/auth/v1/user',{headers:{apikey:SB_KEY,Authorization:'Bearer '+h.get('access_token')}}).then(r=>r.json()).then(u=>{ const s=J(SK); if(s&&u&&u.id){ s.uid=u.id; s.email=u.email; localStorage.setItem(SK,JSON.stringify(s)); } S.pull().catch(()=>{}); changed(); }).catch(()=>{});
    const go=()=>openAccount(type==='recovery'?'newpw':'acc'); document.readyState==='loading'?document.addEventListener('DOMContentLoaded',()=>setTimeout(go,300)):setTimeout(go,300); })();
  Object.assign(S,{openAccount,progress,onAccount:f=>subs.push(f)});
})();
/* ===== Aviso para crear cuenta + tour de bienvenida ===== */
(()=>{
  const S=window.ES1000Sync; if(!S||!S.openAccount) return;
  const lang=()=>{ let l=''; try{ l=localStorage.getItem('leonida-lang')||''; }catch(e){} if(!['es','en','fr'].includes(l)) l=(document.documentElement.lang||navigator.language||'es').slice(0,2); return ['es','en','fr'].includes(l)?l:'es'; };
  const L=s=>{ const a=String(s).split('|'); return a[{es:0,en:1,fr:2}[lang()]]||a[0]; };
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const VK='es1000ton-visit', TK='es1000ton-tour', WAIT=120, DAY=864e5;
  const V=()=>{ try{ return JSON.parse(localStorage.getItem(VK))||{t:0,n:0,next:0}; }catch(e){ return {t:0,n:0,next:0}; } };
  const saveV=v=>{ try{ localStorage.setItem(VK,JSON.stringify(v)); }catch(e){} };
  const CSS=`.es-inv{position:fixed;right:18px;bottom:18px;z-index:90;width:min(360px,calc(100vw - 24px));background:#111019;color:#eef0f4;border:1px solid rgba(255,255,255,.14);border-radius:18px;box-shadow:0 18px 50px rgba(0,0,0,.55);padding:18px 18px 16px;font:14px/1.5 Inter,system-ui,sans-serif;transform:translateY(20px);opacity:0;transition:.35s}
.es-inv.on{transform:none;opacity:1}
.es-inv h4{margin:0 26px 4px 0;font-size:1.05rem} .es-inv p{margin:0 0 12px;color:#aab3c0;font-size:13.5px}
.es-inv .x{position:absolute;top:10px;right:10px;width:30px;height:30px;border-radius:50%;border:1px solid rgba(255,255,255,.16);background:transparent;color:#fff;cursor:pointer;font-size:14px}
.es-inv .r{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.es-inv .p{flex:1;min-width:150px;background:linear-gradient(90deg,#ff3d8b,#ff9a3d);color:#1a0710;border:0;border-radius:999px;padding:10px 14px;font:800 14px Inter,system-ui,sans-serif;cursor:pointer}
.es-inv .g{background:none;border:0;color:#dfe5ee;font:600 13px Inter,system-ui,sans-serif;cursor:pointer;text-decoration:underline;padding:6px 4px}
.es-inv ul{margin:0 0 12px;padding-left:18px;color:#c9d3df;font-size:13.5px}
@media (max-width:560px){.es-inv{right:12px;left:12px;bottom:12px;width:auto}}
.es-tour-ring{position:fixed;z-index:95;border-radius:14px;box-shadow:0 0 0 4px #ff9a3d,0 0 0 9999px rgba(0,0,0,.62);pointer-events:none;transition:all .3s}
.es-tour-dim{position:fixed;inset:0;z-index:95;background:rgba(0,0,0,.62)}
.es-tour-soc{margin:8px 0 2px;max-height:38vh;overflow:auto}.es-tour-soc .es-soc-a{display:grid;grid-template-columns:10px auto 1fr;align-items:center;gap:8px;padding:6px 8px;border-radius:9px;color:#eef0f4;text-decoration:none;font-size:13px}.es-tour-soc .es-soc-a i{width:9px;height:9px;border-radius:50%;background:var(--c)}.es-tour-soc .es-soc-a span{color:#a1a1aa;font-size:11.5px;text-align:right;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.es-tour{position:fixed;z-index:96;width:min(340px,calc(100vw - 24px));background:#111019;color:#eef0f4;border:1px solid rgba(255,255,255,.16);border-radius:18px;box-shadow:0 18px 50px rgba(0,0,0,.6);padding:18px;font:14px/1.5 Inter,system-ui,sans-serif;transition:top .3s,left .3s}
.es-tour h4{margin:0 0 6px;font-size:1.05rem} .es-tour p{margin:0 0 14px;color:#c3cbd6;font-size:14px}
.es-tour .r{display:flex;align-items:center;gap:8px} .es-tour .dots{display:flex;gap:5px;margin-right:auto} .es-tour .dots i{width:7px;height:7px;border-radius:50%;background:rgba(255,255,255,.2)} .es-tour .dots i.on{background:#ff9a3d}
.es-tour button{border:0;border-radius:999px;padding:9px 15px;font:700 13.5px Inter,system-ui,sans-serif;cursor:pointer}
.es-tour .nx{background:linear-gradient(90deg,#ff3d8b,#ff9a3d);color:#1a0710} .es-tour .sk{background:none;color:#aab3c0;text-decoration:underline;padding:9px 6px}`;
  let styled=false; const style=()=>{ if(styled) return; styled=true; const s=document.createElement('style'); s.textContent=CSS; document.head.appendChild(s); };

  /* ---- aviso ---- */
  let inv=null;
  function dismiss(){ const v=V(); v.n=(v.n||0)+1; v.next=Date.now()+(v.n>=3?30:3)*DAY; saveV(v); hide(); }
  function hide(){ if(!inv) return; inv.classList.remove('on'); const el=inv; inv=null; setTimeout(()=>el.remove(),350); }
  function showInvite(){
    if(inv||S.signedIn) return; const a=document.getElementById('esAcc'); if(a&&a.open) return; if(document.querySelector('dialog[open]')) return;
    style(); inv=document.createElement('div'); inv.className='es-inv'; inv.setAttribute('role','dialog'); inv.setAttribute('aria-label',L('Crea tu cuenta|Create your account|Créez votre compte'));
    inv.innerHTML=`<button class="x" aria-label="${esc(L('Cerrar|Close|Fermer'))}">✕</button><h4>💾 ${esc(L('Crea tu cuenta para guardar tu progreso|Create your account to save your progress|Créez votre compte pour garder votre progression'))}</h4>
      <p>${esc(L('Es gratis y tardas 30 segundos.|It is free and takes 30 seconds.|C\'est gratuit et prend 30 secondes.'))}</p>
      <ul><li>${esc(L('No pierdes lo que marcas en el mapa y las guías|Never lose what you tick on the map and guides|Ne perdez rien de ce que vous cochez'))}</li><li>${esc(L('Lo tienes en el móvil y en el ordenador|Have it on phone and computer|Sur mobile et ordinateur'))}</li><li>${esc(L('Ves tu progreso general en toda la web|See your overall progress across the site|Voyez votre progression générale'))}</li></ul>
      <div class="r"><button class="p">${esc(L('Crear cuenta gratis|Create free account|Créer un compte gratuit'))}</button><button class="g" data-in>${esc(L('Ya tengo cuenta|I have an account|J\'ai un compte'))}</button><button class="g" data-later>${esc(L('Ahora no|Not now|Plus tard'))}</button></div>`;
    document.body.appendChild(inv); requestAnimationFrame(()=>inv&&inv.classList.add('on'));
    inv.querySelector('.x').onclick=dismiss; inv.querySelector('[data-later]').onclick=dismiss;
    inv.querySelector('.p').onclick=()=>{ hide(); S.openAccount('up'); };
    inv.querySelector('[data-in]').onclick=()=>{ hide(); S.openAccount('in'); };
  }
  setInterval(()=>{ if(document.hidden||S.signedIn) return; const v=V(); v.t=(v.t||0)+10; saveV(v); if(v.t>=WAIT&&Date.now()>=(v.next||0)) showInvite(); },10000);

  /* ---- tour ---- */
  const vis=sel=>{ for(const el of document.querySelectorAll(sel)){ const r=el.getBoundingClientRect(); if(r.width>0&&r.height>0&&getComputedStyle(el).visibility!=='hidden') return el; } return null; };
  const STEPS=[
    {t:'¡Bienvenido a ES-1000TON! 🎉|Welcome to ES-1000TON! 🎉|Bienvenue sur ES-1000TON ! 🎉',d:'Tu cuenta ya está lista. Te enseño en unos pasos dónde está todo.|Your account is ready. Here is where everything is, in a few steps.|Votre compte est prêt. Voici où tout se trouve, en quelques étapes.'},
    {s:'[data-esm-open], .esm-quick, #esmNav',t:'☰ Todo a un clic|☰ Everything one click away|☰ Tout en un clic',d:'Desde el menú llegas a cualquier sección: guías, base de datos, noticias… y puedes buscar por nombre.|From the menu you reach any section: guides, database, news… and you can search by name.|Depuis le menu, accédez à toutes les sections et cherchez par nom.'},
    {s:'.esm-map, .nav-map, #side .top',t:'🗺 El mapa interactivo|🗺 The interactive map|🗺 La carte interactive',d:'Más de 8.000 ubicaciones de Leonida. Pulsa un punto y márcalo como encontrado. Si te apetece, sube tu captura de lo que encuentres para ayudar a los demás.|Over 8,000 Leonida locations. Tap a point and mark it as found. If you like, upload your screenshot of what you find to help others.|Plus de 8 000 lieux de Leonida. Touchez un point et marquez-le comme trouvé. Si vous voulez, ajoutez votre capture pour aider les autres.'},
    {t:'✅ Marca lo que vas haciendo|✅ Tick off what you do|✅ Cochez ce que vous faites',d:'En la Guía 100%, Trofeos, Misiones, Actividades y Trucos puedes marcar lo que llevas. Todo suma a tu progreso.|In the 100% guide, Trophies, Missions, Activities and Cheats you can tick what you have done. It all adds to your progress.|Dans le guide 100 %, les trophées, missions, activités et codes, cochez ce que vous avez fait.'},
    {t:'🤝 Si te apetece, compártelo|🤝 Feel like sharing?|🤝 Envie de partager ?',d:'¿Has escaneado un coche con WAiNK o has sacado una buena captura? Desde su ficha puedes compartirla con todos y saldrá con tu nombre. Nada obligatorio: solo si te hace ilusión.|Scanned a car with WAiNK or got a great screenshot? Share it from its page and it will show your name. Nothing required, only if you feel like it.|Vous avez scanné une voiture avec WAiNK ou fait une belle capture ? Partagez-la depuis sa fiche, avec votre nom. Rien d’obligatoire, seulement si ça vous fait plaisir.'},
    {s:'[data-esm-acc]',t:'👤 Tu progreso general|👤 Your overall progress|👤 Votre progression générale',d:'Aquí ves tu porcentaje de toda la web. Se guarda solo en tu cuenta y lo tienes en el móvil y en el ordenador.|Here you see your percentage across the site. It saves to your account, on phone and computer.|Ici, votre pourcentage sur tout le site, enregistré sur votre compte.'},
    {s:'#esSocTab',t:'📣 Únete a la comunidad|📣 Join the community|📣 Rejoins la communauté',d:'Síguenos en nuestras redes. Esta pestaña de la izquierda siempre te lleva a ellas.|Follow us on social media. This tab on the left always takes you there.|Suis-nous sur nos réseaux. Cet onglet à gauche t’y mène toujours.',h:1}
  ];
  function tour(){
    if(window.ESMapDemo&&!STEPS.some(x=>x.go)) STEPS.splice(3,0,{s:'#pop [data-a="photo"]',go:()=>window.ESMapDemo(),t:'📷 Sube tu captura|📷 Add your screenshot|📷 Ajoutez votre capture',d:'Cuando encuentres algo, abre su punto y pulsa «Subir foto». Tu captura ayuda a otros a encontrarlo y sale con tu nombre. Solo si te apetece.|When you find something, open its point and tap “Upload photo”. Your screenshot helps others find it and shows your name. Only if you feel like it.|Quand vous trouvez quelque chose, ouvrez son point et touchez « Envoyer une photo ». Votre capture aide les autres et affiche votre nom.'});
    style(); let i=0; const ring=document.createElement('div'), dim=document.createElement('div'), card=document.createElement('div');
    ring.className='es-tour-ring'; dim.className='es-tour-dim'; card.className='es-tour'; card.setAttribute('role','dialog');
    document.body.append(dim,ring,card);
    const end=()=>{ ring.remove(); dim.remove(); card.remove(); removeEventListener('resize',place); try{ localStorage.setItem(TK,'1'); }catch(e){} };
    function place(){
      const st=STEPS[i]; if(st.go&&!st._g){ st._g=1; try{ st.go(); }catch(e){} setTimeout(()=>{ if(STEPS[i]===st) place(); },900); }
      const el=st.s?vis(st.s):null;
      card.innerHTML=`<h4>${esc(L(st.t))}</h4><p>${esc(L(st.d))}</p>${st.h&&window.ESMenu&&ESMenu.socLinks?`<div class="es-tour-soc">${ESMenu.socLinks()}</div>`:''}<div class="r"><span class="dots">${STEPS.map((_,k)=>`<i class="${k===i?'on':''}"></i>`).join('')}</span>${i<STEPS.length-1?`<button class="sk">${esc(L('Saltar|Skip|Passer'))}</button>`:''}<button class="nx">${esc(i<STEPS.length-1?L('Siguiente|Next|Suivant'):L('¡A jugar!|Let\'s go!|C\'est parti !'))}</button></div>`;
      card.querySelector('.nx').onclick=()=>{ if(i<STEPS.length-1){ i++; place(); } else end(); };
      const sk=card.querySelector('.sk'); if(sk) sk.onclick=end;
      const cw=card.offsetWidth, ch=card.offsetHeight;
      if(el){ const r=el.getBoundingClientRect(), pad=6; dim.style.display='none'; ring.style.display='block';
        Object.assign(ring.style,{left:(r.left-pad)+'px',top:(r.top-pad)+'px',width:(r.width+pad*2)+'px',height:(r.height+pad*2)+'px'});
        let top=r.bottom+14; if(top+ch>innerHeight-10) top=Math.max(10,r.top-ch-14);
        const left=Math.min(Math.max(10,r.left+r.width/2-cw/2),innerWidth-cw-10); Object.assign(card.style,{top:top+'px',left:left+'px'}); }
      else { ring.style.display='none'; dim.style.display='block'; Object.assign(card.style,{top:Math.max(10,innerHeight/2-ch/2)+'px',left:Math.max(10,innerWidth/2-cw/2)+'px'}); }
      card.querySelector('.nx').focus();
    }
    addEventListener('resize',place); scrollTo({top:0}); setTimeout(place,250);
  }
  S.tour=tour;
  /* lanzar el tour al crear la cuenta (una vez por dispositivo) */
  const wasIn=S.signedIn; let pending=false;
  S.onAccount(()=>{ if(S.signedIn&&!localStorage.getItem(TK)&&S._justSignedUp){ S._justSignedUp=false; pending=true; } hide(); });
  setInterval(()=>{ if(!pending) return; const a=document.getElementById('esAcc'); if(a&&a.open) return; pending=false; tour(); },500);
})();
