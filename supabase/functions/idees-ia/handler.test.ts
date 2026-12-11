// Tests de la fonction idees-ia, sans appel réel à l'API : le modèle et les données sont simulés.
// Lancer : deno test --allow-net --allow-env --allow-read supabase/functions/idees-ia/
// Pas de dépendance externe : une comparaison simple suffit ici.
function assertEquals(a: unknown, b: unknown) {
  if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`attendu ${JSON.stringify(b)}, obtenu ${JSON.stringify(a)}`);
}

const DATA = JSON.parse(await Deno.readTextFile(new URL("../../../site/data/registre.json", import.meta.url)));
let llmReply = "";
const llm = Deno.serve({ port: 8791, onListen() {} }, () =>
  Response.json({ content: [{ type: "text", text: llmReply }] }));
const site = Deno.serve({ port: 8792, onListen() {} }, () => Response.json(DATA));

Deno.env.set("ANTHROPIC_API_KEY", "test");
Deno.env.set("SITE_ORIGIN", "https://exemple.github.io");
Deno.env.set("DATA_URL", "http://localhost:8792/registre.json");
Deno.env.set("LLM_URL", "http://localhost:8791/v1/messages");
Deno.env.set("MAX_PER_HOUR", "3");
const { handle } = await import("./handler.ts");

const ask = (q: unknown, origin = "https://exemple.github.io", ip = "1.1.1.1") =>
  handle(new Request("http://f/", { method: "POST", headers: { origin, "content-type": "application/json", "x-forwarded-for": ip }, body: JSON.stringify({ q }) }));

Deno.test("filtre les identifiants inventés et garde les bons", async () => {
  const realId = DATA.idees[0].id;
  llmReply = "Voici : " + JSON.stringify({
    message: "Deux pistes pour vous.",
    idees: [{ id: realId, raison: "Budget adapté." }, { id: "idee-inventee", raison: "x" }, { id: realId, raison: "doublon" }],
    pistes: [{ titre: "Piste", description: "Desc.", secteur: "agritech", appui: "2 actives", a_verifier: "Terrain" },
      { titre: "Autre", description: "Desc.", secteur: "secteur-invente", appui: "", a_verifier: "" }],
  });
  const r = await ask("Je suis agronome à Labé avec 10 000 dollars.");
  assertEquals(r.status, 200);
  const j = await r.json();
  assertEquals(j.idees.map((i: { id: string }) => i.id), [realId]);
  assertEquals(j.pistes.length, 2);
  assertEquals(j.pistes[1].secteur, "");
});

Deno.test("refuse une origine inconnue, une question trop courte et une réponse illisible", async () => {
  assertEquals((await ask("Je veux créer une entreprise.", "https://autre.site", "2.2.2.2")).status, 403);
  assertEquals((await ask("court", undefined, "3.3.3.3")).status, 400);
  llmReply = "pas de JSON";
  assertEquals((await ask("Je veux créer une entreprise à Conakry.", undefined, "4.4.4.4")).status, 502);
});

Deno.test("limite le nombre de questions par adresse", async () => {
  llmReply = JSON.stringify({ message: "ok", idees: [], pistes: [] });
  const codes = [];
  for (let k = 0; k < 4; k++) codes.push((await ask("Je veux créer une entreprise à Kindia.", undefined, "5.5.5.5")).status);
  assertEquals(codes, [200, 200, 200, 429]);
});

Deno.test({ name: "arrêt des serveurs simulés", sanitizeResources: false, sanitizeOps: false, fn: async () => {
  await llm.shutdown();
  await site.shutdown();
} });
