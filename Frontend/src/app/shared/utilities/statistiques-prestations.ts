import type { OffreHote } from '../models/prestation.model';

export function bilan(offres: OffreHote[], mois: string) {
  const donnees = offres.map(({prestation:p,reservations}) => {
    const lignes = reservations.filter(r => !mois || r.creneau?.startsWith(mois));
    const confirmees = lignes.filter(r => r.statut === 'CONFIRMEE');
    const capacite = (p.creneaux ?? []).filter(c => !mois || c.date.startsWith(mois)).length * p.capaciteMax;
    const places = confirmees.reduce((n,r) => n + r.nombrePlaces, 0);
    return {titre:p.titre, capacite, places, confirmees, annulees:lignes.length-confirmees.length};
  });
  const reservations = donnees.flatMap(d => d.confirmees);
  const capacite = donnees.reduce((s,d) => s+d.capacite,0);
  const places = donnees.reduce((s,d) => s+d.places,0);
  const annulees = donnees.reduce((s,d) => s+d.annulees,0);
  const total = reservations.length+annulees;
  const montant = reservations.reduce((s,r) => s+Math.round((r.prixTotal ?? 0)*100),0)/100;
  return { capacite, places, annulees, montant, total, confirmees:reservations.length,
    incomplet: reservations.some(r => r.prixTotal == null),
    invites: reservations.reduce((s,r) => s+(r.invites?.length ?? 0),0),
    occupation: capacite ? Math.round(100*places/capacite) : null,
    annulation: total ? Math.round(100*annulees/total) : null,
    classement: donnees.filter(d => d.capacite || d.places).sort((a,b) => b.places-a.places).slice(0,5)
  };
}
