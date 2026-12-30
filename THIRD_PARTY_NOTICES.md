# Données et ressources tierces

## Ciqual

Source : Anses, 2020. Table de composition nutritionnelle des aliments Ciqual.

- [Jeu de données Ciqual 2020 (portail officiel)](https://ecologie.data.gouv.fr/datasets/table-de-composition-nutritionnelle-des-aliments-ciqual-2020)
- [Licence Ouverte / Open Licence 2.0](https://www.etalab.gouv.fr/licence-ouverte-open-licence/)
- [Information sur l’édition 2020 (Anses)](https://www.anses.fr/fr/content/table-de-composition-nutritionnelle-des-aliments-ciqual-lanses-enrichit-ses-donnees-et)

Le socle historique de `dist/ciqual.json` est une adaptation de l’édition 2020, pas une copie de la table complète. Il contient 3 092 entrées sélectionnées, chacune indexée par code d'aliment et représentée par le libellé et quatre valeurs pour 100 g (kcal, protéines, glucides et lipides). L'énergie manquante est estimée à partir des facteurs 4/4/9, les traces sont comptées comme zéro et les valeurs sous seuil comme la moitié du seuil. Deux profils indicatifs supplémentaires, skyr et whey génériques, sont définis séparément dans `dist/nutrition.js` et ne sont pas attribués à Ciqual. Les noms simplifiés, synonymes et portions usuelles sont utilisés pour l'application.

### Extension Ciqual 2025

**Anses. 2025. Table de composition nutritionnelle des aliments Ciqual 2025.** [Jeu de données (DOI)](https://doi.org/10.57745/RDMHWY), [téléchargements Anses](https://ciqual.anses.fr/#/cms/telechargement/node/20), [Licence Ouverte](https://www.data.gouv.fr/api/1/datasets/r/020d3d44-26a9-4d90-84dd-b07ae55184d8).

L’extension hors ligne Kibo n’est pas une édition officielle de la table. Sur 3 484 codes uniques de 2025, 2 913 figuraient déjà dans Kibo : aucun ancien code, libellé ni calcul n’est remplacé. Parmi les 571 autres codes, 443 avaient quatre valeurs numériques publiées. Les 128 autres sont écartés : ni tiret (valeur inconnue), ni trace, ni résultat sous seuil n’est transformé en zéro. Les quantités sont rapportées à 100 g de partie comestible : énergie en kcal selon UE 1169/2011 (constituant 328), protéines N × 6,25 (25003), glucides (31000), lipides (40000), en grammes. Le rapprochement avec une recette, une marque ou une portion n’est pas une donnée Anses.

**Reproduire** : les [443 lignes ajoutées](data/ciqual-2025-additions.json) sont triées par code. Depuis la racine, `python3 scripts/import-ciqual-2025.py --check` vérifie le catalogue livré ; sans `--check`, le script reconstruit le catalogue à partir du socle historique ou laisse le résultat inchangé s’il est déjà à jour. Pour vérifier depuis le [classeur FR officiel](https://ciqual.anses.fr/assets/cms-files/aa2f9d380409ae5a/Table_Ciqual_2025_FR_2025_11_03.xlsx), utiliser `python3 scripts/import-ciqual-2025.py --workbook chemin/vers/table.xlsx --check` avec openpyxl 3.1.5. Le SHA-256 du classeur distribué par le site Anses est `d2082938522d909119fbdc8772c028017163650dd81e31d13fdb8a8bd702f32e`. La comparaison avec l’[export XLS Anses](https://ciqual.anses.fr/assets/cms-files/c0847b3475943bb6/Table_Ciqual_2025_FR_2025_11_03.xls) a donné les mêmes codes, libellés et quatre champs sur l’ensemble des 3 484 lignes.

## DM Sans

Copyright 2014 The DM Sans Project Authors. Police redistribuée sous SIL Open Font License 1.1 ; [texte de licence](dist/font-license.txt).

## Lucide

Icônes de [Lucide](https://lucide.dev/) et contributions Feather signalées dans la [licence ISC / MIT](dist/icon-license.txt).

## Illustrations

Logo du projet Kibo ; illustration vectorielle originale du renard et de ses montagnes pour cette édition de portfolio. Les données de démonstration sont fictives.

Les licences ci-dessus s'appliquent aux ressources identifiées, pas automatiquement à l'ensemble du code du projet.
