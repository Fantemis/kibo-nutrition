# 🦊 Kibo — Journal nutritionnel

Application web de suivi nutritionnel conçue pour la prise de masse, la sèche et le maintien. Kibo transforme une description de repas en estimation des apports, propose une correction manuelle, et valorise la régularité via une progression gamifiée.

[▶ **Voir la démo publique · données fictives uniquement**](https://fantemis.github.io/kibo-nutrition/)

L’utilisation réelle est réservée au propriétaire, après authentification GitHub côté serveur. Aucun compte public ni création de profil réel ne sont proposés sur GitHub Pages. Les modifications de la démo disparaissent à la réinitialisation ou à l’actualisation.

## Fonctionnalités

- Questionnaire de profil, d’activité et d’objectif ; estimation personnalisée des calories, protéines, glucides et lipides.
- Saisie de repas en français, recherche d’aliments, unités et portions usuelles, distinction cru/cuit pour certains aliments.
- Vérification des quantités, ajout d'aliments à partir d'une étiquette nutritionnelle, édition et suppression.
- Journal quotidien, historique, suivi des séries et niveaux d’expérience.
- Journal express réorganisé pour mobile et bureau, avec 20 repas favoris et les cinq repas distincts les plus récents, réutilisables après validation des portions.
- Aventure RPG : six formes de Kibo, trois quêtes quotidiennes, quatre quêtes hebdomadaires, huit trophées, trois expéditions sans date limite. XP acquis par le journal, la lecture du bilan et les conseils, jamais selon les calories, macros ni poids.
- Vue hebdomadaire interactive : jours renseignés, barres d’apports et moyennes calculées uniquement sur les jours saisis.
- Démo interactive avec des **données entièrement fictives**, sans les enregistrer dans le navigateur.
- Traitement et stockage dans le navigateur, sans base de données distante.

## Lancer le projet

Prérequis : Python 3 (pour servir le site en HTTP) et un navigateur moderne. Aucun package npm ni clé API n’est nécessaire.

```bash
python3 -m http.server 8000 --directory dist
```

Ouvrir <http://localhost:8000>, pour explorer directement la démo sans saisir de données personnelles.

Il faut lancer un serveur HTTP plutôt qu’ouvrir directement le fichier HTML : le navigateur charge la table nutritionnelle JSON localement avec `fetch()`.

## Architecture

```
dist/
├── index.html          # Point d’entrée
├── game.js             # Progression RPG, quêtes, trophées et expéditions
├── app.js              # Interface, journal, historique et progression
├── nutrition.js        # Estimation des besoins, analyse et calcul des repas
├── ciqual.json         # 3 535 profils : 3 092 historiques + 443 ajouts Ciqual 2025
├── style.css           # Interface responsive
├── icons.js            # Icônes vectorielles
└── ...                 # Illustrations et police, licences associées
tests.cjs               # Tests de régression du moteur et de la progression
```

JavaScript natif, HTML et CSS ; la démo est statique, le portail propriétaire utilise un serveur OAuth. Le moteur d’analyse repose sur un classifieur local du plus proche voisin, avec n-grammes de caractères pondérés, synonymes, heuristiques d'unités et médiane des portions historiques. La démo n’appelle aucun LLM. Dans le portail propriétaire local, deux modèles peuvent analyser le texte du repas sans API payante (voir ci-dessous).

Les totaux nutritionnels sont calculés de façon déterministe à partir des valeurs pour 100 g. Les objectifs quotidiens utilisent la formule de Mifflin–St Jeor et des coefficients d’activité.

## Tests

Avec Node.js 18 ou ultérieur :

```bash
node tests.cjs
```

Les tests couvrent les références et leurs valeurs, l’analyse de descriptions en français, les portions, les différences cru/cuit, les erreurs de saisie, l'apprentissage des portions, les XP et la gestion des dates.

## Données, confidentialité et limites

Dans l’espace propriétaire, le profil, le journal, les favoris et le jeu sont chiffrés dans `localStorage` : leurs données restent sur le navigateur et peuvent être effacées depuis l’application. Elles ne sont ni incluses dans ce dépôt public, ni synchronisées entre appareils. En mode démo, les modifications sont temporaires.

Les estimations peuvent être moins précises pour les recettes complexes, les portions imprécises et les aliments de marque. L’application est destinée aux adultes ; elle ne remplace ni une consultation médicale ni un accompagnement diététique. Toujours vérifier les quantités et valeurs avant enregistrement.

Les modèles peuvent omettre un ingrédient ou confondre deux plats. La validation par l’utilisateur est toujours nécessaire.

## Crédits

- **Anses — Table de composition nutritionnelle des aliments Ciqual**, extraits des éditions 2020 et [2025](https://doi.org/10.57745/RDMHWY), sous Licence Ouverte. L’extension ajoute uniquement des codes absents, sans recalculer les anciens profils. [Sources, limites et reproduction de l’import](THIRD_PARTY_NOTICES.md#extension-ciqual-2025).
- [Mifflin–St Jeor, 1990](https://pubmed.ncbi.nlm.nih.gov/2305711/) : équation de référence pour l’estimation de la dépense énergétique au repos.
- Police DM Sans et icônes Lucide : licences conservées dans `dist/`.
- Voir [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) pour les attributions et les transformations des données.

## Qualité logicielle et tests E2E

Le code applicatif reste indépendant de npm. Pour les contrôles de développement, utiliser **Node.js 24 LTS**, npm et Python 3.

```bash
npm ci
npm run lint                 # ESLint : contrôles de correction JavaScript
npm run check:syntax         # Vérification syntaxique
npm run test:unit            # Moteur nutritionnel et règles de progression
npx playwright install chromium
npm run test:e2e             # Parcours réalistes, desktop et mobile
npm run test:e2e:report      # Visualiser le rapport HTML
npm run check                # Tous les contrôles (navigateur installé)
```

Sous Linux, si des bibliothèques système manquent, installer Chromium avec les dépendances requises : `npx playwright install --with-deps chromium`. En option, pour un navigateur Chromium **déjà installé** et compatible, utiliser `PW_CHROMIUM_EXECUTABLE_PATH` en environnement local. Par défaut, Playwright utilise son navigateur verrouillé.

Neuf parcours E2E sont exécutés sur deux configurations Chromium (bureau et émulation mobile) :

1. Création d'un profil, calcul des objectifs et persistance après actualisation.
2. Refus d'un objectif de déficit lorsque le rapport poids/taille est trop faible.
3. Analyse d'un repas, correction des quantités, enregistrement et suppression.
4. Ajout manuel depuis une étiquette puis effacement complet du profil et de l'historique.
5. Mode démo, XP, historique, changement de date et isolation des données fictives.
6. Persistance des favoris, duplication avec correction et retrait sans supprimer le journal.
7. Vue hebdomadaire, navigation vers un jour non renseigné et calcul de la moyenne après saisie.
8. Quêtes, expédition, gains XP indépendants des apports, conservation après suppression de repas.
9. Coffre propriétaire chiffré, déconnexion, refus des routes protégées sans session et isolation de la démo.

Les tests utilisent des contextes navigateur vierges, une date stable et des données fictives. Ils sont exécutés sous un sous-chemin local pour détecter les erreurs de chemins relatifs des futurs sites GitHub Pages. Les échecs conservent les captures et traces Playwright ; les rapports générés et dépendances ne sont pas suivis dans Git.

## CI/CD sur GitHub Actions

Le workflow [CI et déploiement Pages](.github/workflows/ci-cd.yml) s'exécute à chaque pull request et push vers `main`, ainsi qu'à la demande. Les dépendances sont verrouillées, mises en cache et les actions officielles épinglées à des SHA de commit ; chaque job possède des permissions minimales et un délai d'expiration. Les rapports E2E sont téléchargeables pendant sept jours dans **Actions**.

### Activer le déploiement automatique (optionnel)

1. Dans le dépôt GitHub public, ouvrir **Settings → Pages**, puis choisir **GitHub Actions** comme source de publication.
2. Dans **Settings → Secrets and variables → Actions → Variables**, créer la variable de dépôt `DEPLOY_PAGES` avec la valeur `true`.
3. Dans **Settings → Environments → github-pages**, limiter les branches de déploiement à `main` si l'option est disponible.
4. Relancer le workflow depuis l'onglet **Actions** sur `main` ou pousser une modification vers cette branche.

Le workflow ne déploie que `dist/`, depuis `main`, après réussite de tous les contrôles. Les pull requests n'ont aucun droit de publication. Sans la variable `DEPLOY_PAGES`, le workflow exécute uniquement la CI. Aucun jeton personnel ni secret n'est requis. L'adresse du site apparaît dans l'environnement de déploiement du workflow.

Pour protéger la qualité sur `main`, configurer une règle de branche/ruleset exigeant la réussite du contrôle **Lint, tests unitaires et E2E** avant fusion. Les tests ne manipulent pas de données réelles : ne jamais introduire de profil personnel ou de repas réel dans les scénarios, traces ou captures publiques.

## Aventure et migration V3

Les actions quotidiennes sont idempotentes, horodatées par jour civil local et ne sont jamais recalculées sur les apports. Le modèle V3 conserve la progression des jeux existants. L’ancien stockage `kibo-v1` n’est pas lu dans la démo publique et n’est pas automatiquement transféré au nouvel espace propriétaire. Les bonus acquis et les expéditions terminées ne sont pas annulés par une correction ou un jour de pause. Une expédition peut se poursuivre au-delà de son format suggéré, sans échéance. Les données de démonstration restent temporaires.

## Accès propriétaire (Vercel)

Le déploiement privé utilise une Vercel Function et une application OAuth dédiée GitHub. Seul l’identifiant vérifié du propriétaire (Fantemis) est autorisé ; le nom de compte n’est pas utilisé comme preuve. L’application n’offre ni inscription ni connexion publique. L’authentification est refusée par défaut sans configuration complète.

Configurer côté serveur uniquement, pour le domaine de production HTTPS vérifié :

- `KIBO_OWNER_ORIGIN` : origine HTTPS sans barre finale.
- `KIBO_GITHUB_CLIENT_ID` et `KIBO_GITHUB_CLIENT_SECRET` : application OAuth GitHub dédiée, callback exact `<origine>/auth/callback`.
- `KIBO_SESSION_SECRET` et `KIBO_DATA_SECRET` : deux secrets indépendants de 32 octets représentés par 64 caractères hexadécimaux. Ne jamais les versionner.

Le journal reste chiffré dans le navigateur. En mode IA propriétaire, seul le texte du repas en cours est transmis au serveur privé pour analyse ; ni profil, ni historique, ni objectifs ne sont envoyés aux modèles. La clé de coffre est livrée uniquement avec une session propriétaire valide. Ne pas changer le secret de données sans sauvegarde : cela rendrait les anciens journaux illisibles. Un ancien profil du site public ou privé n’est pas copié automatiquement et demeure intouché. L’accès propriétaire n’est utilisable qu’après activation OAuth et validation du déploiement.

## Estimer un repas avec deux modèles locaux (espace propriétaire)

L’analyse IA est **facultative, privée et désactivée par défaut**. Elle ne modifie pas les objectifs nutritionnels et n’enregistre pas automatiquement les résultats.

1. Un premier modèle extrait des mentions réellement présentes dans la phrase, sans fabriquer une recette. Une règle locale regroupe un nombre et son poids après virgule en un seul aliment calibré ; le second modèle doit en valider la référence. Pour des listes d’ingrédients explicites, les correspondances exactes peuvent également être récupérées et conservées si une sortie structurée des modèles est incomplète. Ces propositions hybrides sont signalées ; une panne du modèle ne devient pas une réponse IA réussie.
2. Le classifieur de Kibo recherche jusqu’à six références pour chaque aliment dans le catalogue Ciqual, incluant les références indicatives whey, skyr et poudres de riz/pois de Kibo.
3. Un **second modèle distinct**, exécuté après le premier, examine la phrase d’origine et les candidats : il choisit ou rejette un aliment, estime la portion et peut signaler un oubli. Les deux modèles par défaut sont deux tailles de Qwen 2.5 (3B et 7B), pas deux architectures indépendantes.
4. Le serveur refuse les identifiants hors catalogue, garde les masses en grammes clairement spécifiées et signale les autres portions comme estimées. Les calories et macros sont calculées par Kibo à partir de la fiche pour 100 g, jamais inventées par un modèle. Les références génériques restent à vérifier sur l’étiquette. Les unités explicites (œufs, fruits courants, pots de yaourt) utilisent les repères pratiques Kibo quand leur contexte est sans ambiguïté ; ce ne sont pas des portions officielles Ciqual. Par exemple, « 2 œufs, 120 g » indique 120 g au total, « environ 120 g » reste approximatif et « 2 œufs, 120 g de riz » attribue les 120 g au riz. Les poids par unité, poids totaux et valeurs nutritionnelles sur les étiquettes sont distingués. Une portion atypique, un poids cru/cuit ambigu ou une quantité approximative est signalé, sans réduction automatique : confirme les valeurs avant enregistrement.

**Exécution privée :** installer Node 24, Ollama et les deux modèles locaux. Vérifier leurs licences et leur présence avec `ollama list`. Si nécessaire, `ollama pull qwen2.5:3b` et `ollama pull qwen2.5:7b` téléchargent uniquement les poids, sans données personnelles. Garder Ollama sur la boucle locale ; ne jamais publier son port ni utiliser des modèles hébergés dans le cloud. Pour un serveur Ollama dédié, `OLLAMA_NO_CLOUD=1` désactive les fonctions cloud.

Avec les cinq variables OAuth/coffre décrites ci-dessus configurées **localement** et l’origine HTTPS correspondant au callback de l’application GitHub dédiée :

```bash
bash scripts/start-kibo-local.sh
```

Le lanceur demande les paramètres manquants de manière interactive, masque le secret OAuth et crée les clés de coffre une seule fois dans le répertoire de configuration local (permissions 700/600). Ne jamais remplacer ces clés pour un journal existant ; les sauvegarder de manière sûre. Un lancement manuel avec les variables nécessaires reste possible via `KIBO_AI_ENABLED=1 node server/start-local.cjs`.

Le serveur écoute uniquement sur `127.0.0.1:8766` (`KIBO_PORT` surcharge le port). Un reverse proxy privé HTTPS sur la même machine peut desservir le navigateur ou l’iPhone en conservant l’en-tête Host de l’origine configurée ; ne pas exposer de service public ni modifier les autres applications. `KIBO_OLLAMA_PORT` vaut 11434 par défaut. `KIBO_AI_EXTRACTOR` et `KIBO_AI_REVIEWER` acceptent deux tags locaux distincts. Aucune clé d’API n’est nécessaire pour l’inférence. Un déploiement Vercel distant **ne peut pas** accéder au localhost du PC. Ne pas configurer un tunnel public vers Ollama pour compenser.

**API :** `POST /api/meals/estimate`, session propriétaire et origine exacte obligatoires, `Content-Type: application/json`, corps `{"text":"150 g de riz blanc cuit et une banane"}`. Maximum 800 caractères et 12 aliments. La réponse contient `method`, `models`, `items`, `portions`, `unknown` et `warnings`. Chaque entrée de `portions` décrit la provenance de la quantité correspondante (poids renseigné, repère pratique unitaire Kibo, estimation IA ou quantité approximative), les contrôles à faire et un éventuel repère en grammes. Le formulaire de validation affiche ces informations près de chaque aliment ; les quantités restent modifiables et ne sont jamais réduites silencieusement. Une seule estimation à la fois, délai global de 110 s, paramètres à faible température et déchargement du modèle après chaque passe. Selon la mémoire disponible et le chargement à froid, ce délai peut être dépassé même avec un GPU ; en ce cas, réessaie ou choisis explicitement le repli sans IA. Retour 422 si aucune référence exploitable, 429 si occupé, 503 si l’un des modèles est indisponible : pas de faux résultat attribué au double moteur. Un résultat est une proposition à corriger, pas un avis médical.

**Tests :** `npm run test:unit` teste entre autres la sélection bornée du catalogue, les quantités, les omissions et refus du vérificateur, la sérialisation des appels, les erreurs, les limites et la route HTTP privée, avec sorties de modèles simulées et repas fictifs (pas d’inférence payante en CI). Les entrées et les réponses brutes des modèles ne sont pas journalisées par Kibo.

Documentation : [sorties structurées Ollama](https://docs.ollama.com/capabilities/structured-outputs), [API chat](https://docs.ollama.com/api/chat).

### Estimation d'un repas composé

Le moteur privé distingue poids du produit, quantités par pot et informations nutritionnelles. Une liste d’ingrédients explicites peut être récupérée depuis la saisie lorsque l’extraction IA est vide ou tronquée. Les éléments inconnus restent à vérifier ; les valeurs nutritionnelles ne sont jamais générées par le modèle. Une teneur en protéines indiquée par pot remplace la protéine de référence pour les pots concernés, sans être additionnée ; les autres nutriments et l’énergie restent approximatifs.

Hors Ciqual, deux poudres végétales nature servent de **comparaisons indicatives**, pas d’identification de marque : [Pulsin, poudre de riz nature](https://www.pulsin.co.uk/products/rice-protein-powder-250g-pouch) (pour 100 g : 435 kcal, P 80,6 g, G 4,4 g, L 9,9 g) et [KoRo, isolat de pois bio](https://www.koro.fr/proteines-de-pois-bio-500-g) (409 kcal, P 83 g, G 0 g, L 9,9 g). L’étiquette du produit consommé prime. Le poids d’une cuillère bombée reste à confirmer ; aucun coefficient de bombage n’est appliqué automatiquement.

#### Comment Kibo rapproche une description des références
La recherche locale distingue le nom du produit de son parfum : une pâtisserie parfumée n’est pas comptée comme un fruit en plus. Les libellés complets Ciqual, variantes de pluriel et synonymes usuels alimentent la recherche. Les matches approximatifs servent à **proposer** des choix ; le repli déterministe n’invente pas un aliment à partir d'une simple ressemblance. Après une extraction vide, une déclaration de consommation peut encore être relue par le second modèle. La confirmation manuelle reste nécessaire.

- La composition d’un macaron parfumé est approchée par la fiche **Ciqual 23024** (macaron moelleux fourré à la confiture ou à la crème), distincte du **23027** (sec). La portion indicative de **12 g par petite pièce** vient d’un [exemple d’assortiment de 12 pour 144 g](https://www.carrefour.fr/p/macarons-assortiment-carrefour-extra-3560070730483), pas d’une recommandation de l’Anses. Un grand macaron de pâtissier peut peser beaucoup plus. Le poids explicitement renseigné prime.
- Un aliment connu mais sans poids unitaire étayé peut être proposé avec un **champ de poids vide**. Un élément non identifié peut être rattaché à un autre aliment du catalogue ou à une étiquette personnelle. Il n’est pas ajouté au total par défaut, et une estimation incomplète doit être revue avant sauvegarde.
- Les étiquettes déjà renseignées et enregistrées sont retrouvables par nom dans la recherche personnelle du journal. Leur composition reste sur l’appareil, n’est pas envoyée à l’IA, et le poids doit être saisi de nouveau.
