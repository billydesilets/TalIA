# TALAI

App pour propriétaires et locataires du Québec. Même stack qu'assistant-tal :
app Expo Router (mobile + web) et API Express. Connexion par courriel et mot de passe, avec nos propres JWT.

## Parcours actuel

1. **Connexion** (`/connexion`) : courriel et mot de passe, ou lien « Créer un compte ».
2. **Créer un compte** (`/inscription`) : particulier ou entreprise, prénom, nom, téléphone, courriel, mot de passe.
3. **Choix du rôle** (`/choix-du-role`) : locataire, propriétaire ou les deux.
   Stocké comme une liste de rôles (`["locataire"]`, `["proprietaire"]` ou les deux).
4. **Accueil** (`/accueil`) : espace locataire et/ou propriétaire (provisoire).

## Structure

```
apps/
  api/      # Express : /auth/register, /auth/login, /auth/refresh, /me, /me/role
  app/      # Expo Router : connexion, inscription, choix-du-role, accueil
packages/
  shared/   # Types partagés (rôles, Me)
```

## Lancer en local

```powershell
npm install
Copy-Item .env.example .env   # remplir JWT_*
npm run dev:api               # http://localhost:3000/health
npm run dev:app               # app Expo
```

Sans `DATABASE_URL`, l'API garde les comptes en mémoire. Avec une base Postgres,
les tables sont créées au démarrage (`apps/api/src/store/schema.sql`).

Les mots de passe sont hachés avec scrypt (intégré à Node).

## Tests

```powershell
npm run typecheck
npm test
```

## Prochaines étapes (parcours locataire)

- Profil : nom, adresse actuelle, courriel, téléphone.
- Téléversement du bail, lu au complet par l'IA.
- Avis d'augmentation de loyer.
- Bulle de conversation avec l'IA pour monter le dossier au TAL.

## Assistant IA du TAL

`POST /agent/message` (connecté) : `{ messages: [{ role, content }], dossier? }` → `{ reponse, fichiers }`.

- Modèle : Claude Opus 5.5, avec la boucle d'outils du SDK Anthropic (`toolRunner`). Clé : `ANTHROPIC_API_KEY`.
- Outils de l'agent : chercher un article de loi, trouver les formulaires d'un type de demande,
  lister les champs d'un PDF du TAL, remplir le vrai PDF, calculer une date limite.
- Il doit citer l'article de loi pour chaque affirmation juridique, et ne jamais inventer de délai ni de donnée.
- Un formulaire rempli se télécharge avec `GET /agent/fichiers/:id` (même personne, pendant 1 h).

Les formulaires et les textes de loi sont dans [`legal/`](legal/README.md).
