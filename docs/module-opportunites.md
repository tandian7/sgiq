# Module Opportunités

Le registre montre ce qui existe dans l'écosystème. Le module Opportunités montre ce qui manque : les secteurs peu couverts, les besoins signalés sans réponse et les financements disponibles qui ne trouvent pas preneur. C'est ce qui distingue StartupGuineeIQ d'un simple annuaire.

Ce module reprend, en version simplifiée, le projet AIO Hunter (veille entrepreneuriale par agents IA, cahier des charges de décembre 2026). Il n'est pas un produit séparé mais une couche d'analyse au-dessus du référentiel.

## Quand le lancer

Le module dépend de la qualité du registre. Une analyse construite sur peu de fiches ne produit que des idées génériques. Il démarre seulement quand ces conditions sont réunies :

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

Les champs suivants pourront être ajoutés au schéma au démarrage du module, s'ils s'avèrent utiles : `probleme_adresse` et `clientele` (B2B, B2C, B2G) sur `startups`.

## Analyses

1. **Carte de couverture.** Nombre de startups actives par secteur et par ville, comparé à la taille ou au poids économique du secteur.
2. **Secteurs à risque.** Taux d'interruption et de fermeture par secteur.
3. **Flux de financement.** Montants et nombre d'opérations par secteur, part des subventions face aux investissements.
4. **Signaux de demande.** Appels à projets, programmes de bailleurs ou marchés publics qui visent un secteur peu couvert par les startups recensées.
5. **Comparaison régionale (plus tard).** Secteurs développés au Sénégal ou en Côte d'Ivoire et absents en Guinée.

## Sortie : la fiche opportunité

Chaque opportunité publiée suit le même format :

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
3. Chaque fiche opportunité est relue par une personne avant publication.
4. Une opportunité n'est pas un conseil d'investissement : la mention figure sur chaque fiche.

## Mise en œuvre progressive

| Étape | Contenu | Outils |
|---|---|---|
| A. Indicateurs | Calculs automatiques à partir des CSV (couverture, survie, financements) | Script Python, comme `build.py` |
| B. Veille | Collecte planifiée des sources externes, résumé et classement | GitHub Actions ou n8n, un modèle de langage |
| C. Publication | Une « Opportunité de la semaine » sur le site et sur @StartupGuineeIQ | Rédaction assistée, relue à la main |
| D. Mesure | Qui réagit : entrepreneurs, diaspora, incubateurs, bailleurs | Statistiques du site et des réseaux |
| E. Extension | Sénégal puis Côte d'Ivoire, si la méthode tient en Guinée | Même modèle de données |
| F. Offre | Notes sectorielles approfondies pour les institutions, si la demande est confirmée | À définir |

En V1, les opportunités sont stockées dans des fichiers CSV versionnés (`data/opportunites.csv`, `data/signaux.csv`), décrits dans `schema/tables.json` comme les autres tables.

## Indicateurs de réussite

| Indicateur | Cible après 3 mois de publication |
|---|---|
| Fiches opportunité publiées | 12 (une par semaine) |
| Part des signaux avec source primaire | 80 % |
| Prises de contact d'institutions ou d'incubateurs | Au moins 3 |
| Reprises ou citations des analyses | À suivre |

Si aucune institution ne réagit après trois mois, le module reste un contenu gratuit et l'étape F est abandonnée.
