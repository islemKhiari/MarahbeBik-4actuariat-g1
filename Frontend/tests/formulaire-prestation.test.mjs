import {test} from 'node:test';
import assert from 'node:assert/strict';
import {dateLimite, enMinutes, erreurPreavis, erreursOffre, erreurPlaces, expiree, preavis} from '../src/app/shared/utilities/formulaire-prestation.ts';
import {erreurInvite} from '../src/app/shared/utilities/groupe-prestation.ts';

const offre = {titre:'Atelier', description:'', prix:65, capaciteMax:6, maxInvites:5, hebergementId:6,
  categorie:'CULTURE', date:'2028-03-31T10:30', autresHoraires:[], infos:{dureeMinutes:90}};
const valider = (champs={},photos='',origine) => erreursOffre({...offre,...champs},origine,preavis(120),
  preavis(1440),photos,url=>url.startsWith('https://'),Date.parse('2027-01-02T00:00Z'));

test('un jour minimum pour annuler, changements indépendants',()=>{
  for (const valeur of [0,1,60,1439]) assert.ok(erreurPreavis(preavis(valeur),true));
  assert.equal(erreurPreavis(preavis(1440),true),'');
  assert.equal(erreurPreavis(preavis(0),false),'');
  assert.equal(enMinutes({valeur:2,unite:'semaines'}),20160);
  assert.ok(erreurPreavis({valeur:13,unite:'mois'},true));
  assert.ok(erreurPreavis({valeur:1.5,unite:'jours'},true));
});
test('la fin de mois et le jour bissextile correspondent au calendrier de Tunis',()=>{
  const mois={valeur:1,unite:'mois'};
  assert.equal(dateLimite(offre.date,mois),'2028-02-29T10:30');
  assert.equal(dateLimite('2027-03-31T17:45',mois),'2027-02-28T17:45');
  assert.equal(dateLimite('2027-01-01T09:00',preavis(1440)),'2026-12-31T09:00');
  assert.equal(expiree('2027-01-01T09:00',Date.parse('2027-01-01T08:00Z')),false);
  assert.equal(expiree('2027-01-01T09:00',Date.parse('2027-01-01T08:00:01Z')),true);
});
test('erreurs simultanées, correction et tarif gratuit',()=>{
  const erreurs=valider({titre:' ',prix:-1,maxInvites:6,infos:{dureeMinutes:0},date:'2026-12-31T23:59'});
  assert.deepEqual(Object.keys(erreurs).sort(),['date','duree','invites','prix','titre']);
  assert.deepEqual(valider({prix:0}),{});
  assert.ok(valider({prix:1.234}).prix);
  assert.ok(valider({capaciteMax:1.7}).capacite);
  assert.equal(erreurPlaces(1,1),'');
  assert.ok(erreurPlaces(5,4));
});
test('photos et horaires indiquent les éléments à corriger',()=>{
  assert.match(valider({},'https://x.test/p.jpg\nhttp://x.test').photos,/Ligne 2/);
  assert.match(valider({},'https://x.test\nhttps://x.test').photos,/déjà/);
  const doublon=valider({autresHoraires:[offre.date]});
  assert.ok(doublon.date && doublon.horaire0);
});
test('protection des places et des invités confirmés',()=>{
  const origine={prestation:{...offre,creneaux:[{date:offre.date,placesRestantes:1}]},
    reservations:[{statut:'CONFIRMEE',creneau:offre.date,invites:['Inès','Amir']}]};
  const erreurs=valider({capaciteMax:4,maxInvites:1,infos:{dureeMinutes:45}},'',origine);
  assert.ok(erreurs.capacite && erreurs.invites && erreurs.duree);
});
test('chaque nom du groupe est contrôlé',()=>{
  const s={voyageurs:['Nour']};
  assert.ok(erreurInvite(s,['nour'],0));
  assert.ok(erreurInvite(s,['Ali',' ALI '],0));
  assert.ok(erreurInvite(s,['Ali',' ALI '],1));
  assert.equal(erreurInvite(s,['Inès Ben Ali'],0),'');
});
