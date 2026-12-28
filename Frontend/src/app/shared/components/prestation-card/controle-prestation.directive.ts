import { AfterViewInit, Directive, DoCheck, ElementRef, inject, Input, OnDestroy, Renderer2 } from '@angular/core';
import { NgModel } from '@angular/forms';

let numero = 0;

// Un seul retour par champ, y compris quand la valeur d’un autre champ le rend invalide.
@Directive({selector:'[mbControle]', standalone:true})
export class ControlePrestationDirective implements AfterViewInit, DoCheck, OnDestroy {
  private champ = inject(ElementRef<HTMLInputElement>).nativeElement;
  private controle = inject(NgModel,{self:true});
  private rendu = inject(Renderer2);
  private aide:HTMLElement = this.rendu.createElement('small');
  private dernier = '';
  @Input() mbControle?: string;
  @Input() succes = 'Valeur valide';
  @Input() afficherControle = false;

  ngAfterViewInit() {
    this.aide.hidden=true;
    this.aide.id = 'validation-prestation-'+(++numero);
    this.aide.setAttribute('aria-live','polite');
    this.aide.style.cssText='font-size:12px;font-weight:500;line-height:1.45;text-align:left;overflow-wrap:anywhere;grid-column:1/-1';
    this.rendu.insertBefore(this.champ.parentNode,this.aide,this.champ.nextSibling);
    this.champ.setAttribute('aria-describedby',this.aide.id);
    this.actualiser();
  }
  ngDoCheck() { if (this.aide.parentNode) this.actualiser(); }
  private actualiser() {
    const champ=this.champ;
    const erreur=champ.validity.badInput ? 'Complétez la valeur saisie.' : this.mbControle;
    const visible=!champ.disabled && (this.afficherControle || this.controle.dirty || this.controle.touched ||
      (!!erreur && !!champ.value));
    const message= !visible ? '' : erreur ? '✕ '+erreur : champ.value ? '✓ '+this.succes : '';
    if (message===this.dernier) return;
    this.dernier=message;
    const couleur=erreur?'#b42318':'#08744c';
    this.aide.hidden=!message;
    this.aide.textContent=message;
    this.aide.style.color=couleur;
    champ.style.borderColor=message?couleur:'';
    champ.style.backgroundColor=message?(erreur?'#fff5f4':'#f1fcf6'):'';
    champ.style.boxShadow=message?'0 0 0 1px '+couleur+'36':'';
    if (message) champ.setAttribute('aria-invalid',erreur?'true':'false');
    else champ.removeAttribute('aria-invalid');
  }
  ngOnDestroy() { this.aide.remove(); }
}
