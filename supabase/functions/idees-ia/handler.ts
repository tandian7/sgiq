// Logique de la fonction idees-ia (le point d’entrée est index.ts). Recherche d'idées en langage naturel pour StartupGuineeIQ (Supabase Edge Function, Deno).
//
// Le visiteur décrit son profil ou son projet. La fonction charge les données publiques du site
// (registre.json), les résume et demande à un modèle de langage de :
//   1. choisir dans le catalogue les idées qui lui correspondent, en expliquant pourquoi ;
//   2. proposer au plus trois pistes nouvelles, fondées uniquement sur les chiffres fournis.
// La réponse est filtrée : un identifiant d'idée ou de secteur inconnu est retiré, rien n'est inventé côté site.
// Rien n'est conservé : ni la question, ni la réponse.
//
// Variables d'environnement (secrets Supabase) :
//   ANTHROPIC_API_KEY  clé d'API (obligatoire)
//   SITE_ORIGIN        origine autorisée, par exemple https://tandian7.github.io (plusieurs : séparées par des virgules)
//   DATA_URL           adresse de registre.json, par exemple https://tandian7.github.io/sgiq/data/registre.json
//   MODEL              modèle à utiliser (par défaut claude-haiku-5-5)
//   LLM_URL            adresse de l'API (par défaut celle d'Anthropic ; modifiable pour les tests)
//   MAX_PER_HOUR       questions par adresse IP et par heure (par défaut 10)

const env = (k: string, d = "") => Deno.env.get(k) ?? d;
const ORIGINS = env("SITE_ORIGIN").split(",").map((s) => s.trim()).filter(Boolean);
const DATA_URL = env("DATA_URL");
const MODEL = env("MODEL", "claude-haiku-5-5");
const LLM_URL = env("LLM_URL", "https://api.anthropic.com/v1/messages");
const MAX_PER_HOUR = Number(env("MAX_PER_HOUR", "10"));
const Q_MIN = 10, Q_MAX = 600;

type Json = Record<string, unknown>;

// Limite simple par adresse IP. Elle vaut pour une instance de la fonction : c'est un garde-fou,
// pas une protection complète. Fixer aussi un plafond de dépense chez le fournisseur d'API.
const hits = new Map<string, number[]>();
function allowed(ip: string): boolean {
  const now = Date.now(), hour = 3600_000;
  const list = (hits.get(ip) ?? []).filter((t) => now - t < hour);
  if (list.length >= MAX_PER_HOUR) return false;
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return true;
}

// Les données du site changent au plus quelques fois par jour : on les garde dix minutes.
let cache: { at: number; data: Json } | null = null;
async function loadData(): Promise<Json> {
  if (cache && Date.now() - cache.at < 600_000) return cache.data;
  const r = await fetch(DATA_URL, { headers: { accept: "application/json" } });
  if (!r.ok) throw new Error(`données indisponibles (${r.status})`);
  cache = { at: Date.now(), data: await r.json() };
  return cache.data;
}

// Contexte compact envoyé au modèle : seulement des données publiées, sans texte long.
// deno-lint-ignore no-explicit-any
function context(d: any) {
  return {
    idees: (d.idees ?? []).map((i: any) => ({
      id: i.id, titre: i.titre, accroche: i.accroche, secteur: i.secteur_id,
      villes: i.villes.map((v: any) => v.nom), clientele: i.clientele, modele: i.modele_economique,
      budget: i.budget_demarrage, difficulte: i.difficulte, notes: i.notes,
    })),
    secteurs: (d.indicateurs?.par_secteur ?? []).map((s: any) => ({
      id: s.id, libelle: s.libelle, startups_actives: s.actives, arrets: s.arrets,
      financements: s.operations, montant_usd: s.montant_usd, creation_la_plus_recente: s.derniere_creation,
    })),
    regions: [...new Set((d.villes ?? []).map((v: any) => v.region))],
    analyses: (d.analyses ?? []).map((a: any) => ({ id: a.id, titre: a.titre, resume: a.resume })),
    donnees_de_demonstration: !!d.contient_demo,
  };
}

const SYSTEM = `Tu aides des personnes à trouver une idée d'entreprise en Guinée, pour l'observatoire StartupGuineeIQ.
Tu reçois le catalogue des idées publiées, des indicateurs par secteur tirés du registre des startups, et la description d'une personne.

Règles strictes :
- Choisis dans le catalogue au plus 3 idées qui correspondent vraiment à la personne (budget, compétences, région, secteur, clientèle). Pour chacune, explique en une ou deux phrases pourquoi, en t'adressant à la personne.
- Propose au plus 3 pistes nouvelles seulement si le catalogue ne suffit pas. Chaque piste doit s'appuyer sur les indicateurs fournis (par exemple peu de startups actives, des arrêts, des financements) et le dire dans "appui".
- N'invente jamais de chiffre, de montant, de nom d'entreprise, de programme ou de source. Si une information manque, dis qu'elle reste à vérifier.
- Ne donne aucun conseil d'investissement ou financier personnalisé. Ne promets aucun résultat.
- Si la description ne parle pas de création d'entreprise, réponds seulement par un message qui recentre, sans idée ni piste.
- Réponds en français simple, sans tiret long.

Réponds uniquement avec un objet JSON de cette forme, sans texte autour :
{"message": "une ou deux phrases pour la personne",
 "idees": [{"id": "identifiant d'une idée du catalogue", "raison": "pourquoi elle correspond"}],
 "pistes": [{"titre": "nom court", "description": "deux phrases au plus", "secteur": "identifiant d'un secteur fourni", "appui": "ce que montrent les indicateurs fournis", "a_verifier": "ce qu'il faut vérifier sur le terrain"}]}`;

function cors(origin: string | null): HeadersInit {
  const ok = origin && (ORIGINS.length === 0 || ORIGINS.includes(origin));
  return {
    "access-control-allow-origin": ok ? origin! : (ORIGINS[0] ?? "*"),
    "access-control-allow-methods": "POST, OPTIONS",
    "access-control-allow-headers": "content-type",
    "vary": "origin",
  };
}
const reply = (body: Json, status: number, origin: string | null) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors(origin), "content-type": "application/json; charset=utf-8" } });

const clip = (v: unknown, n: number) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, n);

export async function handle(req: Request): Promise<Response> {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(origin) });
  if (req.method !== "POST") return reply({ erreur: "Méthode non autorisée." }, 405, origin);
  if (ORIGINS.length && (!origin || !ORIGINS.includes(origin))) return reply({ erreur: "Origine non autorisée." }, 403, origin);

  let q = "";
  try { q = clip((await req.json()).q, Q_MAX + 1); } catch { /* corps invalide */ }
  if (q.length < Q_MIN) return reply({ erreur: "Décrivez votre profil ou votre projet en une ou deux phrases." }, 400, origin);
  if (q.length > Q_MAX) return reply({ erreur: `${Q_MAX} caractères au plus.` }, 400, origin);

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "inconnue";
  if (!allowed(ip)) return reply({ erreur: "Trop de questions pour l'instant. Réessayez dans une heure." }, 429, origin);

  const key = env("ANTHROPIC_API_KEY");
  if (!key || !DATA_URL) return reply({ erreur: "Service non configuré." }, 503, origin);

  try {
    // deno-lint-ignore no-explicit-any
    const data: any = await loadData();
    const ctx = context(data);
    const r = await fetch(LLM_URL, {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({
        model: MODEL, max_tokens: 1200, temperature: 0.3, system: SYSTEM,
        messages: [{ role: "user", content: `Données de l'observatoire :\n${JSON.stringify(ctx)}\n\nDescription de la personne :\n${q}` }],
      }),
    });
    if (!r.ok) throw new Error(`modèle indisponible (${r.status})`);
    const out = await r.json();
    const text = (out.content ?? []).map((c: Json) => c.text ?? "").join("");
    const m = text.match(/\{[\s\S]*\}/);
    if (!m) throw new Error("réponse illisible");
    const raw = JSON.parse(m[0]);

    // Filtrage : seuls les identifiants qui existent dans les données publiées passent.
    const ideeIds = new Set(ctx.idees.map((i: Json) => i.id));
    const secIds = new Set(ctx.secteurs.map((s: Json) => s.id));
    const seen = new Set<string>();
    const idees = (Array.isArray(raw.idees) ? raw.idees : [])
      .filter((i: Json) => ideeIds.has(i.id) && !seen.has(String(i.id)) && seen.add(String(i.id)))
      .slice(0, 3).map((i: Json) => ({ id: String(i.id), raison: clip(i.raison, 400) }));
    const pistes = (Array.isArray(raw.pistes) ? raw.pistes : []).slice(0, 3).map((p: Json) => ({
      titre: clip(p.titre, 90), description: clip(p.description, 400),
      secteur: secIds.has(p.secteur) ? String(p.secteur) : "",
      appui: clip(p.appui, 300), a_verifier: clip(p.a_verifier, 300),
    })).filter((p: Json) => p.titre && p.description);
    return reply({ message: clip(raw.message, 400), idees, pistes, demo: ctx.donnees_de_demonstration }, 200, origin);
  } catch (e) {
    console.error(e);
    return reply({ erreur: "La recherche n'a pas abouti. Réessayez dans quelques instants." }, 502, origin);
  }
}


