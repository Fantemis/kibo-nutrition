# Données et ressources tierces

## Ciqual

Source : Anses, 2020. Table de composition nutritionnelle des aliments Ciqual.

- [Jeu de données Ciqual 2020 (portail officiel)](https://ecologie.data.gouv.fr/datasets/table-de-composition-nutritionnelle-des-aliments-ciqual-2020)
- [Licence Ouverte / Open Licence 2.0](https://www.etalab.gouv.fr/licence-ouverte-open-licence/)
- [Information sur l’édition 2020 (Anses)](https://www.anses.fr/fr/content/table-de-composition-nutritionnelle-des-aliments-ciqual-lanses-enrichit-ses-donnees-et)

`dist/ciqual.json` est une adaptation de l’édition 2020, et non une copie de la table complète ou de l’édition 2025. Elle contient 3 092 entrées sélectionnées, chacune indexée par code d'aliment et représentée par le libellé et quatre valeurs pour 100 g (kcal, protéines, glucides et lipides). L'énergie manquante est estimée à partir des facteurs 4/4/9, les traces sont comptées comme zéro et les valeurs sous seuil comme la moitié du seuil. Deux profils indicatifs supplémentaires, skyr et whey génériques, sont définis séparément dans `dist/nutrition.js` et ne sont pas attribués à Ciqual. Les noms simplifiés, synonymes et portions usuelles sont utilisés pour l'application.

## DM Sans

Copyright 2014 The DM Sans Project Authors. Police redistribuée sous SIL Open Font License 1.1 ; [texte de licence](dist/font-license.txt).

## Lucide

Icônes de [Lucide](https://lucide.dev/) et contributions Feather signalées dans la [licence ISC / MIT](dist/icon-license.txt).

## Illustrations

Logo du projet Kibo ; illustration vectorielle originale du renard et de ses montagnes pour cette édition de portfolio. Les données de démonstration sont fictives.

Les licences ci-dessus s'appliquent aux ressources identifiées, pas automatiquement à l'ensemble du code du projet.
