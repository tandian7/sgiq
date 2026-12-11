# Analyses : règles et mise en œuvre

Le registre montre ce qui existe dans l'écosystème. Les analyses montrent ce qui manque : les secteurs peu couverts, les besoins signalés sans réponse et les financements disponibles qui ne trouvent pas preneur. C'est ce qui fait de StartupGuineeIQ un observatoire et non un simple annuaire.

Les analyses forment la troisième couche de l'observatoire, après le registre et les indicateurs. Elles reprennent, en version simplifiée, le projet AIO Hunter (veille entrepreneuriale par agents IA, cahier des charges de décembre 2026) : ce n'est pas un produit séparé mais une couche d'analyse au-dessus du référentiel.

## Déjà en place

- Table `analyses` (`data/analyses.csv`) et textes Markdown dans `data/analyses/`, décrits dans le [dictionnaire de données](dictionnaire-donnees.md). Types : note sectorielle, opportunité, panorama.
- Contrôles automatiques : source externe obligatoire, fichier présent, aucune fiche non publiée citée.
- Pages Analyses et page de chaque analyse, avec auteur, date, niveau de confiance, fiches citées, sources et signalement d'erreur.
- Indicateurs par secteur (actives, arrêts, financements, montants, création la plus récente), calculés par `scripts/build.py`.
- Rubrique **Idées** (inspirée d'IdeaBrowser) : table `idees`, fiches Markdown dans `data/idees/`, catalogue avec recherche, filtres (secteur, budget, clientèle) et tri, idée de la semaine sur l'accueil, fiche détaillée avec notes, caractéristiques et état du secteur dans le registre. Grille de notation publiée dans la méthodologie.

## Rédiger une idée

Structure de la fiche : le problème, l'idée, pourquoi maintenant (signaux sourcés), ce qui existe déjà (liens vers les fiches du registre), modèle économique, pourquoi ces notes, premiers pas, risques. Chaque note de 1 à 5 est justifiée dans la section « Pourquoi ces notes » selon la grille de la méthodologie. Le budget est un ordre de grandeur, jamais présenté comme une donnée.

## Rédiger une analyse

1. Écrire le texte dans `data/analyses/<id>.md`. Structure conseillée : ce que montre le registre, ce que disent les sources externes, lecture (précédée d'une citation `>` qui signale l'interprétation), hypothèses à vérifier, ce que nous suivrons.
2. Ajouter la ligne dans `data/analyses.csv`, avec les sources externes dans `data/sources.csv`.
3. Lancer `python scripts/validate.py`, puis ouvrir une pull request.

## Quand publier les premières analyses réelles

La publication d'analyses réelles dépend de la qualité du registre. Une analyse construite sur peu de fiches ne produit que des idées génériques. Il démarre seulement quand ces conditions sont réunies :

- lancement public effectué (phase 4 de la [roadmap](roadmap.md)) ;
- au moins 80 fiches vérifiées, sans données de démonstration ;
- référentiel des secteurs et des villes figé ;
- au moins une campagne trimestrielle de vérification réalisée.

## Entrées

**Le référentiel (source principale).** Les champs nécessaires existent déjà dans le schéma 0.2.0 :

| Donnée | Champs | Usage |
|---|---|---|
| Densité de l'offre | `startups.secteur_id`, `ville_id`, `categorie` | Secteurs et villes saturés ou vides |
| Dynamique | `annee_creation`, `date_ajout` | Secteurs en croissance ou à l'arrêt |
| Survie | `statut_activite`, `evenements` | Secteurs où les startups ferment |
| Financement | `financements` (type, montant, tour, financeurs) | Où va l'argent, ce qui n'est pas financé |
| Accompagnement | `accompagnements`, `organisations` | Programmes actifs et leurs thématiques |

**La veille externe.** Collectée automatiquement puis relue :

- presse économique guinéenne ;
- programmes et appels à projets des bailleurs (Banque mondiale, BAD, AFD, GIZ, PNUD, Enabel...) ;
- concours, incubateurs et accélérateurs ;
- marchés publics et appels d'offres ;
- statistiques publiques nationales quand elles sont accessibles.

Les champs suivants pourront être ajoutés au schéma plus tard, s'ils s'avèrent utiles : `probleme_adresse` et `clientele` (B2B, B2C, B2G) sur `startups`.

## Analyses

1. **Carte de couverture.** Nombre de startups actives par secteur et par ville, comparé à la taille ou au poids économique du secteur.
2. **Secteurs à risque.** Taux d'interruption et de fermeture par secteur.
3. **Flux de financement.** Montants et nombre d'opérations par secteur, part des subventions face aux investissements.
4. **Signaux de demande.** Appels à projets, programmes de bailleurs ou marchés publics qui visent un secteur peu couvert par les startups recensées.
5. **Comparaison régionale (plus tard).** Secteurs développés au Sénégal ou en Côte d'Ivoire et absents en Guinée.

## Format d'une analyse

Chaque analyse publiée suit le même format :

- titre et problème identifié ;
- signaux qui la justifient, chacun avec sa source ;
- startups existantes sur le sujet (liens vers leurs fiches) ;
- financements et programmes mobilisables ;
- risques et obstacles connus ;
- niveau de confiance (`eleve`, `moyen`, `faible`, même échelle que le registre) ;
- distinction explicite entre faits sourcés, estimations et hypothèses.

## Règles

Le module applique les mêmes exigences que le référentiel :

1. Aucun chiffre sans source. Un modèle de langage peut résumer et rédiger, jamais produire une donnée.
2. Les faits, les estimations et les hypothèses sont toujours séparés.
3. Chaque analyse est relue par une personne avant publication.
4. Une analyse n'est pas un conseil d'investissement : la mention figure sur chaque page.

## Mise en œuvre progressive

| Étape | Contenu | Outils |
|---|---|---|
| A. Indicateurs | Calculs automatiques à partir des CSV (couverture, survie, financements) | `build.py` (fait) |
| B. Veille | Collecte planifiée des sources externes, résumé et classement | GitHub Actions ou n8n, un modèle de langage |
| C. Publication | Une « Opportunité de la semaine » sur le site et sur @StartupGuineeIQ | Rédaction assistée, relue à la main |
| D. Mesure | Qui réagit : entrepreneurs, diaspora, incubateurs, bailleurs | Statistiques du site et des réseaux |
| E. Extension | Sénégal puis Côte d'Ivoire, si la méthode tient en Guinée | Même modèle de données |
| F. Offre | Notes sectorielles approfondies pour les institutions, si la demande est confirmée | À définir |

En V1, les analyses sont stockées dans des fichiers versionnés (`data/analyses.csv` et `data/analyses/`). Une table `signaux` pour la veille pourra être ajoutée à `schema/tables.json` à l'étape B.

## Indicateurs de réussite

| Indicateur | Cible après 3 mois de publication |
|---|---|
| Analyses publiées | 12 (une par semaine) |
| Part des signaux avec source primaire | 80 % |
| Prises de contact d'institutions ou d'incubateurs | Au moins 3 |
| Reprises ou citations des analyses | À suivre |

Si aucune institution ne réagit après trois mois, les analyses restent un contenu gratuit et l'étape F est abandonnée.
