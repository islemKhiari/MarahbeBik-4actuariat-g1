import type { FormulaireOffre, OffreHote } from '../models/prestation.model';

export type Unite = 'minutes' | 'heures' | 'jours' | 'semaines' | 'mois';
export interface Preavis { valeur: number | null; unite: Unite; }
const minutes = {minutes:1, heures:60, jours:1440, semaines:10080};

export function preavis(initial: number, mois = 0): Preavis {
  if (mois > 0) return {valeur:mois,unite:'mois'};
  for (const unite of ['semaines','jours','heures'] as const) {
    if (initial && initial % minutes[unite] === 0) return {valeur:initial / minutes[unite],unite};
  }
  return {valeur:initial,unite:'minutes'};
}

export function enMinutes(p:Preavis) {
  return p.unite === 'mois' ? 1440 : (p.valeur ?? 0) * minutes[p.unite];
}

export function erreurPreavis(p:Preavis,annulation:boolean) {
  if (p.valeur == null) return 'Saisissez un délai.';
  if (!Number.isInteger(p.valeur)) return 'Utilisez un nombre entier dans cette unité.';
  if (p.unite === 'mois') return p.valeur < 1 || p.valeur > 12 ? 'Indiquez entre 1 et 12 mois.' : '';
  if (annulation && enMinutes(p)<1440) return 'Prévoyez au moins 1 jour complet (24 h) avant chaque séance.';
  if (p.valeur < 0) return 'Le délai ne peut pas être négatif.';
  if (enMinutes(p)>525600) return 'Le délai maximal est de 365 jours.';
  return '';
}

// Les chaînes datetime-local représentent l’heure civile de Tunis. Utiliser UTC
// pour les calculs calendaires évite toute dépendance au fuseau du navigateur.
export function dateLimite(date:string,p:Preavis) {
  const d = new Date(date.slice(0,16)+':00Z');
  if (!Number.isFinite(d.getTime()) || p.valeur == null || erreurPreavis(p,false)) return '';
  if (p.unite === 'mois') {
    const jour=d.getUTCDate();
    d.setUTCMonth(d.getUTCMonth()-p.valeur+1,0);
    d.setUTCDate(Math.min(jour,d.getUTCDate()));
  } else d.setUTCMinutes(d.getUTCMinutes()-enMinutes(p));
  return d.toISOString().slice(0,16);
}

export function expiree(limite:string,maintenant=Date.now()) {
  return !!limite && Date.parse(limite.slice(0,19)+'+01:00') < maintenant;
}

export function erreurPlaces(places:number,max:number) {
  if (!Number.isInteger(places) || places < 1) return 'Choisissez un nombre entier de participants, au moins 1.';
  if (places>max) return 'Maximum autorisé pour ce créneau et ce séjour · '+max+' place(s).';
  return '';
}

export function erreursOffre(f:FormulaireOffre, origine:OffreHote | undefined, modification:Preavis,
                             annulation:Preavis, photos:string, photoValide:(url:string)=>boolean,
                             maintenant=Date.now()) {
  const erreurs:Record<string,string>={};
  const infos=f.infos;
  const texte=(cle:string,valeur:string|null|undefined,max:number)=>{
    if (valeur && !valeur.trim()) erreurs[cle]='Supprimez les espaces ou saisissez du texte.';
    else if ((valeur?.length ?? 0)>max) erreurs[cle]='Limitez ce champ à '+max+' caractères.';
  };
  texte('titre',f.titre,255);
  if (!f.titre?.trim()) erreurs['titre']='Donnez un nom à votre activité.';
  texte('description',f.description,1000);
  texte('lieu',infos?.rendezVous,255);
  texte('inclus',infos?.inclus,600);
  texte('materiel',infos?.aPrevoir,600);
  if (!f.hebergementId) erreurs['maison']='Sélectionnez votre maison.';
  if (!f.categorie) erreurs['categorie']='Sélectionnez une catégorie.';
  if (!Number.isFinite(f.prix) || f.prix<0 || f.prix>=1e17) erreurs['prix']='Saisissez un tarif positif ou 0 pour une activité gratuite.';
  else if (Math.abs(f.prix*100-Math.round(f.prix*100))>0.000001) erreurs['prix']='Limitez le tarif à deux décimales.';
  const minimum = Math.max(1,...(origine?.prestation.creneaux ?? []).map(c=>origine!.prestation.capaciteMax-c.placesRestantes));
  if (!Number.isInteger(f.capaciteMax) || f.capaciteMax<1 || f.capaciteMax>2147483647) erreurs['capacite']='Indiquez un nombre entier de places, au moins 1.';
  else if (f.capaciteMax < minimum) erreurs['capacite']=minimum+' places sont déjà réservées sur un créneau.';
  const inscrits=origine?.reservations.filter(r=>r.statut==='CONFIRMEE' && !r.terminee) ?? [];
  const invites=Math.max(0,...inscrits.map(r=>r.invites.length));
  if (f.maxInvites==null || !Number.isInteger(f.maxInvites) || f.maxInvites<0) erreurs['invites']='Indiquez un entier positif ou 0 pour les résidents uniquement.';
  else if (f.maxInvites<invites) erreurs['invites']=invites+' invités sont déjà inscrits ensemble.';
  else if (f.capaciteMax>0 && f.maxInvites>=f.capaciteMax) erreurs['invites']='Gardez une place pour un résident. Maximum · '+(f.capaciteMax-1)+'.';
  if (infos?.dureeMinutes!=null && (!Number.isInteger(infos.dureeMinutes) || infos.dureeMinutes<1 || infos.dureeMinutes>1440))
    erreurs['duree']='La durée doit être comprise entre 1 et 1 440 minutes entières.';
  else if (inscrits.length && infos?.dureeMinutes!==origine?.prestation.infos?.dureeMinutes)
    erreurs['duree']='Conservez la durée initiale tant qu’une inscription est en cours ou à venir.';
  const urls=photos.split(/\r?\n/).map(u=>u.trim());
  if (urls.filter(Boolean).length>6) erreurs['photos']='Conservez six photos au maximum.';
  else for (const [index,url] of urls.entries()) {
    if (!url) continue;
    if (!photoValide(url)) { erreurs['photos']='Ligne '+(index+1)+' · vérifiez le lien de cette photo.'; break; }
    if (urls.indexOf(url)!==index) { erreurs['photos']='Ligne '+(index+1)+' · cette photo est déjà présente.'; break; }
  }
  const dates=[f.date,...f.autresHoraires].map(d=>(d || '').slice(0,16));
  const precedents=origine?.prestation.creneaux?.map(c=>c.date.slice(0,16)) ?? [];
  dates.forEach((d,i)=>{
    const cle=i?'horaire'+(i-1):'date';
    const instant=Date.parse(d+':00+01:00');
    if (!d || !Number.isFinite(instant)) erreurs[cle]='Choisissez une date et une heure complètes.';
    else if (dates.indexOf(d)!==dates.lastIndexOf(d)) erreurs[cle]='Cet horaire est en double. Choisissez une autre heure.';
    else if (!precedents.includes(d) && instant<=maintenant) erreurs[cle]='Choisissez une date à venir, heure de Tunis.';
  });
  if (origine?.reservations.some(r=>!dates.includes(r.creneau.slice(0,16))))
    erreurs['horaires']='Un créneau déjà réservé manque. Rétablissez son jour et son heure.';
  for (const [cle,p] of [['annulation',annulation],['modification',modification]] as const) {
    const message=erreurPreavis(p,cle==='annulation');
    if (message) erreurs[cle]=message;
  }
  return erreurs;
}
