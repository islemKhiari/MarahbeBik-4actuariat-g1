import test from 'node:test';
import assert from 'node:assert/strict';
import { analyse, alternatives, prochaines, instantTunis } from '../src/app/shared/utilities/meteo-prestation.ts';
import { offresVerifiees, autresCriteres } from '../src/app/shared/utilities/recherche-prestations.ts';

const date='2027-01-01T10:00';
const now=instantTunis(date)-3600000;
const p={id:1,hebergementId:2,prix:80,active:true,categorie:'EXCURSION',date,infos:{dureeMinutes:90}};
function bulletin(){
  return {time:Array.from({length:72},(_,i)=>new Date(Date.UTC(2027,0,1,i)).toISOString().slice(0,16)),
    temperature_2m:Array(72).fill(22),precipitation_probability:Array(72).fill(0),wind_speed_10m:Array(72).fill(10)};
}
test('risque maximal sur la durée, impact réduit en intérieur, données manquantes',()=>{
  const b=bulletin();
  assert.equal(analyse(b,date,p).niveau,0);
  b.wind_speed_10m[11]=30;
  assert.equal(analyse(b,date,p).niveau,1);
  b.precipitation_probability[11]=85;
  assert.equal(analyse(b,date,p).niveau,2);
  assert.equal(analyse(b,date,{...p,environnement:'INTERIEUR'}).niveau,1);
  b.wind_speed_10m[11]=null;
  assert.equal(analyse(b,date,p).niveau,3);
});
test('trois alternatives futures sans conflit ni heure défavorable',()=>{
  const b=bulletin();
  b.precipitation_probability[12]=90;
  const options=alternatives(b,date,p,['2027-01-01T14:00'],now);
  assert.equal(options.length,3);
  for(const x of options){
    assert.ok(instantTunis(x.date)>now && x.date!==date && x.niveau<2);
    assert.ok(Math.abs(instantTunis(x.date)-instantTunis('2027-01-01T14:00'))>=5400000);
  }
});
test('fenêtre de 48 h, offre suspendue avec inscrits, annulations exclues',()=>{
  const offre={prestation:{...p,active:false,autresHoraires:['2027-01-03T09:01']},
    reservations:[{statut:'CONFIRMEE',creneau:date,nombrePlaces:2},{statut:'ANNULEE',creneau:date,nombrePlaces:4}]};
  assert.equal(prochaines([offre],now)[0].inscrits,2);
  assert.equal(prochaines([{...offre,prestation:{...offre.prestation,active:true}}],now).length,1);
  assert.equal(prochaines([offre],instantTunis(date)).length,0);
});
test('idées sans réservation préalable dans plusieurs villes, sans créneau complet ou bloqué',()=>{
  const villes=new Map([[1,'Tunis'],[2,'Hammamet']]);
  const demande={places:2,budget:160,ville:'',categorie:'',debut:'',fin:''};
  const offres=[1,2,3,4].map(id=>({...p,id,hebergementId:id%2+1,
    creneaux:[{date,placesRestantes:id===3?0:2,motif:id===4?'Suspendu':null}]}));
  assert.deepEqual(offresVerifiees(offres,demande,villes).map(x=>x.p.id),[1,2]);
  assert.deepEqual(offresVerifiees(offres,{...demande,ville:'Tunis'},villes).map(x=>x.p.id),[2]);
});
test('seules les alternatives possibles sont proposées et la taille du groupe reste fixe',()=>{
  const villes=new Map([[2,'Hammamet']]);
  const demande={places:3,budget:200,ville:'Hammamet',categorie:'EXCURSION',debut:'',fin:''};
  const offres=[{...p,creneaux:[{date,placesRestantes:3}]}];
  const choix=autresCriteres(offres,demande,villes);
  assert.deepEqual(choix.map(x=>x.criteres),[{...demande,budget:null}]);
  assert.deepEqual(autresCriteres(offres,{...demande,places:4},villes),[]);
  assert.equal(demande.budget,200);
});

test('recherche libre dans le catalogue sans séjour, budget du groupe, ville, dates et horaire',()=>{
  const villes=new Map([[2,'Hammamet']]);
  const crit={places:3,budget:240,ville:'hammamet',categorie:'',debut:'',fin:''};
  const offres=[{...p,creneaux:[{date,placesRestantes:5,motif:'complet'},{date:'2027-01-01T11:00',placesRestantes:3}]}];
  const r=offresVerifiees(offres,crit,villes);
  assert.equal(r[0].total,240);
  assert.equal(r[0].date,'2027-01-01T11:00');
  for (const modif of [{places:4,budget:500},{budget:239.99},{ville:'Tunis'},{debut:'2027-01-02'},{categorie:'SPORT'}])
    assert.deepEqual(offresVerifiees(offres,{...crit,...modif},villes),[]);
});
