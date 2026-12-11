# StartupGuineeIQ

Observatoire indépendant de l'écosystème startup guinéen. Trois couches, toujours séparées :

1. **Le registre** : les faits. Startups, fondateurs, financements et statut d'activité, chaque information avec sa source et sa date de vérification.
2. **Les indicateurs** : des calculs automatiques sur ces faits, par secteur et dans le temps, sans interprétation.
3. **Les analyses** : des lectures signées et datées (état d'un secteur, besoins peu couverts) qui séparent toujours les faits des hypothèses.

La rubrique **Idées** publie, à la manière d'IdeaBrowser, des idées d'entreprise adaptées à la Guinée : problème, solution, pourquoi maintenant, ce qui existe déjà (fiches du registre), modèle économique, budget pour tester, premiers pas, risques, et quatre notes justifiées (demande, concurrence, faisabilité, financement). La plus récente est mise en avant sur l'accueil. Une [recherche par IA](docs/recherche-ia.md), facultative, propose aux visiteurs les idées qui correspondent à leur profil.

Site : https://lansanacisse.github.io/sgiq/

> Les données actuelles sont fictives (démonstration). Elles seront remplacées par le référentiel réel avant le lancement.

## Lancer en local

Python 3.10 ou plus, sans dépendance.

```bash
python scripts/validate.py          # vérifie les données
python scripts/build.py             # prépare les données du site
python -m http.server -d site 8000  # http://localhost:8000
```

## Modifier les données

Les données sont des fichiers CSV dans `data/`. Leur format est décrit dans le [dictionnaire de données](docs/dictionnaire-donnees.md).

Les idées sont déclarées dans `data/idees.csv` (secteur, villes, clientèle, modèle, budget, difficulté, notes de 1 à 5) et leur fiche est un fichier Markdown dans `data/idees/`. Les analyses sont déclarées dans `data/analyses.csv` et leur texte est un fichier Markdown dans `data/analyses/` (titres `##`, listes, liens, citations `>` pour signaler une interprétation). Voir le [module Analyses](docs/module-opportunites.md).

1. Modifier les CSV en suivant le [protocole de vérification](docs/protocole-verification.md).
2. Vérifier que `python scripts/validate.py` affiche 0 erreur.
3. Ouvrir une pull request. Une fois fusionnée, le site se met à jour tout seul.

Pour proposer une startup ou signaler une erreur sans toucher aux fichiers : [ouvrir une issue](https://github.com/lansanacisse/sgiq/issues/new/choose).

## Documentation

- [Ce qu'est une startup guinéenne](docs/definition-startup.md)
- [Protocole de vérification](docs/protocole-verification.md)
- [Dictionnaire de données](docs/dictionnaire-donnees.md)
- [Roadmap](docs/roadmap.md)
- [Analyses : règles et mise en œuvre](docs/module-opportunites.md)
- [Recherche d'idées par IA : fonctionnement et déploiement](docs/recherche-ia.md)

## Licence

Les données du registre sont publiées sous licence [CC BY 4.0](data/LICENCE.md).
