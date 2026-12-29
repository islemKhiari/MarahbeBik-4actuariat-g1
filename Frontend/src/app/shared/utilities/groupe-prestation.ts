import type { ChoixSejour } from '../models/prestation.model';

type Sejour = Pick<ChoixSejour, 'voyageurs' | 'nombreVoyageurs' | 'maxInvites'>;
export function residents(s: Sejour) { return Math.max(1, s.nombreVoyageurs ?? 1); }
export function plafond(s: Sejour, libres: number) {
  return Math.min(libres, residents(s) + (s.maxInvites ?? 0));
}
export function erreurInvite(s:Sejour, noms:string[], i:number) {
  const cle = (n:string) => n.trim().replace(/ +/g,' ').toLowerCase();
  const n = noms[i] ?? '';
  if (!n.trim()) return 'Saisissez le nom de cet invité.';
  if (n.length>100 || !/^[\p{L}][\p{L}\p{M} .’'-]{1,99}$/u.test(n.trim()))
    return 'Utilisez au moins deux caractères, sans chiffres ni symboles spéciaux.';
  if (s.voyageurs.some(v => cle(v)===cle(n))) return 'Cette personne figure déjà dans le séjour.';
  if (noms.some((v,j) => i!==j && cle(v)===cle(n))) return 'Cet invité figure deux fois dans le groupe.';
  return '';
}
export function erreurGroupe(s: Sejour, places: number, noms: string[], coches: number) {
  if (!Number.isInteger(places) || places < 1) return 'Choisissez un nombre entier de places.';
  if (noms.length > s.maxInvites) return 'Le plafond d’invités de cette activité est dépassé.';
  const reste = places - noms.length;
  if (reste < 1) return 'Au moins une personne du séjour doit participer.';
  if (reste > residents(s)) return 'Ajoutez les noms des invités extérieurs ou réduisez les places.';
  if (coches > reste) return 'Décochez les participants du séjour en trop.';
  for (let i=0;i<noms.length;i++) {
    const erreur=erreurInvite(s,noms,i);
    if (erreur) return erreur;
  }
  return '';
}
