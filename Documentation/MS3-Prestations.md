# MarahbeBik — Prestations et réservations d’activités

**Le voyageur choisit une activité, retrouve ses séjours compatibles, sélectionne un horaire et vérifie le montant avant de confirmer.** L’hôte pilote les horaires et les inscriptions de chacune de ses maisons. La connexion reste obligatoire pour consulter le catalogue, conformément aux règles actuelles de la passerelle et de MS3.

## Démonstration en cinq minutes

Préparer un compte hôte associé à une maison dans MS1 et un compte voyageur avec un séjour confirmé dans cette maison. Choisir une journée future comprise dans le séjour. Les exemples de tarifs et d’horaires ci-dessous sont à saisir pour la démonstration.

1. **Créer l’offre.** Dans le menu du compte hôte, ouvrir « Gérer mes prestations ». Créer « Atelier de poterie » à 25 TND par personne, avec quatre places à 10 h et quatre autres à 14 h. Choisir la maison et enregistrer.
2. **Trouver un créneau.** Avec le compte voyageur, ouvrir « Mes réservations » puis « Ajouter une prestation ». Seules les activités disponibles pour le séjour choisi apparaissent. Ouvrir l’atelier. Montrer la carte de la maison, les dates et le séjour présélectionné.
3. **Réserver.** Choisir 14 h et deux participants. Cocher éventuellement leurs noms. Ouvrir le récapitulatif et vérifier les 50 TND calculés par le serveur, la maison et la limite d’annulation. Confirmer, puis ouvrir « Voir mes prestations ».
4. **Montrer les contrôles.** Retourner sur l’atelier. Le créneau de 14 h est bloqué pour ce voyageur. Celui de 10 h demeure indépendant. Dans « Mes prestations », afficher le détail puis passer à trois places. Le total passe à 75 TND. L’hôte voit trois participants attendus et une place libre à 14 h.
5. **Annuler.** Montrer d’abord « Garder ma réservation », puis confirmer l’annulation. Vérifier l’onglet « Annulées » et la restitution des places. L’hôte peut suspendre l’offre et conserve son historique.

Pour illustrer RabbitMQ, réserver à nouveau, puis annuler **un séjour de démonstration** dans « Mes réservations ». Une fois l’événement reçu, les inscriptions futures correspondantes sont annulées. L’annulation d’un séjour peut entraîner une pénalité selon la politique de MS2.

Autres cas utiles pour la soutenance

- Ouvrir l’activité depuis le catalogue général avec deux séjours compatibles. Chaque carte est sélectionnable. Avec un seul séjour compatible, la sélection est automatique.
- Sur un compte sans réservation, montrer « Découvrir les hébergements ». Le bouton « Réessayer » est réservé aux problèmes de chargement.
- Avec un second compte, essayer de réserver plus de places qu’il n’en reste. Les réservations déjà confirmées conservent leur tarif même après une hausse du prix de l’offre.

## Problèmes traités

| Observation initiale | Comportement livré |
| --- | --- |
| Le voyageur voyait des numéros de séjour et des statuts techniques. | Cartes avec maison, ville, photo si fournie, dates, nombre de voyageurs, statut et motif d’indisponibilité. |
| Une erreur de lecture apparaissait comme une liste vide. | États distincts pour le chargement, l’absence de séjour, le séjour incompatible et la panne. |
| Une seule date par offre et une capacité maximale affichée sans le solde. | Plusieurs horaires réels par offre, capacité indépendante et affichage des places restantes. |
| L’ancien calcul reprenait le prix actuel et acceptait les valeurs négatives. | Tarif contrôlé et enregistré, calcul en décimal côté serveur, nouvelle vérification du prix à la confirmation. |
| La création et la modification acceptaient des horaires passés. | Vérification du séjour, de la date et du créneau lors de la sélection, du devis et de l’écriture. |
| Deux consommateurs de la même file appliquaient des validations différentes. | Un seul consommateur valide le message avant de transmettre l’annulation. Un événement répété ne libère pas deux fois les places. |
| L’hôte ne disposait pas d’un écran dédié. | Gestion des maisons autorisées, prix, catégories, capacité, horaires, publication, inscriptions et indicateurs. |
| Le projet ne testait que le chargement du contexte. | Tests Spring Boot, HTTP, accès par rôle, concurrence, tarification, historique et sélection des séjours. |

## Règles et décisions de conception

- **Identité.** MS3 utilise le champ `preferred_username` du JWT Keycloak comme MS2. Le voyageur ne saisit aucun identifiant. Un séjour doit être à son nom, confirmé et associé à la même maison. Les bornes arrivée et départ sont incluses, comme dans le code initial. MS2 ne fournit pas d’heure d’arrivée ni de départ.
- **Créneaux.** La date existante reste le premier horaire. Les autres sont stockés dans MS3. Un créneau commence à la minute près. Les places réservées s’additionnent par activité et par horaire. La capacité est identique pour tous les créneaux d’une offre. Les montants utilisent les deux décimales du modèle de prix existant.
- **Conflits.** Sans durée d’activité dans le modèle, deux départs à la même minute sont incompatibles pour le même compte voyageur. Deux horaires différents restent réservables. Une autre demande pour le même créneau passe par « Modifier les places ». Un verrou transactionnel MySQL par voyageur complète le verrou pessimiste sur la prestation. Le devis ne bloque aucune place.
- **Tarif.** La création utilise le prix de la base. Un prix renvoyé après le devis sert uniquement à détecter une variation. Un ancien enregistrement sans prix affiche « Tarif non enregistré ». Lors de sa première modification, l’écran annonce le montant au tarif en vigueur, qui devient son tarif enregistré.
- **Participants.** Le nombre de places reste soumis à la capacité. Le projet initial ne plafonne pas le groupe au nombre de voyageurs du séjour. Les noms facultatifs doivent appartenir à la liste de MS2. L’hôte voit le nom du titulaire si fourni et les participants déclarés. Les profils et identifiants de compte ne font pas partie de la réponse du tableau de bord.
- **Annulation.** Par défaut, le voyageur peut modifier ou annuler jusqu’au début de l’activité, strictement avant l’heure fixée. La suspension bloque les nouvelles inscriptions et les modifications, tout en autorisant les annulations dans le délai. L’annulation du séjour par MS2 annule toutes ses prestations futures, y compris en dehors du délai manuel.
- **Historique.** Faute de durée, l’interface classe une activité comme terminée dès son heure de début. L’état enregistré reste `CONFIRMEE` ou `ANNULEE`. Une inscription annulée demeure consultable. Un hôte ne peut pas supprimer une offre liée à une inscription, déplacer cette offre vers une autre maison ni retirer un horaire déjà réservé. Il peut suspendre la publication. Les rôles existants déterminent qui peut annuler ou supprimer une inscription.
- **Horloge.** `PRESTATIONS_ZONE` vaut par défaut `Africa/Tunis`. `PRESTATIONS_ANNULATION_MINUTES` vaut par défaut `0`. Une valeur de `60` fixe la limite de modification et d’annulation manuelles une heure avant le début. Les horaires s’affichent en heure locale de la maison.

## Contrats et données

Les routes ci-dessous ont été ajoutées à MS3 et utilisent les préfixes déjà routés par la passerelle. Les commandes existantes de création, mise à jour et annulation de prestation restent disponibles.

| Méthode et chemin via la passerelle | Rôle et résultat |
| --- | --- |
| `GET /api/reservations-prestations/sejours-disponibles/{prestationId}` | Voyageur. Séjours du compte, motifs et créneaux compatibles. |
| `GET /api/reservations-prestations/disponibles/{sejourId}` | Voyageur. Activités réservables pendant son séjour. |
| `POST /api/reservations-prestations/devis` | Voyageur. Vérification et montant sans écriture. |
| `GET /api/reservations-prestations/mes-reservations` | Voyageur. Historique, montants et actions autorisées. |
| `GET /api/prestations/hote/{maisonId}` | Hôte propriétaire. Offres et inscriptions de sa maison. |
| `PATCH /api/prestations/{id}/activation?active=true` | Hôte propriétaire. Réouverture ou suspension avec `false`. |

Le devis et la création prennent `prestationId`, `reservationSejourId`, `creneau`, `nombrePlaces` et éventuellement `participants`. Lors de la confirmation, Angular renvoie le prix unitaire annoncé pour détecter un changement. Le serveur fixe la date d’enregistrement et le statut. Les anciennes demandes sans créneau utilisent la date principale. Le catalogue fournit désormais les créneaux et les places restantes au lieu de la liste des identifiants de réservations.

**Aucune modification de MS1, MS2 ou de la passerelle n’est nécessaire.** MS1 fournit déjà `GET /api/maisons`, `GET /api/maisons/{id}` et `GET /api/maisons/proprietaire/{proprietaireId}`. MS2 fournit `GET /api/reservations` et `GET /api/reservations/{id}`. Les clients Feign réutilisent le jeton existant. MS2 publie `SEJOUR_ANNULE` sur `marhbabiik.events` avec la clé `sejour.annule`. MS3 écoute `reservationAnnuleeQueue`. Les statuts en attente et refusé ont un message dédié si MS2 les renvoie un jour. L’énumération actuelle de MS2 contient uniquement confirmé, annulé et terminé.

La configuration de développement conserve `ddl-auto=update`. Les ajouts concernent le champ d’activation, le créneau réservé, le tarif unitaire, le nom du titulaire et les tables `prestations_horaires`, `prestations_participants` et `prestations_verrous`. Une ancienne offre sans valeur d’activation reste active. Une ancienne réservation sans créneau conserve la date de son offre. Aucun script de suppression ou de réinitialisation n’a été exécuté sur MySQL.

## Vérifications réalisées

| Contrôle | Résultat et portée |
| --- | --- |
| Maven, Java 17, Spring Boot | 27 tests réussis, aucun échec, aucune erreur, aucun test ignoré. Base H2 isolée en mode MySQL. Serveur HTTP local et filtres Spring Security actifs. Décodeur du jeton et clients Feign simulés. |
| Simultanéité | Deux voyageurs pour les dernières places et un voyageur sur deux activités simultanées. Dans chaque scénario, une seule réservation passe. |
| Frontend | Huit tests Node réussis, y compris le tri sans données de disponibilité. Compilation Angular de production réussie, avec avertissements de dépréciation Sass sur les imports existants. |
| Chrome | Vérification sur une copie de test à 375 et 1 348 pixels. Ancienne réponse sans créneaux, panne, absence de séjour, sélection unique et multiple, récapitulatif, confirmation, détail, modification, abandon puis confirmation de l’annulation et ajout d’un horaire hôte. Données et authentification simulées uniquement dans cette copie. |

Pour reproduire les tests depuis la racine du dépôt avec les dépendances installées, utiliser PowerShell et Node 24.

```powershell
Push-Location Backend/microservices/Prestations
.\mvnw.cmd test
Pop-Location
Push-Location Frontend
node --test tests/prestations.test.mjs
npm.cmd run build
Pop-Location
```

**Contrôle local du catalogue.** Au redémarrage, l’ancienne version du serveur renvoyait uniquement la date, ce qui bloquait le tri par créneau. Le catalogue affiche désormais « Disponibilité à vérifier » si les horaires manquent et propose de réessayer. Le 22 décembre 2026, les trois services ont été vus actifs dans Eureka et leurs descriptions OpenAPI étaient accessibles depuis la passerelle. Le nouveau contrat contient bien les créneaux.

**Validation restante.** Tester le parcours connecté avec Keycloak sur les données réelles, le verrouillage sous MySQL et la livraison RabbitMQ sur la pile complète. Le consommateur a été testé directement, sans broker. La copie Chrome est un contrôle ponctuel. Les suites Maven et Node sont conservées dans le projet.

## Inventaire des fichiers

Le frontend était déjà présent localement et non suivi par Git au début de l’intervention. La distinction entre création et modification ci-dessous se rapporte aux fichiers présents sur disque. Aucun commit ni envoi distant n’a été effectué.

### Ajouts

- [dto/ChoixSejour.java](../Backend/microservices/Prestations/src/main/java/tn/esprit/prestations/dto/ChoixSejour.java)
- [dto/CreneauDTO.java](../Backend/microservices/Prestations/src/main/java/tn/esprit/prestations/dto/CreneauDTO.java)
- [dto/OffreHote.java](../Backend/microservices/Prestations/src/main/java/tn/esprit/prestations/dto/OffreHote.java)
- [entity/VerrouVoyageur.java](../Backend/microservices/Prestations/src/main/java/tn/esprit/prestations/entity/VerrouVoyageur.java)
- [repository/VerrouVoyageurRepository.java](../Backend/microservices/Prestations/src/main/java/tn/esprit/prestations/repository/VerrouVoyageurRepository.java)
- [service/ReglesPrestation.java](../Backend/microservices/Prestations/src/main/java/tn/esprit/prestations/service/ReglesPrestation.java)
- [features/hote/prestations-hote.component.html](../Frontend/src/app/features/hote/prestations-hote.component.html)
- [features/hote/prestations-hote.component.ts](../Frontend/src/app/features/hote/prestations-hote.component.ts)
- [features/public/prestations/prestation-detail.component.html](../Frontend/src/app/features/public/prestations/prestation-detail.component.html)
- [features/public/prestations/prestation-detail.component.scss](../Frontend/src/app/features/public/prestations/prestation-detail.component.scss)
- [features/voyageur/prestations/mes-prestations.component.html](../Frontend/src/app/features/voyageur/prestations/mes-prestations.component.html)
- [shared/prestations.scss](../Frontend/src/app/shared/prestations.scss)
- [shared/utilities/prestations.ts](../Frontend/src/app/shared/utilities/prestations.ts)
- [Frontend/tests/prestations.test.mjs](../Frontend/tests/prestations.test.mjs)
- [Guide et scénarios de démonstration](./MS3-Prestations.md)

### Modifications du backend MS3

- [pom.xml](../Backend/microservices/Prestations/pom.xml)
- [consumer/ReservationConsumer.java](../Backend/microservices/Prestations/src/main/java/tn/esprit/prestations/consumer/ReservationConsumer.java)
- [controller/PrestationController.java](../Backend/microservices/Prestations/src/main/java/tn/esprit/prestations/controller/PrestationController.java)
- [controller/ReservationPrestationController.java](../Backend/microservices/Prestations/src/main/java/tn/esprit/prestations/controller/ReservationPrestationController.java)
- [dto/MaisonResponse.java](../Backend/microservices/Prestations/src/main/java/tn/esprit/prestations/dto/MaisonResponse.java)
- [dto/PrestationDTO.java](../Backend/microservices/Prestations/src/main/java/tn/esprit/prestations/dto/PrestationDTO.java)
- [dto/ReservationPrestationDTO.java](../Backend/microservices/Prestations/src/main/java/tn/esprit/prestations/dto/ReservationPrestationDTO.java)
- [dto/ReservationResponse.java](../Backend/microservices/Prestations/src/main/java/tn/esprit/prestations/dto/ReservationResponse.java)
- [entity/Prestation.java](../Backend/microservices/Prestations/src/main/java/tn/esprit/prestations/entity/Prestation.java)
- [entity/ReservationPrestation.java](../Backend/microservices/Prestations/src/main/java/tn/esprit/prestations/entity/ReservationPrestation.java)
- [exception/FeignErrorDecoder.java](../Backend/microservices/Prestations/src/main/java/tn/esprit/prestations/exception/FeignErrorDecoder.java)
- [exception/GlobalExceptionHandler.java](../Backend/microservices/Prestations/src/main/java/tn/esprit/prestations/exception/GlobalExceptionHandler.java)
- [feignClient/ReservationClient.java](../Backend/microservices/Prestations/src/main/java/tn/esprit/prestations/feignClient/ReservationClient.java)
- [feignClient/ReservationFallbackFactory.java](../Backend/microservices/Prestations/src/main/java/tn/esprit/prestations/feignClient/ReservationFallbackFactory.java)
- [mapper/PrestationMapper.java](../Backend/microservices/Prestations/src/main/java/tn/esprit/prestations/mapper/PrestationMapper.java)
- [mapper/ReservationPrestationMapper.java](../Backend/microservices/Prestations/src/main/java/tn/esprit/prestations/mapper/ReservationPrestationMapper.java)
- [repository/ReservationPrestationRepository.java](../Backend/microservices/Prestations/src/main/java/tn/esprit/prestations/repository/ReservationPrestationRepository.java)
- [service/PrestationService.java](../Backend/microservices/Prestations/src/main/java/tn/esprit/prestations/service/PrestationService.java)
- [service/ReservationPrestationService.java](../Backend/microservices/Prestations/src/main/java/tn/esprit/prestations/service/ReservationPrestationService.java)
- [src/main/resources/application.properties](../Backend/microservices/Prestations/src/main/resources/application.properties)
- [src/test/java/tn/esprit/prestations/PrestationsApplicationTests.java](../Backend/microservices/Prestations/src/test/java/tn/esprit/prestations/PrestationsApplicationTests.java)

### Modifications Angular

- [app.routes.ts](../Frontend/src/app/app.routes.ts)
- [core/auth/auth.service.ts](../Frontend/src/app/core/auth/auth.service.ts)
- [core/guards/auth.guard.ts](../Frontend/src/app/core/guards/auth.guard.ts)
- [core/interceptors/auth.interceptor.ts](../Frontend/src/app/core/interceptors/auth.interceptor.ts)
- [core/services/hebergement.service.ts](../Frontend/src/app/core/services/hebergement.service.ts)
- [core/services/prestation.service.ts](../Frontend/src/app/core/services/prestation.service.ts)
- [features/hote/README.md](../Frontend/src/app/features/hote/README.md)
- [features/public/about/about.component.ts](../Frontend/src/app/features/public/about/about.component.ts)
- [features/public/coming-soon/coming-soon.component.ts](../Frontend/src/app/features/public/coming-soon/coming-soon.component.ts)
- [features/public/hebergements/hebergement-detail.component.html](../Frontend/src/app/features/public/hebergements/hebergement-detail.component.html)
- [features/public/hebergements/hebergement-detail.component.ts](../Frontend/src/app/features/public/hebergements/hebergement-detail.component.ts)
- [features/public/hebergements/hebergements-list.component.ts](../Frontend/src/app/features/public/hebergements/hebergements-list.component.ts)
- [features/public/home/home.component.html](../Frontend/src/app/features/public/home/home.component.html)
- [features/public/home/home.component.ts](../Frontend/src/app/features/public/home/home.component.ts)
- [features/public/prestations/prestation-detail.component.ts](../Frontend/src/app/features/public/prestations/prestation-detail.component.ts)
- [features/public/prestations/prestations-list.component.ts](../Frontend/src/app/features/public/prestations/prestations-list.component.ts)
- [features/voyageur/avis/mes-avis.component.ts](../Frontend/src/app/features/voyageur/avis/mes-avis.component.ts)
- [features/voyageur/prestations/mes-prestations.component.ts](../Frontend/src/app/features/voyageur/prestations/mes-prestations.component.ts)
- [features/voyageur/profil/profil.component.ts](../Frontend/src/app/features/voyageur/profil/profil.component.ts)
- [features/voyageur/recommandations/mes-preferences.component.ts](../Frontend/src/app/features/voyageur/recommandations/mes-preferences.component.ts)
- [features/voyageur/recommandations/mes-recommandations.component.ts](../Frontend/src/app/features/voyageur/recommandations/mes-recommandations.component.ts)
- [features/voyageur/reservations/mes-reservations.component.ts](../Frontend/src/app/features/voyageur/reservations/mes-reservations.component.ts)
- [shared/components/header/header.component.html](../Frontend/src/app/shared/components/header/header.component.html)
- [shared/components/prestation-card/prestation-card.component.ts](../Frontend/src/app/shared/components/prestation-card/prestation-card.component.ts)
- [shared/models/prestation.model.ts](../Frontend/src/app/shared/models/prestation.model.ts)
- [shared/utilities/format.utils.ts](../Frontend/src/app/shared/utilities/format.utils.ts)

### Retrait

Le second consommateur `listener/ReservationListener.java` a été retiré. Son ancien fichier compilé, ignoré par Git, a été mis de côté dans le dossier temporaire de vérification pour éviter qu’un démarrage local ne le recharge.
