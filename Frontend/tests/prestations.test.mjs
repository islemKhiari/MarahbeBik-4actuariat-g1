import { test } from 'node:test';
import { erreurGroupe, plafond } from '../src/app/shared/utilities/groupe-prestation.ts';
import { bilan } from '../src/app/shared/utilities/statistiques-prestations.ts';
import assert from 'node:assert/strict';
import { calendrier } from '../src/app/shared/utilities/agenda-prestations.ts';
import { filtrerHoraires, normaliser, photoValide, duree, choixInitial, dateCatalogue, horairesConnus, prochain, messagePrestation, montant, statutSejour } from '../src/app/shared/utilities/prestations.ts';

test('une personne du séjour avec cinq invités et un plafond de six places', () => {
  const s = {nombreVoyageurs:1,voyageurs:['Malek'],maxInvites:5};
  assert.equal(plafond(s,12),6);
  assert.equal(plafond(s,3),3);
  assert.equal(erreurGroupe(s,6,['Ali','Yassine','Nour','Salem','Zied'],1),'');
  assert.ok(erreurGroupe(s,6,[],1));
  assert.ok(erreurGroupe(s,2,['malek'],1));
  assert.ok(erreurGroupe(s,3,['Nour',' Nour '],1));
  assert.ok(erreurGroupe(s,2,['123'],1));
  assert.ok(erreurGroupe(s,2,['Nour'],2));
  assert.ok(erreurGroupe({...s,maxInvites:0},2,['Nour'],1));
});
test('indicateurs par mois, places et montants sans les annulations', () => {
  const prestation = {titre:'Visite',capaciteMax:10,creneaux:[{date:'2027-01-05'},{date:'2027-02-09'}]};
  const r = {creneau:'2027-01-05',statut:'CONFIRMEE',prixTotal:19.80,nombrePlaces:2,invites:['Sana']};
  const offres = [{prestation,reservations:[r,{...r,statut:'ANNULEE'},{...r,creneau:'2027-02-09',prixTotal:null}]}];
  const jan = bilan(offres,'2027-01');
  assert.equal(jan.annulation,50);
  assert.equal(jan.occupation,20);
  assert.equal(jan.montant,19.80);
  assert.equal(jan.invites,1);
  assert.equal(jan.incomplet,false);
  assert.equal(bilan(offres,'').incomplet,true);
  assert.equal(bilan(offres,'2028-01').occupation,null);
});

const disponible = { id: 1, motif: null };
const autre = { id: 2, motif: null };
const annule = { id: 3, motif: 'Séjour annulé' };

test('aucun séjour ou aucun séjour compatible', () => {
  assert.equal(choixInitial([]), undefined);
  assert.equal(choixInitial([annule]), undefined);
});
test('sélection automatique du seul séjour compatible', () => {
  assert.equal(choixInitial([annule, disponible]), disponible);
});
test('plusieurs possibilités demandent un choix sauf si le séjour est déjà connu', () => {
  assert.equal(choixInitial([disponible, autre]), undefined);
  assert.equal(choixInitial([disponible, autre], 2), autre);
  assert.equal(choixInitial([disponible, annule, autre], 3), undefined);
});
test('la première disponibilité ignore les horaires complets', () => {
  const libre = { date: '2030-01-10T15:00:00', motif: null, placesRestantes: 3 };
  assert.equal(prochain({creneaux: [{ date: '2030-01-10T10:00:00', placesRestantes: 0, motif: 'Complet' }, libre]}), libre);
  assert.equal(prochain({creneaux: []}), undefined);
});
test('textes de statut et de prix', () => {
  assert.equal(statutSejour('ANNULEE'), 'Annulé');
  assert.equal(statutSejour('EN_ATTENTE'), 'En attente');
  assert.equal(statutSejour('TERMINEE'), 'Terminé');
  assert.equal(montant(12.5), '12,5 TND');
  assert.equal(montant(null), 'Tarif non enregistré');
});
test('les erreurs techniques restent distinctes des séjours absents', () => {
  const message = messagePrestation({status:503, error:{message:'HTTP 503 MS2 java.lang.Exception'}});
  assert.doesNotMatch(message, /HTTP|MS2|java|aucun séjour/i);
  assert.match(message, /Réessayez/);
  assert.equal(messagePrestation({status:409, error:{motif:'Complet'}}), 'Complet');
});

test('le tri fonctionne aussi lorsque le serveur renvoie seulement la date', () => {
  const ancien = { date: '2030-01-10T09:00:00', reservationIds: [] };
  const offre = { creneaux: [{ date: '2030-01-10T10:00:00', motif: null, placesRestantes: 1 }] };
  assert.equal(horairesConnus(ancien), false);
  assert.equal(prochain(ancien), undefined);
  assert.deepEqual([offre, ancien].sort((a,b) => dateCatalogue(a).localeCompare(dateCatalogue(b))), [ancien, offre]);
});
test('un horaire incomplet ne permet pas de réserver et un créneau complet reste distinct', () => {
  for (const creneaux of [null, [null], [{date:'2030-01-10T09:00:00'}]]) {
    assert.equal(horairesConnus({creneaux}), false);
    assert.equal(prochain({creneaux}), undefined);
  }
  const complet = {creneaux:[{date:'2030-01-10T09:00:00', placesRestantes:0, motif:'Complet'}]};
  assert.equal(horairesConnus(complet), true);
  assert.equal(prochain(complet), undefined);
});


test('un séjour demandé indisponible ne sélectionne pas silencieusement une autre maison', () => {
  assert.equal(choixInitial([disponible, annule], annule.id), undefined);
});

test('la date et la taille du groupe doivent correspondre au même créneau', () => {
  const matin = { date:'2030-10-02T09:00:00', placesRestantes:2 };
  const soir = { date:'2030-10-02T18:00:00', placesRestantes:4, motif:'Conflit' };
  const lendemain = { date:'2030-10-03T09:00:00', placesRestantes:6 };
  const p = { creneaux: [matin,soir,lendemain] };
  assert.equal(filtrerHoraires(p,'2030-10-02',3), null);
  assert.equal(prochain(filtrerHoraires(p,'',3)), lendemain);
  assert.equal(prochain(filtrerHoraires(p,'2030-10-02',2)), matin);
  assert.equal(filtrerHoraires({},'',2), null);
  assert.equal(p.creneaux.length,3);
});

test('recherche sans accents et affichage de durée', () => {
  assert.equal(normaliser('  MÉDINA  '),'medina');
  assert.deepEqual([null,30,60,75,123].map(duree),['','30 min','1 h','1 h 15','2 h 03']);
});

test('les images locales et HTTPS sont acceptées, les chemins ambigus sont refusés', () => {
  assert.ok(photoValide('/assets/prestations/medina-1.webp'));
  assert.ok(photoValide('https://example.org/medina.jpg?w=400'));
  for (const url of ['http://example.org/a','data:text/plain,1','javascript:alert(1)',
    '/assets/prestations/../photo.jpg','https://login@example.org/a','/photo.png']) assert.ok(!photoValide(url));
});

test('export agenda en UTC avec accents, textes échappés et sans les noms des voyageurs', () => {
  const res = {id:5, statut:'CONFIRMEE', revision:2, titre:'Poterie\nBEGIN:EVENT',
    debutUtc:'2030-10-02T08:00:00Z',finUtc:'2030-10-02T09:30:00Z', rendezVous:'Café, médina; ' + 'é'.repeat(100),
    participants:['Nour']};
  const ics = calendrier(res);
  assert.ok(ics.includes('DTSTART:20301002T080000Z\r\nDTEND:20301002T093000Z'));
  assert.ok(ics.includes('LOCATION:Café\\, médina\\;'));
  assert.ok(ics.includes('SUMMARY:Poterie\\nBEGIN:EVENT'));
  assert.ok(!ics.includes('Nour'));
  assert.ok(ics.split('\r\n').every(ligne => Buffer.byteLength(ligne) <= 75));
  assert.equal(calendrier({...res,statut:'ANNULEE'}),null);
  assert.equal(calendrier({...res,terminee:true}),null);
  assert.ok(!calendrier({...res,finUtc:null}).includes('DTEND'));
});
