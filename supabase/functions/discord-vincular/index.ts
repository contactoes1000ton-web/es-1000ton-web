// ES-1000TON · función del servidor «discord-vincular»
// Comprueba quién es el usuario con su sesión de la web, le une al servidor de Discord si hace falta
// y le da el rol «Colaborador Web». El token del bot vive solo aquí, en los secretos de Supabase.
// Secreto necesario: DISCORD_BOT_TOKEN. Opcionales: DISCORD_GUILD_ID, DISCORD_ROLE_NAME, DISCORD_EXTRA_ROLE_NAMES
import { createClient } from "npm:@supabase/supabase-js@2";

const BOT = Deno.env.get("DISCORD_BOT_TOKEN") ?? "";
const GUILD = Deno.env.get("DISCORD_GUILD_ID") ?? "752158096335306782"; // servidor ES_1000TON
const ROLE_NAME = Deno.env.get("DISCORD_ROLE_NAME") ?? "Colaborador Web";
// roles que también se dan al vincular para tener el servidor completo (separados por comas)
const EXTRA_NAMES = (Deno.env.get("DISCORD_EXTRA_ROLE_NAMES") ?? "Ciudadano de Vice City").split(",").map((x) => x.trim()).filter(Boolean);
const API = "https://discord.com/api/v10";
const ORIGINS = ["https://gtaeston.com", "https://www.gtaeston.com", "http://localhost:8765"];

// clave de servidor (proyectos con claves antiguas o nuevas)
function secretKey(): string {
  const k = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || Deno.env.get("SUPABASE_SECRET_KEY");
  if (k) return k;
  try {
    const o = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}");
    return String(o.default ?? Object.values(o)[0] ?? "");
  } catch { return ""; }
}

Deno.serve(async (req) => {
  const origin = req.headers.get("Origin") ?? "";
  const cors = {
    "Access-Control-Allow-Origin": ORIGINS.includes(origin) ? origin : ORIGINS[0],
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
  const out = (b: unknown, s = 200) =>
    new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return out({ error: "method" }, 405);
  if (!BOT) return out({ error: "config" }, 500);

  // 1. ¿Quién es? (sesión de la web)
  const jwt = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  const db = createClient(Deno.env.get("SUPABASE_URL")!, secretKey());
  const { data: { user }, error } = await db.auth.getUser(jwt);
  if (error || !user) return out({ error: "nosess" }, 401);
  const idn = (user.identities ?? []).find((i) => i.provider === "discord");
  if (!idn) return out({ error: "nodiscord" }, 400);
  const d = (idn.identity_data ?? {}) as Record<string, any>;
  const did = String(d.provider_id ?? d.sub ?? "");
  if (!/^[0-9]{5,25}$/.test(did)) return out({ error: "nodiscord" }, 400);

  // 2. Nadie más puede tener este Discord vinculado
  const { data: otro } = await db.from("discord_vinculos").select("user_id").eq("discord_id", did).maybeSingle();
  if (otro && otro.user_id !== user.id) return out({ error: "duplicado" }, 409);

  const body = await req.json().catch(() => ({})) as { provider_token?: string };
  const bot = { Authorization: `Bot ${BOT}`, "Content-Type": "application/json", "X-Audit-Log-Reason": "Vinculado en gtaeston.com" };
  // buscar los roles por su nombre (sin importar emojis delante)
  const rr0 = await fetch(`${API}/guilds/${GUILD}/roles`, { headers: bot });
  if (!rr0.ok) { console.error("bot roles:", rr0.status, await rr0.text()); return out({ error: "bot", status: rr0.status }, 502); }
  const roles = (await rr0.json()) as { id: string; name: string }[];
  const find = (n: string) => roles.find((r) => r.name.toLowerCase().includes(n.toLowerCase()))?.id;
  const ROLE = find(ROLE_NAME);
  if (!ROLE) { console.error("rol no encontrado:", ROLE_NAME, roles.map((r) => r.name)); return out({ error: "norole" }, 500); }
  const EXTRA = EXTRA_NAMES.map(find).filter((x): x is string => !!x);
  let enServidor = false, rolOk = false;

  // 3. Si nos da su permiso de Discord (guilds.join), le unimos al servidor ya con el rol
  const pt = typeof body.provider_token === "string" ? body.provider_token.slice(0, 200) : "";
  if (pt) {
    const me = await fetch(`${API}/users/@me`, { headers: { Authorization: `Bearer ${pt}` } });
    if (me.ok && (await me.json()).id === did) {
      const join = (rs: string[]) => fetch(`${API}/guilds/${GUILD}/members/${did}`, {
        method: "PUT", headers: bot, body: JSON.stringify({ access_token: pt, roles: rs }),
      });
      let r = await join([ROLE, ...EXTRA]);
      if (r.status === 403 && EXTRA.length) r = await join([ROLE]); // el bot no puede dar algún rol extra
      if (r.status === 201) { enServidor = true; rolOk = true; for (const x of EXTRA) await fetch(`${API}/guilds/${GUILD}/members/${did}/roles/${x}`, { method: "PUT", headers: bot }); }
      else if (r.status === 204) enServidor = true;
    }
  }
  // 4. Si ya estaba en el servidor, solo le damos el rol
  if (!rolOk) {
    const r = await fetch(`${API}/guilds/${GUILD}/members/${did}/roles/${ROLE}`, { method: "PUT", headers: bot });
    if (r.status === 204) { enServidor = true; rolOk = true; }
    if (rolOk) for (const x of EXTRA) await fetch(`${API}/guilds/${GUILD}/members/${did}/roles/${x}`, { method: "PUT", headers: bot });
  }

  // 5. Guardar la vinculación
  const usuario = String(d.custom_claims?.global_name ?? d.full_name ?? d.name ?? "").slice(0, 64) || null;
  const av = typeof d.avatar_url === "string" && d.avatar_url.startsWith("https://cdn.discordapp.com/") ? d.avatar_url : null;
  const { error: e2 } = await db.from("discord_vinculos").upsert({
    user_id: user.id, discord_id: did, usuario, avatar_url: av,
    en_servidor: enServidor, rol_ok: rolOk, actualizado_at: new Date().toISOString(),
  }, { onConflict: "user_id" });
  if (e2) { console.error("discord_vinculos:", e2.message, e2.code, e2.details); return out({ error: /duplicate/i.test(e2.message) ? "duplicado" : "db", detail: e2.message }, 500); }

  return out({ ok: true, rol: rolOk, servidor: enServidor, usuario, avatar_url: av });
});
