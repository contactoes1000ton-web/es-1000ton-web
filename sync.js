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
