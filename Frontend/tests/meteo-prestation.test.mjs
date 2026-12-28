import test from 'node:test';
import assert from 'node:assert/strict';
import { itineraire, dansHorizon, conditions } from '../src/app/shared/utilities/meteo-prestation.ts';

test('itinéraire vers une adresse complète uniquement',()=>{
  assert.equal(itineraire('','Tunis'),'');
  const u=new URL(itineraire('Rue A & B','Béja'));
  assert.equal(u.searchParams.get('destination'),'Rue A & B, Béja, Tunisie');
  assert.equal(u.searchParams.get('api'),'1');
});

test('seize jours incluant aujourd’hui, même au changement d’année',()=>{
  for (const [date,ok] of [['2026-12-19',false],['2026-12-20',true],['2027-01-04',true],['2027-01-05',false]])
    assert.equal(dansHorizon(date+'T11:30','2026-12-20'),ok);
});

test('heure locale, zéro pluie et vent manquant',()=>{
  const b={time:['2027-01-01T14:00'],temperature_2m:[16.2],precipitation_probability:[0],wind_speed_10m:[null]};
  assert.equal(conditions(b,'2027-01-01T14:30'),'16 °C · Pluie 0 %');
  assert.equal(conditions(b,'2027-01-01T15:00'),'');
});
