// Edge Function "tablet-fitness" – läuft im Supabase-Projekt „Saetze und Schaetze“.
// Liefert der Tablet-Ansicht (/tablet in Sätze & Schätze) den Stand mehrerer Personen, NUR LESEND:
// alles in einer READ-ONLY-Transaktion. Die Werte kommen unverändert aus den Funktionen der App
// (get_hero_state, get_week_progress, get_dungeons, get_raid, get_start_training, get_season, get_guild),
// aufgerufen „als“ die jeweilige Person – die Seite nutzt dieselben Umwandlungen wie die App.
// Quelle im Repo smart-home-wochenplan (supabase/functions/tablet-fitness).
import postgres from "npm:postgres@3.4.5";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type, x-dashboard-key",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
};
const TTL_MS = 60_000;
const GILDENBUCH_ANZAHL = 12;
const PERSONEN = (Deno.env.get("FITNESS_PERSONEN") ?? "Simon,Jasmin").split(",").map((s) => s.trim());

let cache: { at: number; body: string } | null = null;
const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { max: 1, prepare: false });

type J = Record<string, unknown>;

async function lade(): Promise<J> {
  return await sql.begin("read only", async (tx) => {
    const leute = await tx<{ id: string; name: string; profilfarbe: string; avatar_basis: J; titelform: string }[]>`
      select id, name, profilfarbe, avatar_basis, titelform from profiles
      where ausgetreten_am is null and name = any(${PERSONEN})
      order by array_position(${PERSONEN}::text[], name)`;
    const personen: J[] = [];
    let raid: J | null = null;
    for (const p of leute) {
      const claims = JSON.stringify({ sub: p.id, role: "authenticated" });
      await tx`select set_config('request.jwt.claims', ${claims}, true)`;
      const [r] = await tx<{ hero: J; woche: J; dungeons: J; raid: J; start: J; season: J | null }[]>`
        select get_hero_state(${p.id}::uuid) hero, get_week_progress(heute_berlin()) woche,
               get_dungeons() dungeons, get_raid() raid, get_start_training() start, get_season() season`;
      const tage = await tx<{ d: string }[]>`
        select d::text from trainingstage_von(${p.id}::uuid, date_trunc('month', heute_berlin())::date, heute_berlin()) d`;
      const equipped = await tx<{ slot: string; item_key: string }[]>`
        select slot, item_key from equipped where user_id = ${p.id} and item_key is not null`;
      const [ort] = await tx<{ name: string; lat: number; lon: number }[]>`
        select wetter_ort_name name, wetter_lat::float8 lat, wetter_lon::float8 lon from profile_private
        where id = ${p.id} and wetter_lat is not null and wetter_lon is not null`;
      const letzt = (r.hero?.letztes_training as string | null) ?? null;
      const [lt] = letzt ? await tx<{ name: string | null }[]>`
        select t.name from workouts w left join templates t on t.id = w.template_id
        where w.user_id = ${p.id} and w.datum = ${letzt} and w.storniert_am is null
        order by w.dauer_min desc nulls last, w.erstellt_am desc limit 1` : [];
      if (!raid && r.raid) raid = r.raid;
      personen.push({
        id: p.id, name: p.name, profilfarbe: p.profilfarbe, titelform: p.titelform, avatar: p.avatar_basis,
        angelegt: Object.fromEntries(equipped.map((e) => [e.slot, e.item_key])),
        wetter_ort: ort ?? null,
        hero: r.hero, woche: r.woche, dungeons: r.dungeons, raid: r.raid, start: r.start, season: r.season,
        trainingstage: tage.map((t) => t.d),
        letztes_training_name: lt?.name ?? null,
      });
    }
    // Gildenbuch (wie in der App, aus Sicht der ersten Person): neueste Einträge + Mitglieder für die Porträts.
    let gilde: J | null = null;
    if (leute.length) {
      const claims = JSON.stringify({ sub: leute[0].id, role: "authenticated" });
      await tx`select set_config('request.jwt.claims', ${claims}, true)`;
      const [g] = await tx<{ g: J }[]>`select get_guild() g`;
      const buch = ((g?.g?.buch as J[]) ?? []).slice(0, GILDENBUCH_ANZAHL);
      const ids = [...new Set(buch.map((e) => e.user_id as string))];
      const teile = ids.length ? await tx<{ user_id: string; item_key: string }[]>`
        select user_id, item_key from equipped where user_id = any(${ids}::uuid[]) and item_key is not null` : [];
      const angelegt: Record<string, string[]> = {};
      for (const z of teile) (angelegt[z.user_id] ??= []).push(z.item_key);
      gilde = { mitglieder: g?.g?.mitglieder ?? [], buch, angelegt };
    }
    const [heute] = await tx<{ h: string }[]>`select heute_berlin()::text h`;
    await tx`select set_config('request.jwt.claims', '', true)`;
    return { heute: heute.h, personen, gilde, stand: new Date().toISOString() };
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  const key = Deno.env.get("FITNESS_KEY");
  const given = req.headers.get("x-dashboard-key") ?? new URL(req.url).searchParams.get("key");
  if (!key || given !== key) return new Response("forbidden", { status: 403, headers: CORS });
  try {
    if (!cache || Date.now() - cache.at > TTL_MS) cache = { at: Date.now(), body: JSON.stringify(await lade()) };
    return new Response(cache.body, { headers: { ...CORS, "content-type": "application/json" } });
  } catch (e) {
    console.error(e);
    return new Response(JSON.stringify({ error: String(e) }), { status: 500, headers: { ...CORS, "content-type": "application/json" } });
  }
});
