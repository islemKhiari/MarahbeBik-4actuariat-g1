import type { ReservationPrestationDTO } from '../models/prestation.model';

const dateIcs = (date: Date) => date.toISOString().slice(0,19).replace(/[-:]/g, '') + 'Z';
const texteIcs = (texte: string) => texte.replace(/\\/g, '\\\\').replace(/[\r\n]+/g, '\\n').replace(/[,;]/g, '\\$&');

// Une ligne iCalendar occupe au maximum 75 octets, sans couper de caractère UTF-8.
function plier(ligne: string) {
  let longueur = 0;
  let resultat = '';
  const encodeur = new TextEncoder();
  for (const lettre of ligne) {
    const taille = encodeur.encode(lettre).length;
    if (longueur + taille > 75) {
      resultat += '\r\n ';
      longueur = 1;
    }
    longueur += taille;
    resultat += lettre;
  }
  return resultat;
}

export function calendrier(r: ReservationPrestationDTO, date = new Date()) {
  if (!r.debutUtc || r.statut !== 'CONFIRMEE' || r.terminee) return null;
  const lignes = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//MarahbeBik//Prestations//FR',
    'BEGIN:VEVENT', 'UID:prestation-' + r.id + '@marahbebik.local', 'DTSTAMP:' + dateIcs(date),
    'SEQUENCE:' + (r.revision ?? 0), 'DTSTART:' + dateIcs(new Date(r.debutUtc))];
  if (r.finUtc) lignes.push('DTEND:' + dateIcs(new Date(r.finUtc)));
  lignes.push('SUMMARY:' + texteIcs(r.titre));
  if (r.rendezVous) lignes.push('LOCATION:' + texteIcs(r.rendezVous));
  lignes.push('STATUS:CONFIRMED','END:VEVENT','END:VCALENDAR','');
  return lignes.map(plier).join('\r\n');
}

export function exporterAgenda(r: ReservationPrestationDTO) {
  const contenu = calendrier(r);
  if (!contenu) return;
  const lien = document.createElement('a');
  lien.href = URL.createObjectURL(new Blob([contenu], {type: 'text/calendar;charset=utf-8'}));
  lien.download = 'activite-marahbebik.ics';
  lien.click();
  setTimeout(() => URL.revokeObjectURL(lien.href), 1000);
}
