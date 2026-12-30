const { test: base, expect } = require('@playwright/test');
const {origin}=require('./origin.cjs');
const {sign,SESSION,OWNER_ID}=require('../server/owner.cjs');

// Chaque test Playwright reçoit un contexte navigateur neuf et indépendant.
// Toutes les données ci-dessous sont synthétiques.
const test = base.extend({
  page: async ({ page }, use) => {
    const uncaughtErrors = [];
    page.on('pageerror', error => uncaughtErrors.push(error.message));
    await page.context().addCookies([{name:SESSION,value:sign({kind:'session',sub:OWNER_ID,exp:Date.now()+3600000},'e'.repeat(64)),url:origin+'/',secure:true,httpOnly:true,sameSite:'Lax'}]);
    await page.clock.setFixedTime(new Date('2027-01-15T12:00:00+01:00'));
    await use(page);
    expect(uncaughtErrors, 'Erreurs JavaScript non interceptées').toEqual([]);
  }
});

async function startProfile(page, options = {}) {
  const { goal = 'Maintien', weight = '80', height = '180' } = options;
  await page.goto('./');
  await expect(page.getByRole('heading', { name: /Quel est ton objectif/ })).toBeVisible();
  await page.getByRole('button', { name: new RegExp(goal) }).click();
  await page.getByRole('button', { name: 'Continuer', exact: true }).click();
  await page.getByLabel(/Prénom/).fill('Profil test');
  await page.getByLabel('Sexe pour le calcul').selectOption('M');
  await page.getByLabel(/Âge/).fill('35');
  await page.getByLabel(/Taille/).fill(height);
  await page.getByLabel(/Poids/).fill(weight);
  await page.getByRole('button', { name: 'Continuer', exact: true }).click();
}

async function setupJournal(page) {
  await startProfile(page);
  await page.getByRole('button', { name: /Modérée/ }).click();
  await page.getByRole('button', { name: 'Voir mes objectifs' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('heading', { name: 'Tes objectifs quotidiens' })).toBeVisible();
  await expect(dialog.getByText(/2\s?720 kcal/)).toBeVisible();
  await dialog.getByRole('button', { name: 'Ouvrir mon journal' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('heading', { name: 'Mon journal' })).toBeVisible();
}

async function openReview(page, text) {
  // Existing nutrition tests intentionally verify the explicit, offline-capable Ciqual alternative.
  await page.route('**/api/meals/estimate', route => route.fulfill({ status:503, json:{error:'unavailable'} }), { times:1 });
  await page.getByRole('textbox', { name: 'Décris ton repas' }).fill(text);
  await page.getByRole('button', { name: 'Analyser le repas' }).click();
  await page.getByRole('button',{name:'Estimer avec Ciqual sans IA'}).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('heading', { name: 'Vérifie ton repas' })).toBeVisible();
  return dialog;
}

test('questionnaire, objectifs calculés et profil persistant', async ({ page }) => {
  await setupJournal(page);
  await page.getByRole('button', { name: 'Profil', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Mon profil' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Profil test' })).toBeVisible();
  await expect(page.getByRole('main').getByText(/^2\s?720 kcal$/)).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Mon journal' })).toBeVisible();
  await page.getByRole('button', { name: 'Profil', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Profil test' })).toBeVisible();
  await expect(page.getByRole('main').getByText(/^2\s?720 kcal$/)).toBeVisible();
});

test('déficit refusé en cas de rapport poids/taille insuffisant', async ({ page }) => {
  await startProfile(page, { goal: 'Sèche', weight: '50', height: '180' });
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('heading', { name: 'Objectif à revoir' })).toBeVisible();
  await dialog.getByRole('button', { name: 'Revoir mon objectif' }).click();
  await expect(page.getByRole('heading', { name: /Quel est ton objectif/ })).toBeVisible();
});

test('analyse locale, correction, enregistrement et suppression d’un repas', async ({ page }) => {
  await setupJournal(page);
  const dialog = await openReview(page, '150 g de poulet, 200 g de riz cuit et une pomme');
  await expect(dialog.getByRole('spinbutton', { name: /Poids en grammes de Poulet poêlé/ })).toHaveValue('150');
  await expect(dialog.getByRole('spinbutton', { name: /Poids en grammes de Riz blanc cuit/ })).toHaveValue('200');
  await expect(dialog.getByRole('spinbutton', { name: /Poids en grammes de Pomme/ })).toHaveValue('150');
  await dialog.getByRole('spinbutton', { name: /Poids en grammes de Poulet poêlé/ }).fill('180');
  await dialog.getByRole('button', { name: 'Ajouter au journal' }).click();
  const meal = page.getByRole('button', { name: /Poulet poêlé.*Riz blanc cuit.*Pomme.*618 kcal/ });
  await expect(meal).toBeVisible();
  await page.reload();
  await expect(meal).toBeVisible();
  await meal.click();
  await expect(dialog.getByRole('spinbutton', { name: /Poids en grammes de Poulet poêlé/ })).toHaveValue('180');
  await dialog.getByRole('button', { name: 'Supprimer le repas' }).click();
  await dialog.getByRole('button', { name: 'Supprimer', exact: true }).click();
  await expect(page.getByText('Aucun repas enregistré pour cette journée.')).toBeVisible();
  await page.reload();
  await expect(page.getByText('Aucun repas enregistré pour cette journée.')).toBeVisible();
});

test('ajout manuel à partir d’une étiquette et effacement des données', async ({ page }) => {
  await setupJournal(page);
  await page.getByRole('button', { name: 'Saisie manuelle' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByText('Créer un aliment à partir d’une étiquette', { exact: true }).click();
  await dialog.getByLabel('Nom de l’aliment').fill('Aliment test');
  await dialog.getByLabel('kcal', { exact: true }).fill('200');
  await dialog.getByLabel('Protéines (g)').fill('10');
  await dialog.getByLabel('Glucides (g)').fill('20');
  await dialog.getByLabel('Lipides (g)').fill('9');
  await dialog.getByRole('button', { name: 'Ajouter cet aliment' }).click();
  await dialog.getByRole('button', { name: 'Ajouter au journal' }).click();
  await expect(page.getByRole('button', { name: /Aliment test.*200 kcal/ })).toBeVisible();
  await page.getByRole('button',{name:'Saisie manuelle'}).click();
  await dialog.getByLabel('Rechercher un aliment').fill('aliment test');
  await dialog.getByRole('button',{name:/Aliment test.*Ton étiquette/}).click();
  const weight=dialog.getByLabel('Poids en grammes de Aliment test');
  await expect(weight).toHaveValue('');await expect(dialog.getByText('Pas de total tant que le poids manque.')).toBeVisible();
  await weight.fill('50');await dialog.getByRole('button',{name:'Ajouter au journal'}).click();
  await expect(page.getByRole('button',{name:/Aliment test.*100 kcal/})).toBeVisible();
  await page.getByRole('button', { name: 'Profil', exact: true }).click();
  await page.getByRole('button', { name: 'Effacer mes données' }).click();
  await dialog.getByRole('button', { name: 'Tout effacer' }).click();
  await expect(page.getByRole('heading', { name: /Quel est ton objectif/ })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: /Quel est ton objectif/ })).toBeVisible();
});

test('démo, XP, historique et isolation des données fictives', async ({ page }) => {
  await page.goto('/dist/');
  await expect(page.getByText(/Mode démo.*Données fictives/)).toBeVisible();
  await page.getByRole('button', { name: 'Progression', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Ma progression' })).toBeVisible();
  await expect(page.getByText('Niveau 3', { exact: true })).toBeVisible();
  await expect(page.getByText(/Série en cours/)).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Historique' })).toBeVisible();
  await page.getByRole('button', { name: 'Semaine précédente' }).click();
  await page.getByRole('button', { name: 'Semaine suivante' }).click();
  await page.getByRole('button', { name: 'Journal', exact: true }).click();
  await page.getByRole('button', { name: 'Jour précédent' }).click();
  await expect(page.getByLabel('Choisir la date')).toHaveValue('2027-01-14');
  await page.getByRole('button', { name: 'Jour suivant' }).click();
  await expect(page.getByLabel('Choisir la date')).toHaveValue('2027-01-15');
  await page.getByRole('button', { name: 'Réinitialiser la démo' }).click();
  await expect(page.getByRole('heading', { name: 'Mon journal' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Mon journal' })).toBeVisible();
  await page.getByRole('button',{name:'Profil',exact:true}).click();
  await expect(page.getByText('Profil fictif et non modifiable dans la démo publique.')).toBeVisible();
  await expect(page.getByRole('button',{name:'Modifier mon profil'})).toHaveCount(0);
});

test('favoris persistants, duplication avec correction et suppression du favori', async ({ page }) => {
  await setupJournal(page);
  const dialog = await openReview(page, '150 g de poulet et 200 g de riz cuit');
  await dialog.getByLabel('Mémoriser ce repas').check();
  await dialog.getByRole('button', { name: 'Ajouter au journal' }).click();
  await page.reload();
  await page.getByRole('button', { name: /Repas rapides 1 favori/ }).click();
  await expect(dialog.getByRole('heading', { name: 'Mes repas rapides' })).toBeVisible();
  await dialog.getByRole('button', { name: /Poulet poêlé.*Riz blanc cuit.*Repas favori/ }).click();
  await dialog.getByRole('spinbutton', { name: /Poids en grammes de Poulet poêlé/ }).fill('180');
  await dialog.getByRole('button', { name: 'Ajouter au journal' }).click();
  await expect(page.getByRole('button', { name: /Poulet poêlé.*Riz blanc cuit/ })).toHaveCount(2);
  await page.getByRole('button', { name: /Repas rapides 1 favori/ }).click();
  await dialog.getByRole('button', { name: /Retirer le favori/ }).click();
  await expect(dialog.getByText('0/20')).toBeVisible();
  await dialog.getByRole('button', { name: 'Fermer', exact: true }).click();
  await page.reload();
  await expect(page.getByRole('button', { name: /Repas rapides 0 favoris/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Poulet poêlé.*Riz blanc cuit/ })).toHaveCount(2);
});

test('lecture hebdomadaire et accès depuis une journée sans repas', async ({ page }) => {
  await setupJournal(page);
  await page.getByRole('button', { name: 'Progression', exact: true }).click();
  await expect(page.getByText('0/7 jours saisis')).toBeVisible();
  await expect(page.getByText('La moyenne apparaîtra dès qu’un repas sera enregistré.')).toBeVisible();
  await page.getByRole('button', { name: /jeudi 14 janvier, aucun repas saisi/ }).click();
  await expect(page.getByLabel('Choisir la date')).toHaveValue('2027-01-14');
  const dialog = await openReview(page, '100 g de riz cuit');
  await dialog.getByRole('button', { name: 'Ajouter au journal' }).click();
  await page.getByRole('button', { name: 'Progression', exact: true }).click();
  await expect(page.getByText('1/7 jours saisis')).toBeVisible();
  await expect(page.getByText('Moyenne des jours saisis')).toBeVisible();
  await expect(page.getByRole('button', { name: /jeudi 14 janvier, .* kilocalories saisies/ })).toBeVisible();
  expect(await page.locator('html').evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
});

test('aventure : XP indépendants des calories, quêtes, trophées et persistance', async ({ page }) => {
  await setupJournal(page);
  await page.getByRole('button', { name: 'Aventure', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Mon aventure' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Renardeau' })).toBeVisible();
  await expect(page.getByText('0 XP cumulés', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: 'Commencer La forêt des lucioles' }).click();
  await expect(page.getByText('En cours', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Découvrir le conseil' }).click();
  const dialog=page.getByRole('dialog');
  await dialog.getByRole('button', { name: /J’ai découvert ce conseil/ }).click();
  await page.getByRole('button', { name: 'Relire mon bilan' }).click();
  await dialog.getByRole('button', { name: /J’ai relu mon bilan/ }).click();
  await expect(page.getByText('20 XP cumulés', { exact: false })).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: 'Aventure', exact: true }).click();
  await expect(page.getByText('20 XP cumulés', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: 'Ouvrir mon journal' }).click();
  await openReview(page,'100 g de riz cuit');
  await dialog.getByRole('button',{name:'Ajouter au journal'}).click();
  await page.getByRole('button',{name:'Aventure',exact:true}).click();
  await expect(page.getByText('55 XP cumulés',{exact:false})).toBeVisible();
  await expect(page.getByText('Toutes les quêtes sont terminées !')).toBeVisible();
  await expect(page.getByText('1/3 étapes',{exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Journal',exact:true}).click();
  await page.getByRole('button',{name:/Riz blanc cuit.*kcal/}).click();
  await dialog.getByRole('button',{name:'Supprimer le repas'}).click();
  await dialog.getByRole('button',{name:'Supprimer',exact:true}).click();
  await page.getByRole('button',{name:'Aventure',exact:true}).click();
  await expect(page.getByText('55 XP cumulés',{exact:false})).toBeVisible();
  expect(await page.locator('html').evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
});

test('accès propriétaire : coffre chiffré, déconnexion et refus anonyme', async ({ page }) => {
 await setupJournal(page);
 const dialog=await openReview(page,'100 g de riz cuit');
 await dialog.getByRole('button',{name:'Ajouter au journal'}).click();
 const saved=await page.evaluate(()=>localStorage.getItem('kibo-owner-v1-encrypted'));
 expect(saved).toContain('"cipher"');
 expect(saved).not.toContain('Profil test');
 expect(saved).not.toContain('meals');
 await page.reload();
 await expect(page.getByRole('button',{name:/Riz blanc cuit.*kcal/})).toBeVisible();
 await page.getByRole('button',{name:'Déconnexion'}).click();
 await expect(page.getByRole('heading',{name:'Accès propriétaire'})).toBeVisible();
 await page.context().clearCookies();
 for(const path of ['/app.js','/ciqual.json','/index.html','/api/owner?route=app.js']){
  const response=await page.request.get(path);
  expect(response.status()).toBe(401);
 }
 await page.goto('/dist/');
 await expect(page.getByRole('heading',{name:'Mon journal'})).toBeVisible();
 expect(await page.evaluate(()=>localStorage.getItem('kibo-owner-v1-encrypted'))).toBe(saved);
});

test('une double validation ne peut pas ajouter deux fois le même repas', async ({ page }) => {
  await setupJournal(page);
  const review = await openReview(page, '100 g de riz cuit');
  // Simule deux activations rapprochées pendant l’écriture asynchrone du journal.
  await review.getByRole('button', { name: 'Ajouter au journal' }).evaluate(button => {
    button.click();
    button.click();
  });
  await expect(review).toBeHidden();
  const meal = page.getByRole('button', { name: /Riz blanc cuit.*kcal/ });
  await expect(meal).toHaveCount(1);
  await page.reload();
  await expect(meal).toHaveCount(1);
});

test('la démo récupère après une erreur de chargement en restant sur son sous-chemin', async ({ page }) => {
  await page.route('**/ciqual.json', route => route.fulfill({ status: 503, body: '' }), { times: 1 });
  await page.goto('/dist/');
  await expect(page.getByRole('heading', { name: 'Chargement interrompu' })).toBeVisible();
  await page.getByRole('link', { name: 'Réessayer' }).click();
  await expect(page).toHaveURL(origin + '/dist/');
  await expect(page.getByRole('heading', { name: 'Mon journal' })).toBeVisible();
  await page.getByRole('button', { name: 'Profil', exact: true }).click();
  await expect(page.getByText('Les modifications de la démo restent temporaires et disparaissent au rechargement.')).toBeVisible();
  expect(await page.evaluate(() => localStorage.length)).toBe(0);
});


const aiReply={method:'dual-local-ai',models:['reader','reviewer'],items:[{id:9104,g:187,estimated:true}],unknown:['sauce maison'],warnings:['Vérifier la portion de riz.']};
test('IA privée : shaker animé, une seule requête, portions et avertissements modifiables', async({page})=>{
 await setupJournal(page);
 let release; const gate=new Promise(resolve=>release=resolve); let calls=0;
 await page.route('**/api/meals/estimate',async route=>{
  calls++;expect(route.request().method()).toBe('POST');
  expect(route.request().postDataJSON()).toEqual({text:'du riz avec ma sauce maison'});
  await gate;await route.fulfill({status:200,json:aiReply})
 });
 await page.getByLabel('Décris ton repas').fill('du riz avec ma sauce maison');
 await page.getByRole('button',{name:'Analyser le repas'}).click();
 const loader=page.locator('#analysis-status .kibo-lab');
 await expect(loader).toBeVisible();
 await expect(page.getByRole('button',{name:'Analyser le repas'})).toBeDisabled();
 await page.getByLabel('Décris ton repas').press('Control+Enter');
 await expect(loader).toBeVisible();
 expect(await page.locator('html').evaluate(e=>e.scrollWidth<=e.clientWidth)).toBe(true);
 release();
 const dialog=page.getByRole('dialog');
 await expect(dialog.getByText('Estimé par les deux modèles IA · valeurs Ciqual')).toBeVisible();
 await expect(dialog.getByText(/Éléments non comptés.*sauce maison/)).toBeVisible();
 await expect(dialog.getByText('Vérifier la portion de riz.')).toBeVisible();
 const grams=dialog.getByRole('spinbutton',{name:/Riz blanc cuit/});await expect(grams).toHaveValue('187');
 await grams.fill('190');
 await expect(dialog.getByRole('button',{name:'Ajouter au journal'})).toBeDisabled();
 await expect(dialog.getByText(/Sous-total provisoire/)).toBeVisible();
 await dialog.getByLabel('Rechercher un aliment').fill('sauce tomate');
 await dialog.getByRole('button',{name:/Sauce tomate/}).first().click();
 await dialog.getByLabel(/J’ai traité tous les éléments non comptés/).check();
 await dialog.getByRole('button',{name:'Ajouter au journal'}).click();
 await expect(loader).toHaveCount(0);expect(calls).toBe(1)
});
test('IA privée : provenance, repère habituel et correction ciblée à chaque aliment',async({page})=>{
 await setupJournal(page);
 await page.route('**/api/meals/estimate',route=>route.fulfill({status:200,json:{...aiReply,
   items:[{id:'13005',g:120,estimated:true},{id:'9104',g:500,estimated:true},{id:'19600',g:125,estimated:false}],
   portions:[{id:'13005',basis:'reference',flags:[],referenceGrams:null},
     {id:'9104',basis:'estimated',flags:['cooking','outlier','<script>fake</script>'],referenceGrams:150},
     {id:'19600',basis:'entered',flags:[],referenceGrams:null}],unknown:[]}}));
 await page.getByLabel('Décris ton repas').fill('une banane, du riz, 125 g de yaourt');
 await page.getByRole('button',{name:'Analyser le repas'}).click();
 const dialog=page.getByRole('dialog');
 await expect(dialog.getByText('Portion estimée · repère Kibo')).toBeVisible();
 await expect(dialog.getByText('Poids renseigné dans le repas')).toBeVisible();
 await expect(dialog.getByText(/Repère Kibo : 150 g/)).toBeVisible();
 await expect(dialog.getByText(/Poids très différent du repère/)).toBeVisible();
 await expect(dialog.getByText('fake',{exact:false})).toHaveCount(0);
 const grams=dialog.getByRole('spinbutton',{name:/Riz blanc cuit/});
 await expect(grams).toHaveValue('500'); // no silent reduction
 await grams.fill('200');
 await expect(dialog.getByText('Poids ajusté par toi')).toBeVisible();
 await expect(dialog.getByText(/Poids très différent du repère/)).toHaveCount(0);
 await expect(dialog.getByText('Vérifie cru ou cuit',{exact:true})).toBeVisible();
 await dialog.getByRole('button',{name:'Pesé cru ?'}).click();
 await expect(dialog.getByRole('spinbutton',{name:/Riz blanc cru/})).toHaveValue('200');
 await expect(dialog.getByText('Vérifie cru ou cuit',{exact:true})).toHaveCount(0);
 expect(await page.locator('html').evaluate(e=>e.scrollWidth<=e.clientWidth)).toBe(true);
 await dialog.getByRole('button',{name:'Ajouter au journal'}).click();
 await expect(page.getByRole('button',{name:/Banane.*Riz blanc cru.*Yaourt nature/})).toBeVisible();
});
test('IA privée : mouvement réduit, annulation et refus des réponses périmées',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});await setupJournal(page);
 let release;const gate=new Promise(resolve=>release=resolve);
 await page.route('**/api/meals/estimate',async route=>{await gate;await route.fulfill({status:200,json:aiReply}).catch(()=>{})});
 await page.getByLabel('Décris ton repas').fill('riz');await page.getByRole('button',{name:'Analyser le repas'}).click();
 const shaker=page.locator('#analysis-status .kibo-bottle.front');await expect(shaker).toBeVisible();
 expect(await shaker.evaluate(e=>e.ownerDocument.defaultView.getComputedStyle(e).animationName)).toBe('none');
 await page.getByRole('button',{name:'Annuler',exact:true}).click();
 await expect(page.locator('#analysis-status .kibo-lab')).toHaveCount(0);
 release();
 await expect(page.getByLabel('Décris ton repas')).toHaveValue('riz');
 await expect(page.getByRole('button',{name:'Analyser le repas'})).toBeEnabled();
 await expect(page.getByRole('dialog')).toBeHidden()
});
test('démo : chargement animé puis analyse explicitement sans IA ni requête privée',async({page})=>{
 let calls=0;page.on('request',req=>{if(new URL(req.url()).pathname==='/api/meals/estimate')calls++});
 let release;const gate=new Promise(resolve=>release=resolve);
 await page.route('**/ciqual.json',async route=>{await gate;await route.continue()});
 await page.goto('/dist/',{waitUntil:'domcontentloaded'});
 await expect(page.getByText('Préparation du journal')).toBeVisible();release();
 await page.getByRole('button',{name:'Aperçu de l’atelier IA'}).click();
 await expect(page.getByRole('dialog').getByText(/Aperçu visuel uniquement/)).toBeVisible();
 await page.getByRole('button',{name:'Fermer',exact:true}).click();
 await page.getByLabel('Décris ton repas').fill('un bol de riz');
 await page.getByRole('button',{name:'Analyser le repas'}).click();
 await expect(page.getByRole('dialog').getByText('Démo · estimation Ciqual sans IA')).toBeVisible();
 expect(calls).toBe(0);
});


test('IA hybride : protéines déclarées, profils végétaux indicatifs et persistance de la correction',async({page})=>{
 await setupJournal(page);
 await page.route('**/api/meals/estimate',route=>route.fulfill({status:200,json:{...aiReply,groundedList:true,
  items:[{id:'RP',g:18,estimated:false},{id:'PP',g:26,estimated:false},{id:'19663',g:180,estimated:true,proteinLabel:{count:3,perUnit:5}}],
  unknown:[],warnings:[]}}));
 await page.getByLabel('Décris ton repas').fill('18 g de poudre de riz, 26 g de protéines de pois, trois petits-suisses maigres (5 g de protéines par pot)');
 await page.getByRole('button',{name:'Analyser le repas'}).click();
 const d=page.getByRole('dialog'),grams=d.locator('[data-weight="2"]');
 await expect(d.getByText('Analyse locale · IA et règles de vérification')).toBeVisible();
 await expect(d.getByRole('link',{name:/profil indicatif Pulsin/})).toBeVisible();
 await expect(d.getByRole('link',{name:/profil indicatif KoRo/})).toBeVisible();
 await expect(d.getByText(/5 g de protéines × 3 = 15 g/)).toBeVisible();
 await expect(d.locator('#total')).toContainText('51,1 g');
 await grams.fill('40');
 await expect(d.getByText(/incompatible avec le poids/)).toBeVisible();
 await expect(d.getByRole('button',{name:'Ajouter au journal'})).toBeDisabled();
 await grams.fill('210');
 await expect(d.locator('#total')).toContainText('51,1 g');
 await d.getByLabel(/Mémoriser ce repas/).check();
 await d.getByRole('button',{name:'Ajouter au journal'}).click();
 await expect(d).toBeHidden();
 await page.reload();
 const meal=page.getByRole('button',{name:/Protéine de riz.*Protéine de pois.*Petit-suisse/});
 await meal.click();
 await expect(d.getByText(/5 g de protéines × 3 = 15 g/)).toBeVisible();
 await expect(d.locator('#total')).toContainText('51,1 g');
 await d.getByRole('button',{name:'Fermer'}).click();
 await page.getByRole('button',{name:/Repas rapides/}).click();
 await d.getByRole('button',{name:/Repas favori/}).click();
 await expect(d.getByText(/5 g de protéines × 3 = 15 g/)).toBeVisible();
 await d.getByRole('button',{name:'Retirer la valeur d’étiquette'}).click();
 await expect(d.getByText(/5 g de protéines × 3 = 15 g/)).toHaveCount(0);
});

test('IA privée : aliment reconnu sans poids, aucun 100 g par pièce implicite',async({page})=>{
 await setupJournal(page);
 const mention='trois bagels';
 await page.route('**/api/meals/estimate',route=>route.fulfill({status:200,json:{...aiReply,groundedList:true,
   items:[],portions:[],unknown:[mention],pendingFoods:[{id:'7258',mention}],warnings:[]}}));
 await page.getByLabel('Décris ton repas').fill('Collation : '+mention);
 await page.getByRole('button',{name:'Analyser le repas'}).click();
 const d=page.getByRole('dialog'),save=d.getByRole('button',{name:'Ajouter au journal'});
 await expect(save).toBeDisabled();
 await d.getByRole('button',{name:/Renseigner le poids de Bagel/}).click();
 const weight=d.getByLabel('Poids en grammes de Bagel');
 await expect(weight).toHaveValue('');await expect(save).toBeDisabled();
 await weight.fill('96');await d.getByLabel(/J’ai traité tous les éléments/).check();await expect(save).toBeEnabled();
 await save.click();await expect(page.getByRole('button',{name:/Bagel/})).toBeVisible();
});
test('IA privée : une réponse sans référence ouvre la recherche et la saisie étiquette, sans fausse portion',async({page})=>{
 await setupJournal(page);await page.route('**/api/meals/estimate',route=>route.fulfill({status:422,json:{error:'no_food'}}));
 await page.getByLabel('Décris ton repas').fill('Une spécialité introuvable');
 await page.getByRole('button',{name:'Analyser le repas'}).click();
 const d=page.getByRole('dialog');await expect(d.getByLabel('Rechercher un aliment')).toBeVisible();
 await expect(d.getByText('Créer un aliment à partir d’une étiquette')).toBeVisible();
 await expect(d.getByRole('button',{name:'Ajouter au journal'})).toBeDisabled();
 await d.getByLabel('Rechercher un aliment').fill('macarons aux framboises');
 await expect(d.locator('#results button').first()).toContainText('Macaron moelleux fourré');
});
