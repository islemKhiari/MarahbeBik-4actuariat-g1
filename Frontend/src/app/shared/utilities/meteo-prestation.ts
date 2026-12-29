import type { Environnement, OffreHote, PrestationDTO } from '../models/prestation.model';

export function itineraire(adresse?:string, ville?:string) {
  if (!adresse?.trim() || !ville?.trim()) return '';
  return 'https://www.google.com/maps/dir/?api=1&destination=' +
    encodeURIComponent([adresse.trim(),ville.trim(),'Tunisie'].join(', '));
}

export function jourTunis() {
  return new Intl.DateTimeFormat('sv-SE',{timeZone:'Africa/Tunis'}).format(new Date());
}

export function dansHorizon(date:string, aujourdHui=jourTunis()) {
  const jours = (Date.parse(date.slice(0,10))-Date.parse(aujourdHui))/86400000;
  return jours >= 0 && jours < 16;
}

export interface Bulletin {
  time:string[];
  temperature_2m:(number|null)[];
  precipitation_probability:(number|null)[];
  wind_speed_10m:(number|null)[];
}

export function conditions(b:Bulletin,date:string) {
  const i = b.time.indexOf(date.slice(0,13)+':00');
  if (i<0 || !Number.isFinite(b.temperature_2m[i])) return '';
  const pluie = b.precipitation_probability[i], vent = b.wind_speed_10m[i];
  const valeurs = [Math.round(b.temperature_2m[i]!)+' °C'];
  if (Number.isFinite(pluie)) valeurs.push('Pluie '+pluie+' %');
  if (Number.isFinite(vent)) valeurs.push('Vent '+Math.round(vent!)+' km/h');
  return valeurs.join(' · ');
}

async function lire(url:string) {
  const r = await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(8000)});
  if (!r.ok) throw new Error('Météo indisponible');
  return r.json();
}

const cache = new Map<string,{fin:number, valeur:Promise<Bulletin>}>();
export function previsions(ville:string):Promise<Bulletin> {
  const cle = ville.trim().toLowerCase();
  const enCache = cache.get(cle);
  if (enCache && enCache.fin>Date.now()) return enCache.valeur;
  const valeur = chargerVille(ville).catch(e=>{cache.delete(cle);throw e;});
  cache.set(cle,{fin:Date.now()+15*60000,valeur});
  return valeur;
}

async function chargerVille(ville:string):Promise<Bulletin> {
  const recherche = await lire('https://geocoding-api.open-meteo.com/v1/search?countryCode=TN&language=fr&count=5&name='+encodeURIComponent(ville.trim()));
  const normaliser = (v:string) => v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
  const lieu = recherche.results?.find((r:{country_code:string;name:string}) =>
    r.country_code==='TN' && normaliser(r.name)===normaliser(ville));
  if (!lieu || !Number.isFinite(lieu.latitude) || !Number.isFinite(lieu.longitude)) throw new Error('Ville inconnue');
  const params = new URLSearchParams({latitude:String(lieu.latitude),longitude:String(lieu.longitude),
    timezone:'Africa/Tunis',forecast_days:'16',hourly:'temperature_2m,precipitation_probability,wind_speed_10m'});
  const data = await lire('https://api.open-meteo.com/v1/forecast?'+params);
  if (!['time','temperature_2m','precipitation_probability','wind_speed_10m'].every(k=>Array.isArray(data.hourly?.[k])))
    throw new Error('Bulletin incomplet');
  return data.hourly;
}

export type Profil = Pick<PrestationDTO,'categorie'|'environnement'|'infos'>;
export const niveaux=['Favorables','À surveiller','Défavorables','Données insuffisantes'];
export function milieu(p:Profil):Environnement {
  return p.environnement || (['SPORT','EXCURSION'].includes(p.categorie) ? 'EXTERIEUR' :
    ['BIEN_ETRE','RESTAURATION'].includes(p.categorie) ? 'INTERIEUR' : 'MIXTE');
}
export const instantTunis = (d:string)=>Date.parse(d.slice(0,16)+':00+01:00');
export function libelleHoraire(d:string) {return d.slice(8,10)+'/'+d.slice(5,7)+' à '+d.slice(11,16);}

// Indicateur de planification indicatif, calculé sur toutes les heures touchées.
export function analyse(b:Bulletin|undefined,date:string,p:Profil) {
  const inconnu={niveau:3,score:999,texte:'Prévision incomplète ou indisponible'};
  if (!b) return inconnu;
  const i=b.time.indexOf(date.slice(0,13)+':00');
  const n=Math.ceil((Number(date.slice(14,16))+(p.infos?.dureeMinutes || 60))/60);
  if(i<0 || !Number.isFinite(n) || n<1 || n>25) return inconnu;
  let pluie=0,vent=0,min=Infinity,max=-Infinity;
  for(let j=i;j<i+n;j++){
    const t=b.temperature_2m[j],v=b.wind_speed_10m[j],r=b.precipitation_probability[j];
    if(t==null || v==null || r==null || ![t,v,r].every(Number.isFinite)) return inconnu;
    pluie=Math.max(pluie,r);vent=Math.max(vent,v);min=Math.min(min,t);max=Math.max(max,t);
  }
  const interieur=milieu(p)==='INTERIEUR', mixte=milieu(p)==='MIXTE';
  const sport=p.categorie==='SPORT', sensible=sport || p.categorie==='EXCURSION';
  const rouge=pluie>=(mixte?85:70) || vent>=(mixte?55:sensible?40:50) || max>=(sport?35:39) || min<5;
  const orange=pluie>=(mixte?55:35) || vent>=(sensible?25:35) || max>=(sport?30:34) || min<10;
  const niveau=interieur ? (rouge ? 1:0) : rouge ? 2 : orange ? 1 : 0;
  const score=niveau*200+(interieur?0:pluie*.6+vent*.5+Math.max(0,max-25,17-min));
  const temp=Math.round(min)===Math.round(max)? Math.round(min) : Math.round(min)+' à '+Math.round(max);
  return {niveau,score,texte:temp+' °C · Pluie '+pluie+' % · Vent '+Math.round(vent)+' km/h'};
}

export function alternatives(b:Bulletin,date:string,p:Profil,autres:string[],now=Date.now()){
  const debut=instantTunis(date);
  const maximum=Math.min(1,analyse(b,date,p).niveau);
  const duree=(p.infos?.dureeMinutes||60)*60000;
  const occupes=autres.filter(Boolean).map(instantTunis);
  const choix=b.time.filter(d=>{
    const t=instantTunis(d), h=+d.slice(11,13);
    return t>now && Math.abs(t-debut)<=72*3600000 && t!==debut && h>=8 &&
      h+duree/3600000<=21 && !occupes.some(o=>Math.abs(o-t)<duree);
  }).map(d=>({date:d,...analyse(b,d,p)})).filter(a=>a.niveau<=maximum)
    .sort((a,c)=>a.score-c.score || Math.abs(instantTunis(a.date)-debut)-Math.abs(instantTunis(c.date)-debut));
  const resultat:typeof choix=[];
  for(const item of choix) {
    if(resultat.every(x=>Math.abs(instantTunis(x.date)-instantTunis(item.date))>=Math.max(7200000,duree)))
      resultat.push(item);
    if(resultat.length===3) break;
  }
  return resultat;
}

export function prochaines(offres:OffreHote[],now=Date.now()) {
  return offres.flatMap(({prestation:p,reservations})=>[...new Set([p.date,...(p.autresHoraires||[])])].filter(Boolean).map(date=>{
    const inscrits=reservations.filter(r=>r.statut==='CONFIRMEE' && r.creneau?.slice(0,16)===date.slice(0,16))
      .reduce((n,r)=>n+r.nombrePlaces,0);
    return {p,date,inscrits};
  })).filter(s=>instantTunis(s.date)>now && instantTunis(s.date)<=now+48*3600000 && (s.p.active || s.inscrits>0))
    .sort((a,b)=>a.date.localeCompare(b.date));
}
