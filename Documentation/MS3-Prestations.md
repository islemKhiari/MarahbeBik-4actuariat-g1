# MarahbeBik — Prestations et réservations d’activités

> Pour tester la branche actuelle, commencer par le [scénario frontend et backend](Tester-Prestations.md). Les exemples de ports et les anciens relevés ci-dessous correspondent au poste de développement.

**Le voyageur choisit une activité, retrouve ses séjours compatibles, sélectionne un horaire et vérifie le montant avant de confirmer.** L’hôte pilote les horaires et les inscriptions de chacune de ses maisons. La connexion reste obligatoire pour consulter le catalogue, conformément aux règles actuelles de la passerelle et de MS3.

## Installer la version voyageur du 25 décembre 2026

**Commencer par le [guide IntelliJ et MySQL](Demarrer-MS3-IntelliJ.md)** pour les commandes et l’ordre de démarrage.

Le lot de fichiers complète la branche `feature/frontend` à partir de la révision `a201af9`. Il suppose la première version de MS3 déjà intégrée, notamment la gestion des horaires, du tarif et des participants. Les changements de cette version sont listés en fin de document.

1. Conserver les modifications locales de l’équipe avant la copie. Fusionner les dossiers `.run`, `Backend`, `Frontend` et `Documentation` à la racine de MarahbeBik. Si un fichier partagé a évolué, comparer les versions avant de le remplacer. Ne pas supprimer les autres fichiers des dossiers.
2. Lancer MySQL 8.4 sur le port 3307 avec le script indiqué dans le guide. Le port 3306 de XAMPP est réservé aux autres modules sur ce poste. Le script initialise une base vide sur les postes neufs et conserve le répertoire de données entre les démarrages. La copie de MariaDB vers MySQL a été effectuée une fois sur le poste d’origine.
3. Démarrer les dépendances habituelles de l’équipe, puis **recompiler et redémarrer Prestations**. La passerelle utilise le port 8089, Keycloak le 8099 et Eureka le 8761. Attendre que les services d’hébergement, de réservation et de prestations soient enregistrés. Le contrat local de MS3 est consultable dans [OpenAPI](http://localhost:8083/v3/api-docs). Rechercher `mes-sejours` et `options-modification` pour confirmer la version chargée.
4. Depuis la racine du dépôt, exécuter les commandes ci-dessous dans PowerShell sur le PC de test. La commande `npm.cmd ci` installe les dépendances verrouillées sur un poste neuf. Sur un poste déjà installé, `npm.cmd start` suffit depuis le dossier Frontend.

```powershell
Set-Location Frontend
npm.cmd ci
npm.cmd start
```

Ouvrir [Prestations](http://localhost:4200/prestations), [Mes prestations](http://localhost:4200/voyageur/prestations) ou [Gestion hôte](http://localhost:4200/proprietaire/prestations) avec le rôle correspondant. Chaque PC configuré avec `localhost` utilise ses propres services et données.

### Base de données et photos

Le paramètre du projet `spring.jpa.hibernate.ddl-auto=update` demande à Hibernate d’ajuster la structure quand MS3 démarre. L’effet dépend des permissions MySQL, de la version effectivement lancée et du schéma existant. Sur la version de référence, les cinq tables de MS3 existent déjà et aucune table supplémentaire n’est nécessaire. Sur une base vide, Hibernate crée les tables manquantes. Les colonnes ajoutées acceptent une valeur absente.

| Table existante | Colonnes supplémentaires | Utilité |
| --- | --- | --- |
| `prestations` | `duree_minutes`, `rendez_vous`, `inclus`, `a_prevoir`, `photos_urls` | Durée, lieu de rencontre, services inclus, matériel à apporter et adresses ordonnées des images |
| `reservations_prestations` | `duree_minutes`, `revision` | Durée enregistrée à la réservation et contrôle des modifications depuis plusieurs onglets |

**Les données restent propres à chaque base.** Le démarrage ne crée aucune activité réelle et ne remplit pas les nouvelles colonnes des anciennes offres. Git transporte les sources et les photos locales suivies. Les enregistrements MySQL, les séjours et les comptes Keycloak restent sur le poste ou le serveur qui les héberge.

Pour renseigner une offre, ouvrir « Gérer mes prestations », choisir la maison puis « Modifier ». Ajouter de zéro à six photos, une adresse par ligne. La première est la couverture. Choisir « Prévisualiser les photos », puis « Enregistrer ».

- Pour les photos locales, placer les fichiers dans `Frontend/src/assets/prestations/`. Un fichier nommé `atelier.webp` correspond à la valeur `/assets/prestations/atelier.webp` dans le formulaire. Utiliser un nom simple sans espace, avec les extensions JPG, JPEG, PNG, WebP ou AVIF. Copier les fichiers sur les autres PC et relancer Angular si nécessaire.
- Pour les photos hébergées, coller le lien HTTPS direct d’une image accessible avec les droits de diffusion nécessaires. Le navigateur charge la photo. MS3 enregistre uniquement l’adresse. Un lien privé, expiré ou inaccessible peut empêcher l’affichage.
- La galerie conserve l’ordre des adresses. Une illustration de catégorie est clairement signalée en cas de photo absente ou inaccessible. Un motif local prend le relais si l’illustration échoue. Aucun fichier photo de maison réelle n’a été fourni avec ce lot.
- La durée est facultative, de 1 à 1 440 minutes entières. Une réservation confirmée future ou en cours protège sa durée, même si elle était inconnue. Choisir une offre sans inscription en cours ou à venir pour essayer un changement de durée. Les photos et les informations pratiques restent modifiables.

### Démonstration en cinq minutes

Préparer un compte hôte associé à une maison dans MS1 et un compte voyageur avec un séjour confirmé dans cette maison. Choisir une journée future comprise dans le séjour. Les exemples de tarifs et d’horaires ci-dessous sont à saisir pour la démonstration.

1. **Créer l’offre.** Dans le menu du compte hôte, ouvrir « Gérer mes prestations ». Créer « Atelier de poterie » à 25 TND par personne, avec quatre places à 10 h et quatre autres à 14 h. Choisir la maison, renseigner 90 minutes, le lieu de rendez-vous et une photo disponible, puis enregistrer.
2. **Trouver un créneau.** Avec le compte voyageur, ouvrir « Prestations » puis « Choisir un séjour ». Chaque carte indique le nombre d’activités disponibles. On peut également partir de « Mes réservations » puis « Ajouter une prestation ». Seules les activités disponibles pour le séjour choisi apparaissent. Ouvrir l’atelier. Montrer la carte de la maison, les dates et le séjour présélectionné.
3. **Réserver.** Choisir 14 h et deux participants. Cocher éventuellement leurs noms. Ouvrir le récapitulatif et vérifier les 50 TND calculés par le serveur, la maison et la limite d’annulation. Confirmer, exporter le rendez-vous avec « Ajouter à mon agenda », puis ouvrir « Voir mes prestations ». Le fichier iCalendar est un export ponctuel. Après une modification ou une annulation, mettre également son agenda personnel à jour.
4. **Montrer les contrôles.** Retourner sur l’atelier. Le créneau de 14 h est bloqué pour ce voyageur. Celui de 10 h demeure indépendant. Dans « Mes prestations », afficher le détail puis « Modifier la réservation ». Passer à 10 h et trois places, puis enregistrer. Le total passe à 75 TND. En l’absence d’autres réservations, l’hôte voit trois participants attendus à 10 h et les quatre places disponibles à 14 h.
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
- **Conflits.** MS3 compare les intervalles du même compte voyageur. Une activité de 10 h à 11 h 30 empêche une inscription à 11 h et permet celle de 11 h 30. Sans durée renseignée, seule la minute de départ est occupée. L’activité complète doit tenir dans les journées du séjour, départ inclus. La capacité reste propre au créneau. Le verrou de la prestation et le verrou par voyageur sont conservés jusqu’à la fin de la transaction. Un devis ne bloque aucune place.
- **Modification.** La sélection du voyageur reste sur sa prestation et son séjour. Le calcul des disponibilités exclut ses propres places pour le créneau qu’il modifie. L’enregistrement vérifie à nouveau le séjour et la capacité. Un refus ne libère pas les anciennes places. Les clients récents envoient la révision reçue et obtiennent un refus en cas de changement entretemps. Les anciens clients sans révision restent compatibles et ne bénéficient pas de cette détection.
- **Tarif.** La création utilise le prix de la base. Un prix renvoyé après le devis sert uniquement à détecter une variation. Un ancien enregistrement sans prix affiche « Tarif non enregistré ». Lors de sa première modification, l’écran annonce le montant au tarif en vigueur, qui devient son tarif enregistré.
- **Participants.** Le nombre de places reste soumis à la capacité. Le projet initial ne plafonne pas le groupe au nombre de voyageurs du séjour. Les noms facultatifs doivent appartenir à la liste de MS2. L’hôte voit le nom du titulaire si fourni et les participants déclarés. Les profils et identifiants de compte ne font pas partie de la réponse du tableau de bord.
- **Annulation.** Par défaut, le voyageur peut modifier ou annuler jusqu’au début de l’activité, strictement avant l’heure fixée. La suspension bloque les nouvelles inscriptions et les modifications, tout en autorisant les annulations dans le délai. L’annulation du séjour par MS2 annule toutes ses prestations futures, y compris en dehors du délai manuel.
- **Historique.** Une activité avec durée est en cours entre le début et la fin. Sans durée connue, elle rejoint les activités terminées à son heure de départ. L’état enregistré reste `CONFIRMEE` ou `ANNULEE`. Une inscription annulée demeure consultable. Un hôte ne peut pas supprimer une offre liée à une inscription, déplacer cette offre vers une autre maison ni retirer un horaire déjà réservé. Il peut suspendre la publication. Les rôles existants déterminent qui peut annuler ou supprimer une inscription.
- **Horloge.** `PRESTATIONS_ZONE` vaut par défaut `Africa/Tunis`. `PRESTATIONS_ANNULATION_MINUTES` vaut par défaut `0`. Une valeur de `60` fixe la limite de modification et d’annulation manuelles une heure avant le début. Les horaires s’affichent en heure locale de la maison.

## Contrats et données

Les routes ci-dessous ont été ajoutées à MS3 et utilisent les préfixes déjà routés par la passerelle. Les commandes existantes de création, mise à jour et annulation de prestation restent disponibles.

| Méthode et chemin via la passerelle | Rôle et résultat |
| --- | --- |
| `GET /api/reservations-prestations/mes-sejours` | Voyageur. Séjours confirmés en cours ou à venir et nombre d’activités compatibles, avec un seul appel à MS2. |
| `GET /api/reservations-prestations/{id}/options-modification` | Voyageur titulaire. Disponibilités et noms du séjour pour modifier une inscription. |
| `PUT /api/reservations-prestations/{id}` | Modification du créneau, des places et des participants. Le champ `revision` protège contre les écrasements. |
| `PATCH /api/reservations-prestations/{id}/annuler?revision=…` | Contrôle de révision facultatif sur l’annulation. |
| `GET /api/reservations-prestations/sejours-disponibles/{prestationId}` | Voyageur. Séjours du compte, motifs et créneaux compatibles. |
| `GET /api/reservations-prestations/disponibles/{sejourId}` | Voyageur. Activités réservables pendant son séjour. |
| `POST /api/reservations-prestations/devis` | Voyageur. Vérification et montant sans écriture. |
| `GET /api/reservations-prestations/mes-reservations` | Voyageur. Historique, montants et actions autorisées. |
| `GET /api/prestations/hote/{maisonId}` | Hôte propriétaire. Offres et inscriptions de sa maison. |
| `PATCH /api/prestations/{id}/activation?active=true` | Hôte propriétaire. Réouverture ou suspension avec `false`. |

Une création ou mise à jour d’offre accepte l’objet facultatif `infos` avec `dureeMinutes`, `rendezVous`, `inclus`, `aPrevoir` et `photos` (liste d’adresses). Omettre entièrement cet objet conserve les informations d’une offre existante. Le renvoyer remplace son contenu.

Le devis et la création prennent `prestationId`, `reservationSejourId`, `creneau`, `nombrePlaces` et éventuellement `participants`. Lors de la confirmation, Angular renvoie le prix unitaire annoncé pour détecter un changement. Le serveur fixe la date d’enregistrement et le statut. Les anciennes demandes sans créneau utilisent la date principale. Le catalogue fournit désormais les créneaux et les places restantes au lieu de la liste des identifiants de réservations.

**Aucune modification de MS1, MS2 ou de la passerelle n’est nécessaire.** MS1 fournit déjà `GET /api/maisons`, `GET /api/maisons/{id}` et `GET /api/maisons/proprietaire/{proprietaireId}`. MS2 fournit `GET /api/reservations` et `GET /api/reservations/{id}`. Les clients Feign réutilisent le jeton existant. MS2 publie `SEJOUR_ANNULE` sur `marhbabiik.events` avec la clé `sejour.annule`. MS3 écoute `reservationAnnuleeQueue`. Les statuts en attente et refusé ont un message dédié si MS2 les renvoie un jour. L’énumération actuelle de MS2 contient uniquement confirmé, annulé et terminé.

La configuration de développement conserve `ddl-auto=update`. La version de référence comportait déjà le champ d’activation, le créneau réservé, le tarif unitaire, le nom du titulaire et les tables `prestations_horaires`, `prestations_participants` et `prestations_verrous`. Une ancienne offre sans valeur d’activation reste active. Une ancienne réservation sans créneau conserve la date de son offre. Aucun script de suppression ou de réinitialisation n’a été exécuté sur MySQL.

## Vérifications réalisées

| Contrôle | Résultat et portée |
| --- | --- |
| Maven, Java 17, Spring Boot | 37 tests réussis, aucun échec, aucune erreur, aucun test ignoré. Base H2 isolée en mode MySQL. Serveur HTTP local et filtres Spring Security actifs. Décodeur du jeton et clients Feign simulés. |
| Évolution du schéma | Inclus dans les 37 tests Java. Deux démarrages Hibernate avec `update` sur H2 en mode MySQL, avec une offre et une réservation existantes, conservées après les deux démarrages. |
| MySQL sur le poste d’origine | Démarrage Spring Boot en test avec MySQL 8.4.13, port 3307. Les sept colonnes ont été ajoutées. Les 11 activités et 3 réservations ont été conservées. Le service a trouvé 6 offres visibles. Vérification des deux nouvelles routes dans OpenAPI et du refus d’une requête sans connexion. |
| Simultanéité | Deux voyageurs pour les dernières places et un voyageur sur deux activités simultanées. Dans chaque scénario, une seule réservation passe. |
| Frontend | 14 tests Node réussis, dont le filtre date et groupe, les photos, les motifs de refus de chambre et l’export agenda. Compilation Angular de production réussie, avec avertissements de dépréciation Sass sur les imports existants. |
| Chrome | Vérification sur une copie de test à 375 et 1 348 pixels. Ancienne réponse sans créneaux, panne des maisons puis retour, filtre de groupe, choix par séjour, absence de séjour, sélection unique et multiple, navigation dans la galerie, compteur, récapitulatif, confirmation, détail, modification de créneau et de participants, abandon puis confirmation de l’annulation, ajout d’un horaire hôte et contrôle des aperçus. Données et authentification simulées uniquement dans cette copie. |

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

**Contrôle local du catalogue.** Au redémarrage, l’ancienne version du serveur renvoyait uniquement la date, ce qui bloquait le tri par créneau. Le catalogue affiche désormais « Disponibilité à vérifier » si les horaires manquent et propose de réessayer. Le nouveau contrat contient les créneaux. Si la liste des maisons est inaccessible, les activités restent consultables dans le catalogue. La confirmation attend que l’hébergement ait pu être vérifié.

**Validation restante.** Tester le parcours connecté avec Keycloak sur les données réelles, le verrouillage sous MySQL et la livraison RabbitMQ sur la pile complète. Le consommateur a été testé directement, sans broker. La copie Chrome est un contrôle ponctuel. Les suites Maven et Node sont conservées dans le projet.

**Périmètre restant.** La gestion avancée des hôtes et la modération administrateur sont hors de ce lot voyageur. Aucune API externe payante ou clé supplémentaire n’est requise. L’écran de réservation de chambre affiche les motifs connus de MS2 sans exposer de message technique. La cause exacte du refus observé sur la capture ne peut pas être déduite du texte générique seul.

## Fichiers de cette version

Les 49 fichiers du lot MySQL sont listés ci-dessous. Les liens sont relatifs à la documentation. Pour copier, fusionner les dossiers en conservant leur arborescence.

| Opération | Chemin depuis la racine du projet |
| --- | --- |
| Ajout | [.run/MarahbeBik-01-Eureka.run.xml](../.run/MarahbeBik-01-Eureka.run.xml) |
| Ajout | [.run/MarahbeBik-02-Services.run.xml](../.run/MarahbeBik-02-Services.run.xml) |
| Ajout | [.run/MarahbeBik-Gateway.run.xml](../.run/MarahbeBik-Gateway.run.xml) |
| Ajout | [.run/MarahbeBik-MS1.run.xml](../.run/MarahbeBik-MS1.run.xml) |
| Ajout | [.run/MarahbeBik-MS2.run.xml](../.run/MarahbeBik-MS2.run.xml) |
| Ajout | [.run/MarahbeBik-MS3.run.xml](../.run/MarahbeBik-MS3.run.xml) |
| Ajout | [.run/MarahbeBik-MS4.run.xml](../.run/MarahbeBik-MS4.run.xml) |
| Ajout | [Backend/microservices/Prestations/outils/MySQL-MS3.ps1](../Backend/microservices/Prestations/outils/MySQL-MS3.ps1) |
| Ajout | [Backend/microservices/Prestations/outils/Verifier-MS3.ps1](../Backend/microservices/Prestations/outils/Verifier-MS3.ps1) |
| Modification | [Backend/microservices/Prestations/src/main/java/tn/esprit/prestations/controller/ReservationPrestationController.java](../Backend/microservices/Prestations/src/main/java/tn/esprit/prestations/controller/ReservationPrestationController.java) |
| Ajout | [Backend/microservices/Prestations/src/main/java/tn/esprit/prestations/dto/InfosPrestation.java](../Backend/microservices/Prestations/src/main/java/tn/esprit/prestations/dto/InfosPrestation.java) |
| Modification | [Backend/microservices/Prestations/src/main/java/tn/esprit/prestations/dto/PrestationDTO.java](../Backend/microservices/Prestations/src/main/java/tn/esprit/prestations/dto/PrestationDTO.java) |
| Modification | [Backend/microservices/Prestations/src/main/java/tn/esprit/prestations/dto/ReservationPrestationDTO.java](../Backend/microservices/Prestations/src/main/java/tn/esprit/prestations/dto/ReservationPrestationDTO.java) |
| Ajout | [Backend/microservices/Prestations/src/main/java/tn/esprit/prestations/dto/SejourCatalogue.java](../Backend/microservices/Prestations/src/main/java/tn/esprit/prestations/dto/SejourCatalogue.java) |
| Modification | [Backend/microservices/Prestations/src/main/java/tn/esprit/prestations/entity/Prestation.java](../Backend/microservices/Prestations/src/main/java/tn/esprit/prestations/entity/Prestation.java) |
| Modification | [Backend/microservices/Prestations/src/main/java/tn/esprit/prestations/entity/ReservationPrestation.java](../Backend/microservices/Prestations/src/main/java/tn/esprit/prestations/entity/ReservationPrestation.java) |
| Modification | [Backend/microservices/Prestations/src/main/java/tn/esprit/prestations/mapper/PrestationMapper.java](../Backend/microservices/Prestations/src/main/java/tn/esprit/prestations/mapper/PrestationMapper.java) |
| Modification | [Backend/microservices/Prestations/src/main/java/tn/esprit/prestations/mapper/ReservationPrestationMapper.java](../Backend/microservices/Prestations/src/main/java/tn/esprit/prestations/mapper/ReservationPrestationMapper.java) |
| Modification | [Backend/microservices/Prestations/src/main/java/tn/esprit/prestations/repository/PrestationRepository.java](../Backend/microservices/Prestations/src/main/java/tn/esprit/prestations/repository/PrestationRepository.java) |
| Modification | [Backend/microservices/Prestations/src/main/java/tn/esprit/prestations/service/PrestationService.java](../Backend/microservices/Prestations/src/main/java/tn/esprit/prestations/service/PrestationService.java) |
| Modification | [Backend/microservices/Prestations/src/main/java/tn/esprit/prestations/service/ReglesPrestation.java](../Backend/microservices/Prestations/src/main/java/tn/esprit/prestations/service/ReglesPrestation.java) |
| Modification | [Backend/microservices/Prestations/src/main/java/tn/esprit/prestations/service/ReservationPrestationService.java](../Backend/microservices/Prestations/src/main/java/tn/esprit/prestations/service/ReservationPrestationService.java) |
| Modification | [Backend/microservices/Prestations/src/main/resources/application.properties](../Backend/microservices/Prestations/src/main/resources/application.properties) |
| Ajout | [Backend/microservices/Prestations/src/test/java/tn/esprit/prestations/EvolutionSchemaTest.java](../Backend/microservices/Prestations/src/test/java/tn/esprit/prestations/EvolutionSchemaTest.java) |
| Modification | [Backend/microservices/Prestations/src/test/java/tn/esprit/prestations/PrestationsApplicationTests.java](../Backend/microservices/Prestations/src/test/java/tn/esprit/prestations/PrestationsApplicationTests.java) |
| Ajout | [Documentation/Demarrer-MS3-IntelliJ.md](../Documentation/Demarrer-MS3-IntelliJ.md) |
| Modification | [Documentation/MS3-Prestations.md](../Documentation/MS3-Prestations.md) |
| Modification | [Frontend/src/app/core/services/prestation.service.ts](../Frontend/src/app/core/services/prestation.service.ts) |
| Modification | [Frontend/src/app/features/hote/prestations-hote.component.html](../Frontend/src/app/features/hote/prestations-hote.component.html) |
| Modification | [Frontend/src/app/features/hote/prestations-hote.component.ts](../Frontend/src/app/features/hote/prestations-hote.component.ts) |
| Modification | [Frontend/src/app/features/public/hebergements/hebergement-detail.component.html](../Frontend/src/app/features/public/hebergements/hebergement-detail.component.html) |
| Modification | [Frontend/src/app/features/public/hebergements/hebergement-detail.component.ts](../Frontend/src/app/features/public/hebergements/hebergement-detail.component.ts) |
| Modification | [Frontend/src/app/features/public/prestations/prestation-detail.component.html](../Frontend/src/app/features/public/prestations/prestation-detail.component.html) |
| Modification | [Frontend/src/app/features/public/prestations/prestation-detail.component.scss](../Frontend/src/app/features/public/prestations/prestation-detail.component.scss) |
| Modification | [Frontend/src/app/features/public/prestations/prestation-detail.component.ts](../Frontend/src/app/features/public/prestations/prestation-detail.component.ts) |
| Ajout | [Frontend/src/app/features/public/prestations/prestations-list.component.html](../Frontend/src/app/features/public/prestations/prestations-list.component.html) |
| Ajout | [Frontend/src/app/features/public/prestations/prestations-list.component.scss](../Frontend/src/app/features/public/prestations/prestations-list.component.scss) |
| Modification | [Frontend/src/app/features/public/prestations/prestations-list.component.ts](../Frontend/src/app/features/public/prestations/prestations-list.component.ts) |
| Modification | [Frontend/src/app/features/voyageur/prestations/mes-prestations.component.html](../Frontend/src/app/features/voyageur/prestations/mes-prestations.component.html) |
| Modification | [Frontend/src/app/features/voyageur/prestations/mes-prestations.component.ts](../Frontend/src/app/features/voyageur/prestations/mes-prestations.component.ts) |
| Ajout | [Frontend/src/app/shared/components/prestation-card/icone-prestation.component.ts](../Frontend/src/app/shared/components/prestation-card/icone-prestation.component.ts) |
| Ajout | [Frontend/src/app/shared/components/prestation-card/photo-prestation.component.ts](../Frontend/src/app/shared/components/prestation-card/photo-prestation.component.ts) |
| Modification | [Frontend/src/app/shared/components/prestation-card/prestation-card.component.ts](../Frontend/src/app/shared/components/prestation-card/prestation-card.component.ts) |
| Modification | [Frontend/src/app/shared/models/prestation.model.ts](../Frontend/src/app/shared/models/prestation.model.ts) |
| Ajout | [Frontend/src/app/shared/utilities/agenda-prestations.ts](../Frontend/src/app/shared/utilities/agenda-prestations.ts) |
| Modification | [Frontend/src/app/shared/utilities/format.utils.ts](../Frontend/src/app/shared/utilities/format.utils.ts) |
| Modification | [Frontend/src/app/shared/utilities/prestations.ts](../Frontend/src/app/shared/utilities/prestations.ts) |
| Ajout | [Frontend/src/assets/prestations/.gitkeep](../Frontend/src/assets/prestations/.gitkeep) |
| Modification | [Frontend/tests/prestations.test.mjs](../Frontend/tests/prestations.test.mjs) |
