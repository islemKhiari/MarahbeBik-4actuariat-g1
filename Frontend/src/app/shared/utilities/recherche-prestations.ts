import type { PrestationDTO } from '../models/prestation.model';

export interface Criteres {
  places:number; budget:number|null; ville:string; categorie:string;
  debut:string; fin:string; enfants:boolean;
}

export function autresCriteres(offres:PrestationDTO[],c:Criteres,villes:Map<number,string>) {
  const choix:{titre:string;criteres:Criteres}[]=[];
  const essayer=(titre:string,modif:Partial<Criteres>)=>{
    const criteres={...c,...modif};
    if(offresVerifiees(offres,criteres,villes).length)choix.push({titre,criteres});
  };
  if(c.debut || c.fin)essayer('Voir les autres dates',{debut:'',fin:''});
  if(c.ville)essayer('Explorer les autres villes',{ville:''});
  if(c.budget!=null)essayer('Voir aussi les tarifs supérieurs',{budget:null});
  if(c.categorie)essayer('Voir toutes les catégories',{categorie:''});
  return choix;
}

export function offresVerifiees(offres:PrestationDTO[],c:Criteres,villes:Map<number,string>) {
  const cle=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
  return offres.flatMap(p=>{
    if(!p.active || p.prix==null || !Number.isFinite(+p.prix) || p.prix<0 ||
      (c.ville && cle(villes.get(p.hebergementId)||'')!==cle(c.ville)) ||
      (c.categorie && p.categorie!==c.categorie))return [];
    const cout=Math.round(p.prix*100)*c.places;
    if(c.budget!=null && cout>Math.round(c.budget*100))return [];
    const dates=(p.creneaux||[]).filter(d=>!d.motif && d.placesRestantes>=c.places &&
      (!c.debut || d.date.slice(0,10)>=c.debut) && (!c.fin || d.date.slice(0,10)<=c.fin));
    return dates.length ? [{p,total:cout/100,date:dates[0].date,libres:dates[0].placesRestantes}] : [];
  }).sort((a,b)=>a.date.localeCompare(b.date));
}
