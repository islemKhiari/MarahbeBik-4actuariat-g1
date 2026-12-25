import { test } from 'node:test';
import assert from 'node:assert/strict';
import { choixInitial, dateCatalogue, horairesConnus, prochain, messagePrestation, montant, statutSejour } from '../src/app/shared/utilities/prestations.ts';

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
