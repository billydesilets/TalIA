# Base juridique de l'assistant IA

## formulaires/

Les vrais PDF du TAL, téléchargés de tal.gouv.qc.ca le 2026-12-07, classés par type de demande.
Tous sont en français et remplissables (champs AcroForm).

`formulaires/catalogue.json` associe chaque formulaire à ses types de demande, à qui le dépose et à ses règles.
L'agent s'en sert pour choisir le bon formulaire.

Vérifier que le TAL n'a rien changé (à faire chaque semaine) :

```
npm run veille:formulaires --workspace apps/api
```

Le rapport liste les PDF changés et les champs ajoutés ou retirés. Après relecture, `-- --mettre-a-jour` remplace les fichiers.

## corpus/

Les textes de loi que l'agent cite : Code civil du Québec (art. 1851 à 2000), Loi sur le Tribunal administratif
du logement (T-15.01) et ses règlements, plus des extraits des guides officiels du TAL.

- `tal-guides.json` : extraits copiés du site du TAL (représentation à l'audience, notification, changement d'adresse), avec leur lien.
- Code civil et Loi sur le TAL : **pas encore importés**, LégisQuébec est bloqué par le réseau de la session qui a construit cette version.

Format : un ou plusieurs fichiers `.json`, chacun une liste d'articles.

```json
[
  {
    "id": "CCQ-1971",
    "source": "Code civil du Québec",
    "numero": "1971",
    "texte": "Texte exact de l'article, copié de LégisQuébec.",
    "url": "https://www.legisquebec.gouv.qc.ca/fr/document/lc/CCQ-1991#se:1971",
    "a_jour_au": "2026-11-01"
  }
]
```

Le texte doit être copié tel quel de la source officielle, jamais résumé.
