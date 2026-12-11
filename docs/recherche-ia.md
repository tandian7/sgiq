# Recherche d'idées par IA

Sur la page Idées, un visiteur décrit son profil (compétences, ville, budget, centres d'intérêt). Une fonction serveur compare cette description au catalogue d'idées et aux indicateurs du registre, puis renvoie :

- au plus trois idées du catalogue, avec la raison pour laquelle elles conviennent ;
- au plus trois pistes nouvelles, marquées « Générée par IA », appuyées sur les chiffres du registre et accompagnées de ce qu'il faut vérifier.

Tant que la fonction n'est pas déployée, la zone n'apparaît pas et le site fonctionne comme avant.

## Garde-fous

- La fonction n'envoie au modèle que des données déjà publiques (`registre.json`).
- Les identifiants d'idées et de secteurs renvoyés par le modèle sont vérifiés : un identifiant inconnu est retiré.
- Les pistes sont affichées comme du texte, signalées comme non vérifiées, et ne sont jamais enregistrées dans le catalogue.
- Rien n'est conservé : ni la question, ni la réponse.
- Seule l'origine du site est autorisée, la question est limitée à 600 caractères et à 10 questions par heure et par adresse IP (garde-fou par instance, à compléter par un plafond de dépense chez le fournisseur).

## Déploiement

Le code est dans `supabase/functions/idees-ia/` (`index.ts` point d'entrée, `handler.ts` logique, `handler.test.ts` tests). Il faut un compte Supabase (gratuit) et une clé d'API Anthropic.

1. Créer une clé sur console.anthropic.com et **fixer un plafond de dépense mensuel** (Billing, limits).
2. Installer la CLI Supabase, puis, depuis la racine du dépôt :

   ```bash
   supabase login
   supabase link --project-ref <identifiant-du-projet>
   supabase secrets set ANTHROPIC_API_KEY=<clé> \
     SITE_ORIGIN=https://tandian7.github.io \
     DATA_URL=https://tandian7.github.io/sgiq/data/registre.json
   supabase functions deploy idees-ia --no-verify-jwt
   ```

   `--no-verify-jwt` est nécessaire : le site est public et n'envoie pas de jeton Supabase. La protection repose sur l'origine autorisée et la limite de questions.
3. Dans le dépôt GitHub, Settings, Secrets and variables, Actions, onglet Variables : créer `SG_IA_URL` avec l'adresse de la fonction, par exemple `https://<identifiant-du-projet>.supabase.co/functions/v1/idees-ia`.
4. Relancer la publication (Actions, Publication GitHub Pages, Run workflow). La zone de recherche apparaît sur la page Idées.

Pour la désactiver, supprimer la variable `SG_IA_URL` et relancer la publication.

## Variables de la fonction

| Variable | Rôle | Défaut |
|---|---|---|
| `ANTHROPIC_API_KEY` | Clé d'API | obligatoire |
| `SITE_ORIGIN` | Origines autorisées, séparées par des virgules | aucune restriction si vide |
| `DATA_URL` | Adresse de `registre.json` | obligatoire |
| `MODEL` | Modèle utilisé | `claude-haiku-5-5` |
| `MAX_PER_HOUR` | Questions par heure et par adresse IP | 10 |
| `LLM_URL` | Adresse de l'API (tests) | API Anthropic |

## Tests

```bash
python scripts/build.py
deno test --allow-net --allow-env --allow-read supabase/functions/idees-ia/
```

Les tests simulent le modèle et les données : aucun appel réel n'est fait. Ils tournent aussi en CI sur chaque pull request.
