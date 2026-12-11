/* StartupGuineeIQ : observatoire de l'écosystème startup guinéen, site statique alimenté par data/registre.json
   (généré par scripts/build.py). Trois couches, toujours séparées à l'écran : les faits (registre), les indicateurs
   (calculs sur les faits) et les analyses (interprétations signées). */
{
/* Dépôt GitHub : fixé à la publication par le workflow (balise sg-repo) */
const REPO = document.querySelector('meta[name="sg-repo"]')?.content || 'lansanacisse/sgiq';
/* Adresse de la fonction de recherche par IA (supabase/functions/idees-ia), fixée à la publication. Vide : la zone n'apparaît pas. */
const IA_URL = document.querySelector('meta[name="sg-ia"]')?.content || '';
const ISSUE = (template, title, body) => `https://github.com/${REPO}/issues/new?template=${template}&title=${encodeURIComponent(title)}${body ? '&body=' + encodeURIComponent(body) : ''}`;

const L = {
  statut_activite: { active: 'Active', interrompue: 'Activité interrompue', fermee: 'Fermée', inconnue: 'Statut inconnu' },
  statut_verification: { verifiee: 'Vérifiée', a_verifier: 'À vérifier', contestee: 'Contestée' },
  statut_financement: { aucune_levee_connue: 'Aucune levée connue', levee_documentee: 'Levée documentée', en_cours_declare: 'Levée en cours déclarée' },
  niveau_confiance: { eleve: 'Élevé', moyen: 'Moyen', faible: 'Faible' },
  type_financement: { investissement: 'Investissement', subvention: 'Subvention', prix: 'Prix ou concours', dette: 'Dette', autre: 'Autre' },
  tour: { pre_seed: 'pré-seed', seed: 'seed', serie_a: 'série A', serie_b: 'série B', serie_c_plus: 'série C ou plus', non_applicable: '', inconnu: 'tour non communiqué' },
  methode_verification: { entretien: 'entretien', verification_en_ligne: 'vérification en ligne', registre: 'registre officiel', tiers: 'confirmation par un tiers', visite: 'visite sur place' },
  type_source: { site_officiel: 'site officiel', registre: 'registre', communique: 'communiqué', presse: 'presse', entretien: 'entretien', incubateur: 'incubateur', reseau_professionnel: 'réseau professionnel', contribution: 'contribution', autre: 'autre' },
  champ: { ajout: 'Ajout au registre', statut_activite: 'Changement de statut', statut_verification: 'Vérification', financement: 'Financement' },
  categorie: { startup: 'Startup', projet_precoce: 'Projet précoce' },
  type_analyse: { note_sectorielle: 'Note sectorielle', opportunite: 'Opportunité', panorama: 'Panorama' },
  clientele: { b2c: 'Particuliers', b2b: 'Entreprises', b2g: 'Secteur public', mixte: 'Mixte' },
  modele_economique: { vente: 'Vente', abonnement: 'Abonnement', commission: 'Commission', service: 'Prestation de service', mixte: 'Mixte' },
  budget_demarrage: { moins_5k: 'Moins de 5 k$', '5k_25k': '5 à 25 k$', '25k_100k': '25 à 100 k$', plus_100k: 'Plus de 100 k$' },
  difficulte: { faible: 'Faible', moyenne: 'Moyenne', elevee: 'Élevée' }
};
const EVENT_FLAG = { ajout: 'fl-neu', statut_verification: 'fl-ok', financement: 'fl-info' };
const STATUS_FLAG = { active: 'fl-ok', interrompue: 'fl-warn', fermee: 'fl-bad', inconnue: 'fl-neu' };
const MO = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];

const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safeUrl = u => /^https?:\/\//.test(u || '') ? esc(u) : '#';
const ext = (href, text, cls) => `<a${cls ? ` class="${cls}"` : ''} href="${safeUrl(href)}" target="_blank" rel="noopener noreferrer">${text}<span class="sr"> (nouvel onglet)</span></a>`;
const lab = (k, v) => (L[k] && L[k][v] !== undefined) ? L[k][v] : v;
const PAYS = { GN: 'Guinée', FR: 'France', SN: 'Sénégal', CI: 'Côte d’Ivoire', ML: 'Mali', US: 'États-Unis', GB: 'Royaume-Uni', MA: 'Maroc', NG: 'Nigeria', GH: 'Ghana' };
const fdate = d => { if (!d) return ''; const p = d.split('-'); return (parseInt(p[2], 10) === 1 ? '1er' : parseInt(p[2], 10)) + ' ' + MO[parseInt(p[1], 10) - 1] + ' ' + p[0]; };
const usd = n => n >= 1e6 ? (n / 1e6).toFixed(1).replace('.0', '').replace('.', ',') + ' M$' : Math.round(n / 1000) + ' k$';
const money = (m, dev) => m == null ? '<span class="undisclosed">Non divulgué</span>' : dev === 'USD' ? usd(m) : new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(m) + ' ' + esc(dev);
const pct = v => v == null ? '–' : String(v).replace('.', ',') + ' %';
/* Comment une vérification a été faite : « Vérifiée en ligne le… », « Vérification en ligne » */
const VERIF_HOW = { entretien: 'par entretien', verification_en_ligne: 'en ligne', registre: 'au registre officiel', tiers: 'par un tiers', visite: 'lors d’une visite sur place' };
const VERIF_TITLE = { entretien: 'Vérification par entretien', verification_en_ligne: 'Vérification en ligne', registre: 'Vérification au registre officiel', tiers: 'Confirmation par un tiers', visite: 'Visite sur place' };
const status = s => `<span class="status st-${esc(s)}">${esc(lab('statut_activite', s))}</span>`;
const flag = (text, cls) => `<span class="flag ${cls}">${esc(text)}</span>`;
const kind = r => esc(lab('type_financement', r.type_financement)) + (lab('tour', r.tour) ? ', ' + esc(lab('tour', r.tour)) : '');
const srcLine = (list, prefix = true) => list && list.length ? `<p class="src">${prefix ? (list.length > 1 ? 'Sources : ' : 'Source : ') : ''}${list.map(s => (s.url ? ext(s.url, esc(s.titre)) : esc(s.titre)) + ` (${esc(lab('type_source', s.type))}${s.date_publication ? ', ' + fdate(s.date_publication) : ''})`).join(' ; ')}</p>` : '';
const chev = '<svg class="chev" aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>';
const searchIco = '<svg class="ico" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>';

let D = null;
const st = { q: '', secteur: '', statut: 'tous', ftype: '', fetat: '' };
const ETATS = [['', 'Toutes'], ['documente', 'Réalisées'], ['en_cours_declare', 'En cours']];
const view = document.getElementById('view');

/* Exceptions à signaler sur une fiche : le statut principal est affiché à part */
function flags(s) {
  const f = [];
  if (s.statut_verification !== 'verifiee') f.push(flag(lab('statut_verification', s.statut_verification), s.statut_verification === 'contestee' ? 'fl-bad' : 'fl-neu'));
  if (s.statut_financement === 'en_cours_declare') f.push(flag('En levée', 'fl-info'));
  if (s.a_actualiser) f.push(flag('À actualiser', 'fl-warn'));
  return f.length ? `<div class="flags">${f.join('')}</div>` : '';
}
const finLabel = s => {
  const done = s.financements.filter(r => r.statut === 'documente');
  if (!done.length) return 'aucune levée connue';
  const tot = done.reduce((a, r) => a + (r.montant_usd || 0), 0);
  const n = done.length + ' opération' + (done.length > 1 ? 's' : '');
  return tot ? `${usd(tot)} (${n})` : n;
};

/* Panneau de filtres du téléphone, commun au répertoire et aux financements */
const FILTER_BTN = '<button type="button" id="open-filters" class="filter-btn narrow-flex" aria-haspopup="dialog" aria-controls="fsheet"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M7 12h10M10 18h4"/></svg>Filtres<span class="n" id="fcount"></span></button>';
function bindSheet() {
  const sheet = document.getElementById('fsheet'), btn = document.getElementById('open-filters');
  btn.addEventListener('click', () => sheet.showModal());
  sheet.addEventListener('click', e => { if (e.target === sheet || e.target.closest('[data-close-sheet]')) sheet.close(); });
  sheet.addEventListener('close', () => btn.focus());
}
function setFilterCount(active) {
  const fc = document.getElementById('fcount'); if (fc) fc.textContent = active ? String(active) : '';
  const ob = document.getElementById('open-filters'); if (ob) ob.setAttribute('aria-label', active ? `Filtres, ${active} actif${active > 1 ? 's' : ''}` : 'Filtres');
}

/* Carte d'une startup (répertoire) */
const entryCard = s => `<li><a class="entry" href="#fiche-${esc(s.id)}">
   <div class="entry-head"><h2>${esc(s.nom)}</h2>${status(s.statut_activite)}</div>
   <p class="entry-meta">${esc(s.secteur)}, ${esc(s.ville)}${s.annee_creation ? ', créée en ' + s.annee_creation : ''}</p>
   <p class="entry-desc">${esc(s.description)}</p>${flags(s)}
   <p class="entry-foot"><span>Financement : <b>${finLabel(s)}</b></span><span>${s.date_derniere_verification ? 'Vérifiée le ' + fdate(s.date_derniere_verification) : 'Pas encore vérifiée'}</span></p></a></li>`;

/* Répertoire */
const STATUTS = [['tous', 'Toutes'], ['active', 'Actives'], ['levee', 'En levée'], ['interrompue', 'Interrompues'], ['fermee', 'Fermées']];
const matchStatut = (s, k) => k === 'tous' || (k === 'levee' ? s.statut_financement === 'en_cours_declare' : s.statut_activite === k);

function repertoire() {
  const S = D.startups;
  const opt = (arr, v, all) => `<option value="">${all}</option>` + arr.map(x => `<option value="${esc(x.id)}"${x.id === v ? ' selected' : ''}>${esc(x.libelle || x.nom)}</option>`).join('');
  const usedS = D.secteurs.filter(x => S.some(s => s.secteur_id === x.id));
  view.innerHTML = `<div class="stack">
  <div class="page-head"><div><h1 tabindex="-1">Registre des startups guinéennes</h1>
   <p class="intro">Les faits sur lesquels reposent les indicateurs et les analyses : chaque startup, son activité, ses financements et son statut, avec les sources et la date de la dernière vérification.</p></div>
   </div>
  <div class="filters" role="search">
   <label class="field grow">${searchIco}<span class="sr">Rechercher par nom, activité ou fondateur</span><input id="q" type="search" placeholder="Rechercher" value="${esc(st.q)}" autocomplete="off"></label>
   <label class="field wide-flex"><span class="label">Secteur</span><select id="secteur" data-k="secteur">${opt(usedS, st.secteur, 'Tous les secteurs')}</select>${chev}</label>
   <div class="seg wide-flex" role="group" aria-label="Filtrer par statut">${STATUTS.map(x => `<button type="button" data-statut="${x[0]}" aria-pressed="false">${x[1]}</button>`).join('')}</div>
   ${FILTER_BTN}
  </div>
  <div class="toolbar">
   <div class="result"><span id="rc" aria-live="polite"></span><button type="button" id="reset" class="linkbtn">Réinitialiser les filtres</button></div></div>
  <ul class="entries" id="list"></ul><p class="empty" id="empty" hidden>Aucune startup ne correspond à ces filtres.</p>
  <dialog id="fsheet" class="sheet" aria-labelledby="fs-title">
   <div class="sheet-head"><h2 id="fs-title">Filtrer les startups</h2><button type="button" class="linkbtn" data-close-sheet>Fermer</button></div>
   <label class="sheet-field"><span>Situation</span><span class="field"><select id="mstatut" data-k="statut">${STATUTS.map(x => `<option value="${x[0]}"${st.statut === x[0] ? ' selected' : ''}>${x[1]}</option>`).join('')}</select>${chev}</span></label>
   <label class="sheet-field"><span>Secteur</span><span class="field"><select id="msecteur" data-k="secteur">${opt(usedS, st.secteur, 'Tous les secteurs')}</select>${chev}</span></label>
   <div class="sheet-foot"><button type="button" class="btn" id="mreset">Réinitialiser</button><button type="button" class="btn primary" id="mshow" data-close-sheet></button></div>
  </dialog></div>`;
  document.getElementById('q').addEventListener('input', e => { st.q = e.target.value; list(); });
  view.querySelectorAll('select[data-k]').forEach(sel => sel.addEventListener('change', e => { st[e.target.dataset.k] = e.target.value; syncControls(); list(); }));
  document.getElementById('mreset').addEventListener('click', () => { Object.assign(st, { secteur: '', statut: 'tous' }); syncControls(); list(); });
  bindSheet();
  list();
}
/* Les filtres existent en deux présentations (barre sur ordinateur, panneau sur téléphone) : on garde les deux en phase */
function syncControls() {
  view.querySelectorAll('select[data-k]').forEach(sel => { sel.value = st[sel.dataset.k]; });
  const q = document.getElementById('q'); if (q && q.value !== st.q) q.value = st.q;
}
function list() {
  const q = st.q.trim().toLowerCase();
  const f = D.startups.filter(s => (!st.secteur || s.secteur_id === st.secteur) && matchStatut(s, st.statut) &&
    (!q || [s.nom, s.description, ...s.fondateurs.map(x => x.nom)].join(' ').toLowerCase().includes(q)));
  document.querySelectorAll('[data-statut]').forEach(b => { const on = b.dataset.statut === st.statut; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  const mst = document.getElementById('mstatut'); if (mst) mst.value = st.statut;
  setFilterCount((st.statut !== 'tous') + !!st.secteur);
  document.getElementById('list').innerHTML = f.map(entryCard).join('');
  document.getElementById('empty').hidden = f.length > 0;
  document.getElementById('rc').textContent = f.length + ' fiche' + (f.length > 1 ? 's' : '') + ' sur ' + D.startups.length;
  const ms = document.getElementById('mshow'); if (ms) ms.textContent = f.length ? `Voir ${f.length} fiche${f.length > 1 ? 's' : ''}` : 'Aucune fiche';
  document.getElementById('reset').hidden = !(st.q.trim() || st.secteur || st.statut !== 'tous');
}

/* Fiche */
function fiche(id) {
  const s = D.startups.find(x => x.id === id);
  if (!s) { view.innerHTML = `<div class="stack"><h1 tabindex="-1">Fiche introuvable</h1><p>Cette fiche n’existe pas ou n’est pas encore publiée.</p><p><a class="btn" href="#explorer">Retour au registre</a></p></div>`; return; }
  const last = s.verifications[0];
  const meta = [s.secteur, s.ville === s.region ? s.ville : `${s.ville} (région de ${s.region})`, s.annee_creation && 'créée en ' + s.annee_creation].filter(Boolean).map(esc).join(', ');
  const facts = [['Raison sociale', s.raison_sociale], ['Forme juridique', s.forme_juridique], ['Pays d’immatriculation', PAYS[s.pays_immatriculation] || s.pays_immatriculation], ['RCCM', s.rccm],
    ['Date d’immatriculation', fdate(s.date_creation_juridique)], ['Effectif', s.effectif], ...(s.categorie !== 'startup' ? [['Catégorie', lab('categorie', s.categorie)]] : [])];
  const known = facts.filter(f => f[1]), missing = facts.filter(f => !f[1]).map(f => f[0] === 'RCCM' ? f[0] : f[0].toLowerCase());
  const links = [s.site_web && ext(s.site_web, 'Site officiel'), s.linkedin_url && ext(s.linkedin_url, 'LinkedIn'), s.x_url && ext(s.x_url, 'X'), s.facebook_url && ext(s.facebook_url, 'Facebook'), s.instagram_url && ext(s.instagram_url, 'Instagram')].filter(Boolean);
  if (!links.length) missing.unshift('site web et réseaux sociaux');
  // Un événement « vérification » le même jour qu'une ligne de vérification fait doublon : on garde la vérification
  const vDates = new Set(s.verifications.map(v => v.date));
  const hist = [...s.verifications.filter(v => v !== last).map(v => ({ date: v.date, html: `<p><b>${esc(VERIF_TITLE[v.methode] || 'Vérification')}</b></p><p>${esc(v.resume)}</p><p class="small mute">Statut constaté : ${esc(lab('statut_activite', v.statut_constate))}</p>${srcLine(v.sources)}` })),
    ...s.evenements.filter(e => !(e.champ === 'statut_verification' && vDates.has(e.date))).map(e => ({ date: e.date, html: `<p><b>${esc(lab('champ', e.champ))}</b></p><p>${esc(e.motif)}</p>${srcLine(e.sources)}` }))]
    .sort((a, b) => a.date < b.date ? 1 : -1);
  const body = `Fiche : ${s.nom} (${location.origin}${location.pathname}#fiche-${s.id})\n\nInformation à corriger :\n\nValeur correcte :\n\nSource (lien ou explication) :\n`;
  view.innerHTML = `<div class="stack">
  <nav class="crumbs" aria-label="Fil d’Ariane"><a href="#explorer">Registre</a><span aria-hidden="true">/</span><span aria-current="page">${esc(s.nom)}</span></nav>
  <header class="fiche-head"><h1 tabindex="-1">${esc(s.nom)}</h1><p class="mute">${meta}</p><p class="lead">${esc(s.description)}</p>
   ${links.length ? `<p class="links">${links.join('')}</p>` : ''}${srcLine(s.sources)}</header>
  <div class="fiche">
   <aside class="side" aria-label="Statut et vérification">
    <div class="panel">${status(s.statut_activite)}${flags(s)}
     ${last ? `<p>${esc(last.resume)}</p>${s.statut_verification === 'verifiee' ? `<p class="small mute">Vérifiée ${esc(VERIF_HOW[last.methode] || '')} le ${fdate(last.date)}.</p>` : ''}` : '<p class="mute">Cette fiche n’a pas encore été vérifiée.</p>'}
     ${s.a_actualiser ? '<p class="small">La dernière vérification date de plus de 6 mois : la fiche est à actualiser.</p>' : ''}
     <dl class="kv"><dt>Niveau de confiance</dt><dd>${esc(lab('niveau_confiance', s.niveau_confiance))}</dd></dl>
     <div><dl class="kv"><dt>Complétude</dt><dd>${pct(s.completude)}</dd></dl><div class="meter" aria-hidden="true"><i style="width:${Number(s.completude) || 0}%"></i></div></div>
     <p class="note">Dans le registre depuis le ${fdate(s.date_ajout)}.</p></div>
    ${ext(ISSUE('correction.yml', 'Correction : ' + s.nom, body), 'Signaler une information incorrecte', 'btn')}
    <p class="small">Vous dirigez cette startup ? ${ext(ISSUE('revendication.yml', 'Revendication de fiche : ' + s.nom), 'Revendiquer la fiche')}</p>
   </aside>
   <div class="fiche-main">
    <section class="section"><h2>Entreprise</h2>
     ${known.length ? `<dl class="facts">${known.map(f => `<div><dt>${f[0]}</dt><dd>${esc(f[1])}</dd></div>`).join('')}</dl>` : ''}
     ${missing.length ? `<p class="note">Non renseigné : ${esc(missing.join(', '))}.</p>` : ''}</section>
    <section class="section"><h2>Fondateurs</h2>${s.fondateurs.length ? `<ul class="rows">${s.fondateurs.map(f => `<li><div><p><b>${esc(f.nom)}</b>, ${esc(f.role)}</p>${srcLine(f.sources)}</div>${f.linkedin_url ? ext(f.linkedin_url, 'LinkedIn') : ''}</li>`).join('')}</ul>` : '<p class="mute">Fondateurs non renseignés.</p>'}</section>
    <section class="section"><div class="section-head"><h2>Financements</h2><span class="small mute">${esc(lab('statut_financement', s.statut_financement))}</span></div>
     ${s.financements.length ? `<ul class="rows">${s.financements.map(r => `<li><div><p><b>${kind(r)}</b>, ${fdate(r.date)}${r.statut === 'en_cours_declare' ? ' ' + flag('En cours', 'fl-info') : ''}</p><p class="small mute">${esc(r.investisseurs.join(', ') || 'Financeurs non communiqués')}</p>${r.notes ? `<p class="small">${esc(r.notes)}</p>` : ''}${srcLine(r.sources)}</div><span class="amount">${money(r.montant, r.devise)}</span></li>`).join('')}</ul>` : '<p class="mute">Cela ne signifie pas que l’entreprise n’a jamais levé de fonds.</p>'}</section>
    ${s.accompagnements.length ? `<section class="section"><h2>Accompagnement</h2><ul class="rows">${s.accompagnements.map(a => `<li><div><p><b>${esc(a.organisation)}</b>${a.programme ? ', ' + esc(a.programme) : ''}${a.annee ? ' (' + a.annee + ')' : ''}</p>${srcLine(a.sources)}</div></li>`).join('')}</ul></section>` : ''}
    ${s.analyses && s.analyses.length ? `<section class="section"><h2>Analyses qui citent cette startup</h2><ul class="rows">${s.analyses.map(a => `<li><a href="#analyse-${esc(a.id)}">${esc(a.titre)}</a></li>`).join('')}</ul><p class="note">Les analyses sont des interprétations publiées par l’observatoire. Elles n’engagent pas l’entreprise.</p></section>` : ''}
    ${s.idees && s.idees.length ? `<section class="section"><h2>Idées d’entreprise liées</h2><ul class="rows">${s.idees.map(x => `<li><a href="#idee-${esc(x.id)}">${esc(x.titre)}</a></li>`).join('')}</ul><p class="note">Pistes publiées par l’observatoire, qui citent cette startup comme acteur existant ou comme expérience à étudier.</p></section>` : ''}
    <section class="section"><h2>Historique</h2>${hist.length ? `<ol class="tl">${hist.map(h => `<li><p class="when">${fdate(h.date)}</p>${h.html}</li>`).join('')}</ol>` : '<p class="mute">Aucun autre événement enregistré.</p>'}</section>
   </div></div></div>`;
}

/* Financements */
function financements() {
  const R = D.financements;
  const done = R.filter(r => r.statut === 'documente');
  const tot = done.reduce((a, r) => a + (r.montant_usd || 0), 0);
  const known = done.filter(r => r.montant != null).length;
  const types = [...new Set(R.map(r => r.type_financement))];
  view.innerHTML = `<div class="stack">
  <div><h1 tabindex="-1">Financements documentés</h1><p class="intro">Investissements, subventions, prix et dette, chacun avec sa source. Montants dans leur devise d’origine, totaux en dollars US.</p></div>
  <p class="summary">Montant total documenté : <b>${usd(tot)}</b>${known < done.length ? ` (${done.length - known} opération${done.length - known > 1 ? 's' : ''} sans montant connu)` : ''}.</p>
  <div class="toolbar with-btn">
   <div class="filters wide-flex">
    <label class="field"><span class="label">Type</span><select id="ftype" data-k="ftype"><option value="">Tous les types</option>${types.map(t => `<option value="${esc(t)}">${esc(lab('type_financement', t))}</option>`).join('')}</select>${chev}</label>
    <div class="seg" role="group" aria-label="Filtrer par état">${ETATS.map(x => `<button type="button" data-fetat="${x[0]}" aria-pressed="false">${x[1]}</button>`).join('')}</div>
   </div>
   <div class="result"><span id="frc" aria-live="polite"></span><button type="button" id="freset" class="linkbtn">Réinitialiser</button></div>${FILTER_BTN}</div>
  <dialog id="fsheet" class="sheet" aria-labelledby="fs-title">
   <div class="sheet-head"><h2 id="fs-title">Filtrer les financements</h2><button type="button" class="linkbtn" data-close-sheet>Fermer</button></div>
   <label class="sheet-field"><span>État</span><span class="field"><select id="mfetat" data-k="fetat">${ETATS.map(x => `<option value="${x[0]}">${x[1]}</option>`).join('')}</select>${chev}</span></label>
   <label class="sheet-field"><span>Type</span><span class="field"><select id="mftype" data-k="ftype"><option value="">Tous les types</option>${types.map(t => `<option value="${esc(t)}">${esc(lab('type_financement', t))}</option>`).join('')}</select>${chev}</span></label>
   <div class="sheet-foot"><button type="button" class="btn" id="mreset">Réinitialiser</button><button type="button" class="btn primary" id="mshow" data-close-sheet></button></div>
  </dialog>
  <div class="scroll"><table class="rtable"><caption class="sr">Opérations de financement, de la plus récente à la plus ancienne</caption>
  <thead><tr><th scope="col">Date</th><th scope="col">Startup</th><th scope="col">Type</th><th scope="col" class="num">Montant</th><th scope="col">Financeurs</th><th scope="col">Source</th></tr></thead><tbody id="rounds"></tbody></table></div></div>`;
  view.querySelectorAll('select[data-k]').forEach(sel => sel.addEventListener('change', e => { st[e.target.dataset.k] = e.target.value; rounds(); }));
  document.getElementById('mreset').addEventListener('click', () => { st.ftype = ''; st.fetat = ''; rounds(); });
  bindSheet();
  rounds();
}
function rounds() {
  const R = D.financements, f = R.filter(r => (!st.ftype || r.type_financement === st.ftype) && (!st.fetat || r.statut === st.fetat));
  document.querySelectorAll('[data-fetat]').forEach(b => { const on = b.dataset.fetat === st.fetat; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  syncControls();
  const label = n => n + ' opération' + (n > 1 ? 's' : '');
  document.getElementById('frc').textContent = `${label(f.length)} sur ${R.length}`;
  document.getElementById('freset').hidden = !(st.ftype || st.fetat);
  document.getElementById('mshow').textContent = f.length ? `Voir ${label(f.length)}` : 'Aucune opération';
  setFilterCount(!!st.ftype + !!st.fetat);
  document.getElementById('rounds').innerHTML = f.map(r => `<tr>
   <td data-l="Date" class="nowrap mute">${fdate(r.date)}</td><td data-l="Startup"><a href="#fiche-${esc(r.startup_id)}"><b>${esc(r.startup)}</b></a></td>
   <td data-l="Type">${kind(r)}${r.statut === 'en_cours_declare' ? ' ' + flag('En cours', 'fl-info') : ''}</td><td data-l="Montant" class="num"><b>${money(r.montant, r.devise)}</b></td>
   <td data-l="Financeurs">${esc(r.investisseurs.join(', ')) || '<span class="mute">Non communiqués</span>'}</td><td data-l="Source">${srcLine(r.sources, false)}</td></tr>`).join('');
}

/* Indicateurs */
function indicateurs() {
  const I = D.indicateurs;
  const quality = [['Fiches vérifiées', pct(I.taux_verification), `${I.fiches_verifiees} sur ${I.fiches_publiees} fiches publiées`],
    ['Complétude moyenne', pct(I.taux_completude), 'Part des champs essentiels renseignés'],
    ['Fiches avec une source primaire', pct(I.taux_sources_primaires), 'Entreprise, registre officiel ou financeur'],
    ['Fiches à actualiser', I.fiches_a_actualiser, 'Fiches actives vérifiées il y a plus de 6 mois'],
    ['Délai moyen de validation', I.delai_moyen_validation_jours == null ? '–' : I.delai_moyen_validation_jours + ' jours', 'De l’ajout au registre à la première vérification']];
  const scope = [['Startups identifiées', I.startups_identifiees, 'Publiées ou non'], ['Fiches publiées', I.fiches_publiees, 'Fiches suffisamment documentées'],
    ['Projets précoces', I.projets_precoces, 'Sans activité identifiable, comptés à part'], ['En levée', I.en_levee, 'Levée en cours déclarée par l’entreprise']];
  const table = (rows, cap) => `<table class="rtable ind"><caption class="sr">${cap}</caption><thead><tr><th scope="col">Indicateur</th><th scope="col" class="num">Valeur</th><th scope="col">Ce qu’il mesure</th></tr></thead><tbody>${rows.map(r => `<tr><td data-l="Indicateur">${r[0]}</td><td data-l="Valeur" class="num"><b>${r[1]}</b></td><td data-l="Mesure" class="mute">${r[2]}</td></tr>`).join('')}</tbody></table>`;
  const bars = (rows, total) => `<ul class="bars">${rows.map(([l, v, shown]) => `<li class="bar"><span>${esc(l)}</span><span class="track" aria-hidden="true"><span class="fill" style="width:${total ? Math.max(1, Math.round(v / total * 100)) : 0}%"></span></span><span class="num">${shown ?? v}</span></li>`).join('')}</ul>`;
  const by = {}; D.financements.filter(r => r.statut === 'documente').forEach(r => { const y = r.date.slice(0, 4); by[y] = (by[y] || 0) + (r.montant_usd || 0); });
  const yRows = Object.keys(by).sort().map(y => [y, by[y], usd(by[y])]);
  const secTable = `<div class="scroll"><table class="rtable"><caption class="sr">Indicateurs par secteur</caption>
   <thead><tr><th scope="col">Secteur</th><th scope="col" class="num">Actives</th><th scope="col" class="num">Arrêts</th><th scope="col" class="num">Financements</th><th scope="col" class="num">Montant documenté</th><th scope="col" class="num">Création la plus récente</th></tr></thead>
   <tbody>${I.par_secteur.map(x => `<tr${x.fiches ? '' : ' class="mute"'}><td data-l="Secteur"><b>${esc(x.libelle)}</b></td><td data-l="Actives" class="num">${x.actives}</td><td data-l="Arrêts" class="num">${x.arrets}</td>
   <td data-l="Financements" class="num">${x.operations}${x.subventions_prix ? ` <span class="small mute">(dont ${x.subventions_prix} subv. ou prix)</span>` : ''}</td><td data-l="Montant" class="num">${x.montant_usd ? usd(x.montant_usd) : '–'}</td><td data-l="Dernière création" class="num">${x.derniere_creation || '–'}</td></tr>`).join('')}</tbody></table></div>`;
  view.innerHTML = `<div class="stack">
  <div><h1 tabindex="-1">Indicateurs</h1><p class="intro">Des calculs automatiques sur les fiches publiées, sans interprétation. Chacun peut les refaire à partir des <a href="data/registre.json" download>données ouvertes</a>.</p></div>
  <section class="stack" id="secteurs" tabindex="-1"><div><h2>Par secteur</h2><p class="small mute">Startups établies publiées. Les arrêts regroupent les activités interrompues et les fermetures constatées. Montants en dollars US, opérations réalisées uniquement.</p></div>${secTable}</section>
  <section class="stack"><h2>Qualité des données</h2>${table(quality, 'Indicateurs de qualité des données')}</section>
  <section class="stack"><h2>Périmètre</h2>${table(scope, 'Périmètre du registre')}</section>
  <div class="cols">
   <section class="stack"><h2>Statut d’activité</h2>${bars(Object.entries(I.par_statut_activite).map(([k, v]) => [lab('statut_activite', k), v]), I.fiches_publiees)}</section>
   <section class="stack"><div><h2>Montants documentés par année</h2><p class="small mute">Contre-valeur en dollars US, opérations réalisées uniquement.</p></div>${bars(yRows, Math.max(0, ...yRows.map(r => r[1])))}</section>
  </div>
  <section class="stack" id="evolutions" tabindex="-1"><div><h2>Évolutions</h2><p class="small mute">Chaque changement, du plus récent au plus ancien, avec sa preuve.</p></div>${evolutionsList()}</section>
  </div>`;
}

/* Évolutions */
function evolutionsList() {
  const E = D.evenements;
  return E.length ? `<ol class="tl">${E.map(e => `<li><p class="when">${fdate(e.date)}</p><p class="flags">${flag(lab('champ', e.champ), e.champ === 'statut_activite' ? (STATUS_FLAG[e.nouvelle_valeur] || 'fl-neu') : (EVENT_FLAG[e.champ] || 'fl-neu'))}<a href="#fiche-${esc(e.startup_id)}"><b>${esc(e.startup)}</b></a></p><p>${esc(e.motif)}</p>${srcLine(e.sources)}</li>`).join('')}</ol>` : '<p class="empty">Aucun événement enregistré.</p>';
}

/* Accueil : l'observatoire et ses trois couches */
const analyseCard = a => `<li><a class="entry" href="#analyse-${esc(a.id)}">
   <div class="entry-head"><span class="flag fl-info">${esc(lab('type_analyse', a.type_analyse))}</span><span class="small mute">${fdate(a.date_mise_a_jour || a.date_publication)}</span></div>
   <h2>${esc(a.titre)}</h2>
   <p class="entry-desc">${esc(a.resume)}</p>
   ${a.secteurs.length ? `<p class="entry-foot"><span>${a.secteurs.map(x => esc(x.libelle)).join(', ')}</span></p>` : ''}</a></li>`;
function accueil() {
  const I = D.indicateurs, A = D.analyses, E = D.evenements.slice(0, 4);
  const key = [[I.startups_actives, 'startups actives', '#explorer'], [I.secteurs_couverts, 'secteurs couverts', '#indicateurs'],
    [I.financements_documentes, 'opérations de financement', '#financements'], [usd(I.total_documente_usd), 'financements documentés', '#financements']];
  view.innerHTML = `<div class="stack home">
  <header class="hero"><h1 tabindex="-1">L’observatoire de l’écosystème startup guinéen</h1>
   <p class="lead">Qui crée quoi, qui finance quoi, et ce qui manque encore. Des faits vérifiés et sourcés, des indicateurs calculés sur ces faits, et des analyses signées qui les interprètent.</p>
   <p class="cta"><a class="btn primary" href="#idees">Parcourir les idées</a><a class="btn" href="#explorer">Parcourir le registre</a></p></header>
  <ul class="keys" aria-label="Chiffres clés">${key.map(k => `<li><a href="${k[2]}"><b>${k[0]}</b><span>${k[1]}</span></a></li>`).join('')}</ul>
  ${D.idees.length ? `<section class="stack"><div class="section-head"><h2>Idée de la semaine</h2><a href="#idees">Toutes les idées</a></div><ul class="entries ideas">${ideeCard(D.idees[0], true)}</ul></section>` : ''}
  <section class="stack"><div class="section-head"><h2>Dernières analyses</h2><a href="#analyses">Toutes les analyses</a></div>
   ${A.length ? `<ul class="entries">${A.slice(0, 3).map(analyseCard).join('')}</ul>` : '<p class="empty">Les premières analyses seront publiées prochainement.</p>'}</section>
  <section class="stack"><h2>Trois niveaux d’information, jamais mélangés</h2>
   <ol class="layers">
    <li><a href="#explorer"><span class="layer-n">1</span><b>Le registre</b><span>Les faits : startups, fondateurs, financements et statut d’activité. Chaque information a une source et une date de vérification.</span></a></li>
    <li><a href="#indicateurs"><span class="layer-n">2</span><b>Les indicateurs</b><span>Des calculs automatiques sur les faits, par secteur et dans le temps. Aucune interprétation.</span></a></li>
    <li><a href="#analyses"><span class="layer-n">3</span><b>Les analyses</b><span>Des lectures signées et datées : état d’un secteur, besoins peu couverts. Les hypothèses y sont toujours séparées des faits.</span></a></li>
   </ol></section>
  <section class="stack"><div class="section-head"><h2>Derniers changements dans le registre</h2><a href="#evolutions">Tout l’historique</a></div>
   ${E.length ? `<ol class="tl">${E.map(e => `<li><p class="when">${fdate(e.date)}</p><p class="flags">${flag(lab('champ', e.champ), e.champ === 'statut_activite' ? (STATUS_FLAG[e.nouvelle_valeur] || 'fl-neu') : (EVENT_FLAG[e.champ] || 'fl-neu'))}<a href="#fiche-${esc(e.startup_id)}"><b>${esc(e.startup)}</b></a></p><p>${esc(e.motif)}</p></li>`).join('')}</ol>` : '<p class="empty">Aucun changement enregistré.</p>'}</section>
  </div>`;
}

/* Analyses */
function analyses() {
  const A = D.analyses;
  view.innerHTML = `<div class="stack">
  <div><h1 tabindex="-1">Analyses</h1><p class="intro">Des lectures de l’écosystème fondées sur le registre et sur des sources publiques : état d’un secteur, besoins peu couverts, panoramas. Chaque analyse est signée et datée, et sépare les faits des hypothèses. Aucune ne constitue un conseil d’investissement. Pour des pistes concrètes, voir les <a href="#idees">idées d’entreprise</a>.</p></div>
  ${A.length ? `<ul class="entries">${A.map(analyseCard).join('')}</ul>` : '<p class="empty">Aucune analyse publiée pour l’instant.</p>'}
  </div>`;
}
function analyse(id) {
  const a = D.analyses.find(x => x.id === id);
  if (!a) { view.innerHTML = `<div class="stack"><h1 tabindex="-1">Analyse introuvable</h1><p>Cette analyse n’existe pas ou n’est plus publiée.</p><p><a class="btn" href="#analyses">Toutes les analyses</a></p></div>`; return; }
  const body = `Analyse : ${a.titre} (${location.origin}${location.pathname}#analyse-${a.id})\n\nPassage à corriger :\n\nCorrection proposée :\n\nSource (lien ou explication) :\n`;
  view.innerHTML = `<div class="stack">
  <nav class="crumbs" aria-label="Fil d’Ariane"><a href="#analyses">Analyses</a><span aria-hidden="true">/</span><span aria-current="page">${esc(a.titre)}</span></nav>
  <article class="prose analyse">
   <p class="flags"><span class="flag fl-info">${esc(lab('type_analyse', a.type_analyse))}</span>${a.secteurs.map(x => flag(x.libelle, 'fl-neu')).join('')}</p>
   <h1 tabindex="-1">${esc(a.titre)}</h1>
   <p class="lead">${esc(a.resume)}</p>
   <p class="small mute">${esc(a.auteur)}, publié le ${fdate(a.date_publication)}${a.date_mise_a_jour ? `, mis à jour le ${fdate(a.date_mise_a_jour)}` : ''}. Niveau de confiance : ${esc(lab('niveau_confiance', a.niveau_confiance)).toLowerCase()}.</p>
   <div class="analyse-body">${a.html}</div>
   ${a.startups.length ? `<h2>Fiches citées</h2><ul>${a.startups.map(x => `<li><a href="#fiche-${esc(x.id)}">${esc(x.nom)}</a></li>`).join('')}</ul>` : ''}
   <h2>Sources</h2>${a.sources.length ? `<ul class="srcs">${a.sources.map(x => `<li>${x.url ? ext(x.url, esc(x.titre)) : esc(x.titre)} <span class="mute">(${esc(lab('type_source', x.type))}${x.editeur ? ', ' + esc(x.editeur) : ''}${x.date_publication ? ', ' + fdate(x.date_publication) : ''})</span></li>`).join('')}</ul>` : ''}
   <p class="note">Les faits tirés du registre renvoient aux fiches, qui donnent leurs propres sources. Cette analyse est une interprétation publiée par l’observatoire : elle ne constitue ni une recommandation ni un conseil d’investissement.</p>
   <p>${ext(ISSUE('correction.yml', 'Correction : ' + a.titre, body), 'Signaler une erreur dans cette analyse', 'btn')}</p>
  </article></div>`;
}

/* Idées : catalogue de fiches rédigées et notées (à la manière d'IdeaBrowser, pour la Guinée) */
const NOTES = [['demande', 'Demande', 'Preuves que le besoin existe'], ['concurrence', 'Concurrence', 'Espace laissé par les acteurs existants'],
  ['faisabilite', 'Faisabilité', 'Facilité à lancer avec des moyens locaux'], ['financement', 'Financement', 'Subventions, programmes et investisseurs accessibles']];
const pips = n => `<span class="pips" aria-hidden="true">${[1, 2, 3, 4, 5].map(k => `<i${k <= n ? ' class="on"' : ''}></i>`).join('')}</span>`;
const noteFr = n => String(n).replace('.', ',');
const ideeCard = (i, big) => `<li${big ? ' class="feat"' : ''}><a class="entry idea-card" href="#idee-${esc(i.id)}">
   <div class="flags">${big ? flag('Idée de la semaine', 'fl-ok') : ''}${flag(i.secteur, 'fl-neu')}${flag(lab('budget_demarrage', i.budget_demarrage), 'fl-info')}</div>
   <h2>${esc(i.titre)}</h2><p class="entry-desc">${esc(i.accroche)}</p>
   <ul class="mini-notes">${NOTES.map(([k, l]) => `<li><span>${l}</span>${pips(i.notes[k])}<span class="sr">${i.notes[k]} sur 5</span></li>`).join('')}</ul>
   <p class="entry-foot"><span>Note globale : <b>${noteFr(i.note_globale)} / 5</b></span><span>${i.villes.length ? esc(i.villes.map(v => v.nom).join(', ')) : 'Tout le pays'}</span></p></a></li>`;
const ist = { q: '', secteur: '', budget: '', clientele: '', tri: 'recentes' };
const fold = t => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
function idees() {
  const I = D.idees;
  const opts = (k, vals, all) => `<option value="">${all}</option>` + vals.map(v => `<option value="${esc(v)}"${ist[k] === v ? ' selected' : ''}>${esc(lab(k, v))}</option>`).join('');
  const secs = D.secteurs.filter(x => I.some(i => i.secteur_id === x.id));
  view.innerHTML = `<div class="stack">
  <div><h1 tabindex="-1">Idées d’entreprise en Guinée</h1><p class="intro">Des besoins documentés et une façon d’y répondre. Chaque idée s’appuie sur des sources publiques et sur le registre, et elle est notée selon une <a href="#methodologie-idees">grille publique</a> : demande, concurrence, faisabilité, financement.</p></div>
  ${IA_URL ? `<form class="panel ia" id="ia-form">
   <label for="ia-q"><b>Décrivez-vous, l’IA cherche pour vous</b><span class="small mute">Vos compétences, votre ville, votre budget, ce qui vous intéresse.</span></label>
   <textarea id="ia-q" rows="3" maxlength="600" placeholder="Ex. : Je suis infirmière à Kankan, j’ai environ 3 000 dollars et je voudrais lancer une activité dans la santé.">${esc(ist.ia || '')}</textarea>
   <div class="ia-foot"><span class="small mute">Votre texte est envoyé à un service d’IA pour la réponse, sans être conservé. N’y mettez ni nom ni information personnelle.</span><button type="submit" class="btn primary" id="ia-go">Trouver des idées</button></div>
  </form>
  <div id="ia-res" class="stack" aria-live="polite"></div>
  <h2>Parcourir le catalogue</h2>` : ''}
  <div class="filters ifilters" role="search">
   <label class="field grow">${searchIco}<span class="sr">Rechercher une idée</span><input id="iq" type="search" placeholder="Rechercher : élevage, paiement, école, Labé…" value="${esc(ist.q)}" autocomplete="off"></label>
   <label class="field"><span class="label">Secteur</span><select data-ik="secteur"><option value="">Tous les secteurs</option>${secs.map(x => `<option value="${esc(x.id)}"${ist.secteur === x.id ? ' selected' : ''}>${esc(x.libelle)}</option>`).join('')}</select>${chev}</label>
   <label class="field"><span class="label">Budget</span><select data-ik="budget">${opts('budget_demarrage', Object.keys(D.definitions.budget_demarrage), 'Tous les budgets').replace(/budget_demarrage/g, 'budget')}</select>${chev}</label>
   <label class="field"><span class="label">Clientèle</span><select data-ik="clientele">${opts('clientele', Object.keys(D.definitions.clientele), 'Tous les clients')}</select>${chev}</label>
  </div>
  <div class="toolbar"><div class="result"><span id="irc" aria-live="polite"></span></div>
   <div class="seg" role="group" aria-label="Trier">${[['recentes', 'Plus récentes'], ['notes', 'Mieux notées']].map(x => `<button type="button" data-itri="${x[0]}" aria-pressed="false">${x[1]}</button>`).join('')}</div></div>
  <ul class="entries ideas" id="ilist"></ul><p class="empty" id="iempty" hidden>Aucune idée ne correspond à ces critères pour l’instant.</p>
  <p class="note">Les idées sont des pistes publiées par l’observatoire. Les budgets sont des ordres de grandeur et les notes reflètent les preuves disponibles à la date de publication. Rien ici ne constitue un conseil d’investissement.</p>
  </div>`;
  // Les options de budget ont leurs libellés propres
  view.querySelector('select[data-ik="budget"]').innerHTML = `<option value="">Tous les budgets</option>` + Object.keys(D.definitions.budget_demarrage).map(v => `<option value="${esc(v)}"${ist.budget === v ? ' selected' : ''}>${esc(lab('budget_demarrage', v))}</option>`).join('');
  document.getElementById('iq').addEventListener('input', e => { ist.q = e.target.value; ideesList(); });
  view.querySelectorAll('select[data-ik]').forEach(sel => sel.addEventListener('change', e => { ist[e.target.dataset.ik] = e.target.value; ideesList(); }));
  const form = document.getElementById('ia-form');
  if (form) {
    form.addEventListener('submit', e => { e.preventDefault(); iaAsk(); });
    document.getElementById('ia-q').addEventListener('input', e => { ist.ia = e.target.value; });
    if (ist.iaHtml) document.getElementById('ia-res').innerHTML = ist.iaHtml;
  }
  ideesList();
}
/* Recherche par IA : la fonction ne renvoie que des identifiants d'idées et de secteurs vérifiés ; tout le reste est affiché comme texte */
async function iaAsk() {
  const q = (ist.ia || '').trim(), out = document.getElementById('ia-res'), btn = document.getElementById('ia-go');
  if (q.length < 10) { out.innerHTML = '<p class="small">Décrivez votre profil ou votre projet en une ou deux phrases.</p>'; return; }
  btn.disabled = true; btn.textContent = 'Recherche…';
  out.innerHTML = '<p class="mute" role="status">L’IA compare votre profil au catalogue et aux données du registre…</p>';
  try {
    const r = await fetch(IA_URL, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ q }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.erreur || 'La recherche n’a pas abouti.');
    const sec = id => (D.secteurs.find(x => x.id === id) || {}).libelle;
    const ideas = j.idees.map(x => ({ i: D.idees.find(d => d.id === x.id), raison: x.raison })).filter(x => x.i);
    let html = j.message ? `<p class="lead-s">${esc(j.message)}</p>` : '';
    if (ideas.length) html += `<section class="stack"><h2>Idées du catalogue pour vous</h2><ul class="entries ideas">${ideas.map(x => ideeCard(x.i).replace('</a></li>', `<p class="why"><b>Pourquoi pour vous :</b> ${esc(x.raison)}</p></a></li>`)).join('')}</ul></section>`;
    if (j.pistes.length) html += `<section class="stack"><div><h2>Pistes à explorer</h2><p class="ia-warn">Pistes générées par l’IA à partir des chiffres du registre. Elles n’ont pas été vérifiées ni notées par l’observatoire.</p></div>
      <ul class="entries">${j.pistes.map(p => `<li><div class="entry"><div class="flags">${p.secteur ? flag(sec(p.secteur), 'fl-neu') : ''}${flag('Générée par IA', 'fl-warn')}</div><h2>${esc(p.titre)}</h2><p class="entry-desc">${esc(p.description)}</p>
       ${p.appui ? `<p class="small"><b>Ce que montrent les données :</b> ${esc(p.appui)}</p>` : ''}${p.a_verifier ? `<p class="small"><b>À vérifier :</b> ${esc(p.a_verifier)}</p>` : ''}
       ${p.secteur ? `<p class="entry-foot"><a href="#idees" data-iasec="${esc(p.secteur)}">Voir les idées du secteur</a></p>` : ''}</div></li>`).join('')}</ul></section>`;
    if (!ideas.length && !j.pistes.length && !j.message) html = '<p class="empty">Aucune idée ne correspond pour l’instant. Essayez de préciser votre ville, votre budget ou vos compétences.</p>';
    out.innerHTML = ist.iaHtml = html;
  } catch (err) {
    out.innerHTML = `<p class="empty">${esc(err.message)}</p>`;
  } finally { btn.disabled = false; btn.textContent = 'Trouver des idées'; }
}
function ideesList() {
  const words = fold(ist.q).split(/[^a-z0-9]+/).filter(w => w.length > 2);
  const text = i => fold([i.titre, i.accroche, i.secteur, i.villes.map(v => v.nom + ' ' + v.region).join(' '), i.html.replace(/<[^>]+>/g, ' ')].join(' '));
  let f = D.idees.filter(i => (!ist.secteur || i.secteur_id === ist.secteur) && (!ist.budget || i.budget_demarrage === ist.budget) &&
    (!ist.clientele || i.clientele === ist.clientele) && (!words.length || words.every(w => text(i).includes(w))));
  if (ist.tri === 'notes') f = [...f].sort((a, b) => b.note_globale - a.note_globale);
  document.querySelectorAll('[data-itri]').forEach(b => { const on = b.dataset.itri === ist.tri; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  const pristine = !words.length && !ist.secteur && !ist.budget && !ist.clientele && ist.tri === 'recentes';
  document.getElementById('ilist').innerHTML = f.map((i, k) => ideeCard(i, pristine && k === 0)).join('');
  document.getElementById('iempty').hidden = f.length > 0;
  document.getElementById('irc').textContent = f.length + ' idée' + (f.length > 1 ? 's' : '') + ' sur ' + D.idees.length;
}
function idee(id) {
  const i = D.idees.find(x => x.id === id);
  if (!i) { view.innerHTML = `<div class="stack"><h1 tabindex="-1">Idée introuvable</h1><p>Cette idée n’existe pas ou n’est plus publiée.</p><p><a class="btn" href="#idees">Toutes les idées</a></p></div>`; return; }
  const x = D.indicateurs.par_secteur.find(p => p.id === i.secteur_id) || {};
  const present = new Set(D.startups.filter(s => s.secteur_id === i.secteur_id && s.statut_activite === 'active').map(s => s.region));
  const absent = [...new Set(D.villes.map(v => v.region))].filter(r => !present.has(r));
  const facts = [['Clientèle', lab('clientele', i.clientele)], ['Modèle économique', lab('modele_economique', i.modele_economique)], ['Budget pour tester', lab('budget_demarrage', i.budget_demarrage)],
    ['Difficulté', lab('difficulte', i.difficulte)], ['Où', i.villes.length ? i.villes.map(v => v.nom).join(', ') : 'Tout le pays']];
  const body = `Idée : ${i.titre} (${location.origin}${location.pathname}#idee-${i.id})\n\nPassage à corriger :\n\nCorrection proposée :\n\nSource (lien ou explication) :\n`;
  view.innerHTML = `<div class="stack">
  <nav class="crumbs" aria-label="Fil d’Ariane"><a href="#idees">Idées</a><span aria-hidden="true">/</span><span aria-current="page">${esc(i.titre)}</span></nav>
  <header class="fiche-head"><p class="flags">${flag(i.secteur, 'fl-neu')}${flag(lab('budget_demarrage', i.budget_demarrage), 'fl-info')}</p><h1 tabindex="-1">${esc(i.titre)}</h1><p class="lead">${esc(i.accroche)}</p>
   <p class="small mute">${esc(i.auteur)}, publié le ${fdate(i.date_publication)}${i.date_mise_a_jour ? `, mis à jour le ${fdate(i.date_mise_a_jour)}` : ''}. Niveau de confiance : ${esc(lab('niveau_confiance', i.niveau_confiance)).toLowerCase()}.</p></header>
  <div class="fiche">
   <aside class="side" aria-label="Notes et caractéristiques">
    <div class="panel">
     <div class="score-head"><b>${noteFr(i.note_globale)}</b><span>/ 5<br>note globale</span></div>
     <ul class="notes">${NOTES.map(([k, l, d]) => `<li><div><b>${l}</b><span>${d}</span></div><div class="nv">${pips(i.notes[k])}<span>${i.notes[k]}/5</span></div></li>`).join('')}</ul>
     <dl class="facts idea-facts">${facts.map(f => `<div><dt>${f[0]}</dt><dd>${esc(f[1])}</dd></div>`).join('')}</dl>
    </div>
    <div class="panel">
     <p><b>${esc(i.secteur)} dans le registre</b></p>
     <dl class="kv"><dt>Startups actives</dt><dd>${x.actives ?? '–'}</dd></dl><dl class="kv"><dt>Arrêts</dt><dd>${x.arrets ?? '–'}</dd></dl>
     <dl class="kv"><dt>Financements documentés</dt><dd>${x.operations ?? '–'}${x.montant_usd ? ' (' + usd(x.montant_usd) + ')' : ''}</dd></dl>
     <p class="small mute">Régions sans startup active : ${absent.length ? esc(absent.join(', ')) : 'aucune'}.</p>
     <p class="small"><a href="#indicateurs">Tous les indicateurs par secteur</a></p>
    </div>
    ${ext(ISSUE('correction.yml', 'Correction : ' + i.titre, body), 'Signaler une erreur', 'btn')}
   </aside>
   <div class="fiche-main"><article class="prose analyse">
    <div class="analyse-body">${i.html}</div>
    ${i.startups.length ? `<h2>Fiches du registre liées</h2><ul>${i.startups.map(s => `<li><a href="#fiche-${esc(s.id)}">${esc(s.nom)}</a></li>`).join('')}</ul>` : ''}
    ${i.analyses.length ? `<h2>Analyses liées</h2><ul>${i.analyses.map(a => `<li><a href="#analyse-${esc(a.id)}">${esc(a.titre)}</a></li>`).join('')}</ul>` : ''}
    <h2>Sources</h2><ul class="srcs">${i.sources.map(x => `<li>${x.url ? ext(x.url, esc(x.titre)) : esc(x.titre)} <span class="mute">(${esc(lab('type_source', x.type))}${x.editeur ? ', ' + esc(x.editeur) : ''}${x.date_publication ? ', ' + fdate(x.date_publication) : ''})</span></li>`).join('')}</ul>
    <p class="note">Cette idée est une piste publiée par l’observatoire, pas une étude de marché. Le budget est un ordre de grandeur et les notes reflètent les preuves disponibles à la date de publication. Vérifiez sur le terrain avant d’investir.</p>
   </article></div></div></div>`;
}

/* Méthodologie */
function methodologie() {
  const d = D.definitions;
  const defs = k => `<dl class="defs">${Object.entries(d[k]).map(([v, t]) => `<dt>${esc(lab(k, v)).replace(/^./, c => c.toUpperCase())}</dt><dd>${esc(t)}</dd>`).join('')}</dl>`;
  view.innerHTML = `<article class="prose">
  <h1 tabindex="-1">Méthodologie</h1>
  <p>Comment les startups sont choisies, comment chaque information est vérifiée, comment les analyses sont produites et ce que signifie chaque statut.</p>
  <h2>Trois niveaux d’information</h2>
  <ol><li><b>Le registre</b> rassemble des faits : chaque information a une source et une date de vérification.</li>
  <li><b>Les indicateurs</b> sont calculés automatiquement à partir des fiches publiées. Ils ne contiennent aucune interprétation et chacun peut les refaire à partir des données ouvertes.</li>
  <li><b>Les analyses</b> interprètent ces faits et des sources publiques. Elles sont signées, datées et séparent toujours les faits des hypothèses.</li></ol>
  <p>Ces niveaux restent séparés : une fiche ne contient jamais d’opinion, et une analyse ne modifie jamais une fiche.</p>
  <h2>Ce que nous recensons</h2>
  <p>Une startup est une entreprise qui a une activité innovante identifiable et une ambition de croissance reproductible. Les PME traditionnelles, associations, ONG et projets étudiants n’en font pas partie. Les projets sans activité identifiable sont classés à part, comme projets précoces.</p>
  <h2>Nos règles</h2>
  <ul><li><b>Traçabilité.</b> Chaque information importante a une source et une date de vérification.</li>
  <li><b>Neutralité.</b> Visibilité médiatique, activité réelle et réussite commerciale sont des choses distinctes.</li>
  <li><b>Actualisation.</b> Au-delà de 6 mois sans vérification, une fiche active est signalée « à actualiser ».</li></ul>
  <h2>Comment sont produites les analyses</h2>
  <ul><li><b>Faits sourcés.</b> Un chiffre vient du registre ou d’une source publique citée. Aucun chiffre n’est estimé sans être présenté comme tel.</li>
  <li><b>Hypothèses signalées.</b> Ce qui relève de l’interprétation est présenté comme tel, avec ce qui permettrait de le confirmer ou de l’infirmer.</li>
  <li><b>Relecture humaine.</b> Des outils automatiques peuvent aider à la veille et à la rédaction, mais chaque analyse est relue avant publication.</li>
  <li><b>Pas de conseil.</b> Une analyse ne recommande pas d’investir dans une entreprise et ne note aucune startup.</li></ul>
  <h2>Types d’analyse</h2>${defs('type_analyse')}
  <h2 id="notation" tabindex="-1">Comment les idées sont notées</h2>
  <p>Chaque idée reçoit quatre notes de 1 à 5, justifiées dans sa fiche. La note globale est leur moyenne.</p>
  <dl class="defs"><dt>Demande</dt><dd>1 : aucune preuve publique du besoin. 3 : une source crédible. 5 : plusieurs sources indépendantes ou un financeur qui cible ce besoin.</dd>
  <dt>Concurrence</dt><dd>1 : marché saturé. 3 : quelques acteurs, souvent informels. 5 : aucune offre recensée.</dd>
  <dt>Faisabilité</dt><dd>1 : capitaux, technologie ou autorisations hors de portée d’une petite équipe. 3 : équipe et partenaires nécessaires. 5 : lançable seul, avec des moyens locaux.</dd>
  <dt>Financement</dt><dd>1 : aucun financement identifié. 3 : un programme ou un financeur actif dans le secteur. 5 : plusieurs sources de financement ciblant ce besoin.</dd></dl>
  <h2>Budget de démarrage</h2>${defs('budget_demarrage')}
  <p class="small mute">Le budget est un ordre de grandeur pour tester l’idée, pas une donnée vérifiée.</p>
  <h2>Difficulté</h2>${defs('difficulte')}
  <h2>Statut d’activité</h2>${defs('statut_activite')}
  <p class="small mute">Une absence d’information récente ne constitue jamais une preuve de fermeture.</p>
  <h2>Statut de vérification</h2>${defs('statut_verification')}
  <h2>Niveau de confiance</h2>${defs('niveau_confiance')}
  <h2>Types de financement</h2>${defs('type_financement')}
  <p class="small mute">« Aucune levée connue » ne veut pas dire que l’entreprise n’a jamais levé de fonds. Aucun montant n’est publié sans source.</p>
  <h2>Autres termes</h2>
  <dl class="defs"><dt>En levée</dt><dd>Levée de fonds annoncée par l’entreprise comme en cours, pas encore finalisée. Son montant n’entre dans les totaux qu’une fois l’opération réalisée et sourcée.</dd>
  <dt>Complétude</dt><dd>Part des informations essentielles renseignées sur la fiche : description, secteur, ville, année de création, site web, forme juridique, effectif, page LinkedIn et fondateurs.</dd>
  <dt>À actualiser</dt><dd>Fiche active dont la dernière vérification date de plus de 6 mois.</dd></dl>
  <h2>Données</h2>
  <p>L’ensemble des données, indicateurs et analyses est téléchargeable librement sous licence CC BY 4.0 (voir les <a href="#cgu">conditions d’utilisation</a>) : <a href="data/registre.json" download>télécharger les données (JSON)</a>.</p>
  <h2>Contribuer</h2>
  <p>Pour corriger ou compléter le registre, passez par la page <a href="#contact">Contact</a>. Toute contribution est vérifiée avant publication.</p>
  </article>`;
}

/* À propos */
function apropos() {
  view.innerHTML = `<article class="prose">
  <h1 tabindex="-1">À propos</h1>
  <p>StartupGuineeIQ est un observatoire indépendant de l’écosystème startup guinéen. Il recense les startups créées en Guinée ou actives sur le marché guinéen, mesure leur évolution et publie des analyses sur les secteurs, les financements et les besoins encore peu couverts.</p>
  <h2>Pourquoi un observatoire</h2>
  <p>Les informations sur les startups guinéennes sont dispersées : articles, réseaux sociaux, listes de concours, pages d’incubateurs. Elles sont rarement datées et presque jamais vérifiées. Il est donc difficile de savoir quels secteurs se développent, où va l’argent et quels besoins restent sans réponse. L’observatoire part des faits vérifiés pour répondre à ces questions.</p>
  <h2>Ce que nous faisons</h2>
  <ul><li>Tenir un <a href="#explorer">registre</a> des startups, de leurs financements et de leur statut, chaque information avec sa source.</li>
  <li>Calculer des <a href="#indicateurs">indicateurs</a> par secteur et dans le temps à partir de ce registre.</li>
  <li>Publier des <a href="#analyses">analyses</a> signées et datées, qui séparent les faits des hypothèses.</li>
  <li>Ouvrir les données sous licence libre, pour que chacun puisse vérifier et réutiliser.</li></ul>
  <h2>Ce que nous ne faisons pas</h2>
  <ul><li>Noter ou classer les startups.</li>
  <li>Donner des conseils d’investissement.</li>
  <li>Laisser une entreprise payer pour figurer au registre, modifier sa fiche ou orienter une analyse.</li></ul>
  <h2>En savoir plus</h2>
  <p>La façon dont les informations sont collectées et vérifiées, et dont les analyses sont produites, est décrite dans la <a href="#methodologie">méthodologie</a>. Pour toute question, consultez la page <a href="#contact">contact</a>.</p>
  </article>`;
}

/* Contact */
function contact() {
  const hasMail = typeof SG_CONTACT === 'string' && SG_CONTACT;
  const write = hasMail
    ? `<p><a href="mailto:${SG_CONTACT}">${SG_CONTACT}</a></p>
  <p>Pour une question sur le registre, une demande presse ou partenariat, l’exercice de vos droits sur vos données personnelles, ou un signalement confidentiel. Nous répondons en général sous 7 jours.</p>`
    : `<ul><li>Pour une question, une demande presse ou partenariat, ${ext(`https://github.com/${REPO}/issues/new/choose`, 'ouvrez une demande sur GitHub')} ;</li>
  <li>pour une demande confidentielle (données personnelles, contenu illicite), ouvrez une demande en écrivant seulement « Demande confidentielle », sans aucun détail : nous vous indiquerons comment nous la transmettre en privé.</li></ul>`;
  view.innerHTML = `<article class="prose">
  <h1 tabindex="-1">Contact</h1>
  <h2>Écrire à l’équipe</h2>
  ${write}
  <h2>Corriger ou compléter le registre</h2>
  <p>Ces demandes passent par des formulaires sur GitHub, pour garder une trace de chaque modification. Ils sont <b>publics</b> : n’y indiquez aucune information personnelle.</p>
  <ul><li>${ext(ISSUE('nouvelle-startup.yml', 'Nouvelle startup : '), 'Proposer une startup')}</li>
  <li>${ext(ISSUE('correction.yml', 'Correction : '), 'Signaler une information incorrecte')}</li>
  <li>${ext(ISSUE('revendication.yml', 'Revendication de fiche : '), 'Revendiquer la fiche de votre startup')}</li></ul>
  <h2 id="signalements" tabindex="-1">Gestion des signalements</h2>
  ${LEGAL_PARTS.signalements ? sub(LEGAL_PARTS.signalements.html).split('écrivez à ' + SG_MAIL).join(hasMail ? 'écrivez à l’adresse ci-dessus' : 'utilisez la demande confidentielle décrite plus haut') : ''}
  </article>`;
}

const VIEWS = { accueil, idees, analyses, explorer: repertoire, financements, indicateurs, methodologie, 'a-propos': apropos, contact };
const TITLES = { accueil: 'Accueil', idees: 'Idées d’entreprise', analyses: 'Analyses', explorer: 'Registre des startups', financements: 'Financements', indicateurs: 'Indicateurs', methodologie: 'Méthodologie', 'a-propos': 'À propos', contact: 'Contact' };
const HOME_TITLE = 'StartupGuineeIQ, observatoire de l’écosystème startup guinéen';
/* Anciennes adresses : elles ouvrent la page qui contient désormais la section, à la bonne place */
const ALIASES = { 'methodologie-idees': ['methodologie', 'notation'], registre: ['explorer'], repertoire: ['explorer'], evolutions: ['indicateurs', 'evolutions'], signalements: ['contact', 'signalements'], cookies: ['confidentialite', 'cookies'], 'propriete-intellectuelle': ['cgu', 'licence'] };
/* Pages légales (assets/legal.js) : des pages de texte, qui ne dépendent pas des données du registre */
const LEGAL_PARTS = typeof sgLegal === 'function' ? sgLegal(ext) : {};
/* Une section intégrée dans une autre page : ses titres descendent d'un niveau */
function sub(html) { return html.replace(/<(\/?)h2>/g, '<$1h3>'); }
const LEGAL = {};
if (LEGAL_PARTS['mentions-legales']) {
  LEGAL['mentions-legales'] = LEGAL_PARTS['mentions-legales'];
  LEGAL.confidentialite = { title: LEGAL_PARTS.confidentialite.title, html: LEGAL_PARTS.confidentialite.html + `<h2 id="cookies" tabindex="-1">Cookies</h2>${sub(LEGAL_PARTS.cookies.html)}` };
  LEGAL.cgu = { title: LEGAL_PARTS.cgu.title, html: LEGAL_PARTS.cgu.html + `<h2 id="licence" tabindex="-1">Propriété intellectuelle et licence</h2>${sub(LEGAL_PARTS['propriete-intellectuelle'].html)}<p><a href="data/registre.json">Télécharger les données du registre (JSON)</a></p>` };
}
Object.entries(LEGAL).forEach(([k, p]) => {
  TITLES[k] = p.title;
  VIEWS[k] = () => { view.innerHTML = `<article class="prose legal"><h1 tabindex="-1">${p.title}</h1><p class="small mute">Dernière mise à jour : ${SG_LEGAL_UPDATED}</p>${p.html}</article>`; };
});
let first = true;
function route() {
  const raw = location.hash.slice(1) || 'accueil';
  const [h, anchor] = ALIASES[raw] || [raw];
  const v = h.startsWith('fiche-') ? 'fiche' : h.startsWith('analyse-') ? 'analyse' : h.startsWith('idee-') ? 'idee' : (VIEWS[h] ? h : 'accueil');
  document.querySelectorAll('#nav a, .drawer-nav a').forEach(a => {
    const on = a.dataset.v === v || (v === 'fiche' && a.dataset.v === 'explorer') || (v === 'analyse' && a.dataset.v === 'analyses') || (v === 'idee' && a.dataset.v === 'idees') || (a.dataset.v === h);
    a.classList.toggle('on', on);
    if (a.dataset.v === v) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  if (v === 'fiche') { const s = D.startups.find(x => x.id === h.slice(6)); fiche(h.slice(6)); document.title = (s ? s.nom : 'Fiche introuvable') + ' | StartupGuineeIQ'; }
  else if (v === 'idee') { const i = D.idees.find(x => x.id === h.slice(5)); idee(h.slice(5)); document.title = (i ? i.titre : 'Idée introuvable') + ' | StartupGuineeIQ'; }
  else if (v === 'analyse') { const a = D.analyses.find(x => x.id === h.slice(8)); analyse(h.slice(8)); document.title = (a ? a.titre : 'Analyse introuvable') + ' | StartupGuineeIQ'; }
  else { VIEWS[v](); document.title = v === 'accueil' ? HOME_TITLE : TITLES[v] + ' | StartupGuineeIQ'; }
  // Au changement de vue : retour en haut et focus sur le titre, pour le clavier et les lecteurs d'écran
  const target = anchor && document.getElementById(anchor);
  if (target) { target.scrollIntoView(); target.focus({ preventScroll: true }); }
  else if (!first) { window.scrollTo(0, 0); const h1 = view.querySelector('h1'); if (h1) h1.focus({ preventScroll: true }); }
  first = false;
}

document.addEventListener('click', e => {
  const s = e.target.closest('[data-iasec]');
  if (s) { e.preventDefault(); ist.secteur = s.dataset.iasec; const sel = view.querySelector('select[data-ik="secteur"]'); if (sel) { sel.value = ist.secteur; ideesList(); document.getElementById('ilist').scrollIntoView({ behavior: 'smooth' }); } return; }
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.statut !== undefined) { st.statut = b.dataset.statut; list(); }
  else if (b.dataset.fetat !== undefined) { st.fetat = b.dataset.fetat; rounds(); }
  else if (b.dataset.itri !== undefined) { ist.tri = b.dataset.itri; ideesList(); }
  else if (b.id === 'freset') { st.ftype = ''; st.fetat = ''; rounds(); }
  else if (b.id === 'reset') {
    Object.assign(st, { q: '', secteur: '', statut: 'tous' });
    syncControls(); list(); document.getElementById('q').focus();
  }
});
window.addEventListener('hashchange', route);

/* Menu latéral (téléphone) : dialog modal, donc focus piégé et touche Échap gérés par le navigateur */
const drawer = document.getElementById('drawer'), menuBtn = document.getElementById('menu-btn');
menuBtn.addEventListener('click', () => { drawer.showModal(); menuBtn.setAttribute('aria-expanded', 'true'); });
drawer.addEventListener('click', e => { if (e.target === drawer || e.target.closest('[data-close-drawer]')) drawer.close(); });
drawer.addEventListener('close', () => menuBtn.setAttribute('aria-expanded', 'false'));
// Si l'écran s'élargit (rotation), le menu n'a plus lieu d'être
matchMedia('(min-width: 601px)').addEventListener('change', e => { if (e.matches && drawer.open) drawer.close(); });

fetch('data/registre.json', { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error('erreur ' + r.status); return r.json(); }).then(data => {
  D = data;
  document.getElementById('demo').hidden = !D.contient_demo;
  route();
}).catch(err => {
  view.innerHTML = `<div class="stack"><h1>Les données n’ont pas pu être chargées</h1><p>${esc(err.message)}. Réessayez dans quelques instants. En local, lancez <code>python -m http.server -d site</code> après <code>python scripts/build.py</code>.</p></div>`;
});
/* Fonctions partagées avec l'assistant (assets/assistant.js) */
window.SGA = { get D() { return D; }, esc, fdate, usd, lab };
}
