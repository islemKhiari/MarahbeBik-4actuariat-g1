# Prestations · test des trois espaces

## Météo, alertes et idées d’activités

Au démarrage, Hibernate en mode update ajoute deux colonnes facultatives à prestations. environnement précise le lieu de pratique. alertes_meteo conserve les horaires signalés par l’administration. Aucune table à créer. Les anciennes prestations utilisent le profil par défaut de leur catégorie.

1. Hôte — http://localhost:4200/proprietaire/prestations. Dans une maison à Hammamet, créer une excursion demain à 14 h, 90 min, 80 DT par personne, 5 places. Garder une capacité d’invités adaptée. Comparer intérieur et extérieur. Appliquer une alternative sur un horaire libre puis rouvrir l’offre en modification. Un horaire réservé reste verrouillé.
2. Admin — http://localhost:4200/admin/prestations. Vérifier la période de 48 heures, les filtres par ville et le détail des horaires. Les prestations ouvertes et celles ayant des places confirmées figurent dans la surveillance. Si la météo est à surveiller ou défavorable, « Prévenir l’hôte » enregistre un avis privé sur l’horaire. Actualiser l’espace de l’hôte pour le voir. Un deuxième envoi ne crée pas de doublon. Aucune suspension, annulation ou notification externe automatique.
3. Voyageur — http://localhost:4200/prestations. Cliquer sur « Trouver une idée » sans réservation préalable. Essayer « Une excursion à Hammamet pour trois personnes avec 250 DT au total ». Vérifier trois participants et 240 DT pour cette excursion si elle est disponible. Refaire avec 230 DT, l’excursion doit disparaître. Ouvrir le résultat et vérifier la date et le groupe avant toute confirmation.
4. Seule la question saisie est transmise à Groq. La recherche porte sur le catalogue des prestations, le groupe, le budget total par activité, la ville, la catégorie et les dates explicites. Sans date, la recherche couvre tous les créneaux à venir. Le catalogue indique les places libres. La réservation conserve ses contrôles de séjour, d’invités et d’agenda. Aucun classement personnalisé. L’âge des enfants reste à vérifier avec l’hôte.

### Lecture des prévisions

Les indications sont des aides à la planification. Les maxima de pluie et de vent et les températures extrêmes sont pris sur les heures touchées par la séance, avec une heure par défaut. Prévisions des 16 jours à partir d’aujourd’hui, heure de Tunis, cache de 15 minutes par ville. En cas de données insuffisantes, le créneau reste non évalué. Source [Open-Meteo](https://open-meteo.com/) et [GeoNames](https://www.geonames.org/).

En extérieur, une probabilité de pluie de 35 % déclenche la vigilance et 70 % un avis défavorable. Les seuils dépendent aussi du vent, de la température, du sport et de l’exposition. En intérieur, des conditions extérieures défavorables signalent uniquement une vigilance. Les alternatives sont limitées à trois, dans les 72 heures de part et d’autre, entre 8 h et 21 h, en évitant les autres séances du formulaire. L’hôte vérifie son planning et décide. Les horaires affichés ne réservent aucune ressource.

## Services externes du module Prestations

Depuis la racine du dépôt, exécutez la commande suivante dans PowerShell avant de relancer PrestationsApplication dans IntelliJ.

```powershell
powershell -NoProfile -ExecutionPolicy RemoteSigned -File .\Backend\microservices\Prestations\outils\Configurer-API.ps1
```

Saisissez la clé Groq, puis le nom du cloud, la clé et le secret Cloudinary. Les quatre valeurs sont enregistrées en clair dans `%LOCALAPPDATA%\MarahbeBik\MS3\integrations.properties`, avec des droits réservés à votre compte Windows. Ne partagez pas ce fichier. Vous pouvez aussi définir GROQ_API_KEY, CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY et CLOUDINARY_API_SECRET comme variables d’environnement du processus Java. N’enregistrez aucune clé dans une configuration IntelliJ partagée. Si une clé a été diffusée, révoquez-la et remplacez-la.

1. Connectez-vous avec le rôle HOTE sur http://localhost:4200/proprietaire/dashboard, ouvrez Mes prestations et créez une offre « Atelier de poterie à Nabeul ». Sélectionnez Culture et cliquez sur « Proposer un texte ». Vérifiez que le champ reste intact avant acceptation. Changez le titre pour vérifier que l’ancienne proposition ne peut plus être appliquée.
2. Appliquez une suggestion, puis choisissez « Traduire » et l’arabe. Vérifiez la lecture de droite à gauche. La nouvelle description remplace la précédente uniquement si vous l’acceptez. Une seule langue est conservée sur l’offre. Le titre, la catégorie et la description sont envoyés à Groq sur demande.
3. Choisissez une photo de test non personnelle au format JPEG, PNG ou WebP de 8 Mo maximum. Vérifiez le lien Cloudinary, la couverture et la limite de six images. L’import est immédiat. Retirer un lien ne supprime pas le fichier hébergé, même si vous abandonnez la création. Supprimez les essais inutiles dans la médiathèque Cloudinary.
4. Choisissez un créneau demain dans une maison ayant une ville et une adresse. Enregistrez et ouvrez la fiche depuis http://localhost:4200/prestations en voyageur. Vérifiez l’itinéraire vers la maison puis la météo de la ville. Changez de créneau. La prévision est celle du début de l’heure locale en Tunisie. Un créneau à plus de quinze jours ne déclenche pas de requête météo.
5. Sans clés, vérifiez que le formulaire reste utilisable avec une description manuelle et des liens HTTPS. Ni la météo ni les deux services de l’hôte ne conditionnent la réservation.

Le suivi des demandes Groq et Cloudinary fonctionne avec une instance MS3. Les résultats sont privés et conservés en mémoire 90 secondes. Un redémarrage efface les demandes en cours. Aucune migration SQL. Open-Meteo est utilisé pour le projet universitaire non commercial.

## Démarrage

Ce complément s’applique à la version du projet avec le back-office CoreUI de main (49de679). Conserver ses fichiers de configuration locaux. Dans IntelliJ, recharger le projet Maven de Prestations pour récupérer ZXing, puis lancer Prestations avec MySQL et les services habituels. Angular utilise les dépendances déjà présentes dans main. Les rôles proviennent de Keycloak, dans le domaine MarhbaBiik.

Le paquet de copie contient les fichiers applicatifs de Prestations, les scripts de MS3, les tests Java et les tests de validation du formulaire. Il exclut les modifications locales des autres modules, les configurations IntelliJ et les tests front du dépôt qui utilisent aussi un utilitaire du module Séjours. Copier les répertoires en fusionnant leur contenu, sans remplacer des dossiers complets. Conserver une sauvegarde de la base locale avant toute migration sur un autre poste.

## Essai avec un voyageur et cinq invités

1. Ouvrir [Mes prestations côté hôte](http://localhost:4200/proprietaire/prestations). Choisir une maison liée au compte. Créer une activité à 65 TND avec 12 places, 5 invités maximum, une durée de 90 minutes et deux créneaux à venir. Prévoir un séjour confirmé dans cette maison aux dates choisies.
2. Saisir une capacité de 5 pour vérifier le contrôle du plafond, puis remettre 12. Tester un horaire en double et deux photos identiques. Utiliser des liens HTTPS ou des fichiers déjà placés sous /assets/prestations/. Sélectionner la couverture. Aucun téléversement permanent depuis le téléphone.
3. Utiliser [le catalogue voyageur](http://localhost:4200/prestations). Avec un séjour pour une personne, sélectionner six places, ajouter cinq invités et vérifier que le devis atteint 390 TND. Les noms des résidents sont facultatifs. Les noms des invités sont obligatoires et distincts. Vérifier que le même créneau ne peut pas être réservé deux fois.
4. Dans [Mes prestations](http://localhost:4200/voyageur/prestations), cliquer sur **Mon billet QR**. Le billet s’ouvre dans une fenêtre. Télécharger le PNG et scanner le QR du fichier avec un téléphone. Il indique l’activité, le jour, l’heure de Tunis, la durée et le lieu si renseignés, le nombre de places, le total si disponible et la référence du billet. Ne pas partager cette image publiquement. Une copie téléchargée reste lisible même après annulation. Consulter Mes prestations pour vérifier le statut actuel. Modifier ensuite la réservation. Pour passer à cinq places, retirer un invité et réduire le total des participants. Le total passe à 325 TND. Vérifier l’historique et obtenir le nouveau billet. Le nouveau billet comporte une référence actualisée.
5. Dans [la supervision](http://localhost:4200/admin/prestations), sélectionner le mois du créneau. Les montants excluent les annulations et les tarifs inconnus. Le taux de remplissage utilise la capacité actuelle de tous les créneaux du mois, même suspendus. Suspendre une offre avec un motif puis lever la suspension. L’hôte voit la raison. Un voyageur déjà inscrit conserve son billet.
6. Dans l’espace hôte, actualiser les inscriptions et ouvrir « Réservations et participants ». Vérifier les places, les invités et le montant. Aucun scan n’est requis.

## Règles de mise à jour

La configuration Hibernate update complète uniquement prestations_db. Le schéma conserve les cinq tables initiales. La liste des invités et l’historique sont stockés en JSON dans les colonnes invites_json et historique_json de reservations_prestations. Les nouvelles colonnes de prestations sont max_invites, delai_modification_minutes, delai_annulation_minutes et motif_suspension. Les nouvelles colonnes de reservations_prestations sont code_entree, arrivee_le et les deux délais. Aucun ajout SQL manuel depuis les cinq tables initiales. Si un autre poste utilise une version intermédiaire avec des tables séparées pour les invités et l’historique, sauvegarder les données et migrer les lignes existantes dans les deux colonnes avant le passage à cette version. Hibernate ne déplace pas automatiquement ces lignes.

Les nouvelles offres du formulaire commencent avec zéro invité, deux heures de préavis pour modifier et un jour pour annuler. Les délais sont enregistrés à la confirmation. Toute annulation manuelle exige au moins 24 heures de préavis, y compris pour les anciennes réservations. Un délai plus long reste applicable. Les anciennes offres sans plafond gardent une place au minimum pour un résident. Les anciens noms d’invités et anciens changements ne peuvent pas être reconstitués. Actualiser les vues pour récupérer les nouvelles réservations d’autres utilisateurs.

## Contrôles du formulaire et préavis

1. Dans la fiche hôte, saisir un prix négatif, un plafond d’invités égal à la capacité et deux horaires identiques. Vérifier le message rouge sous chaque champ. Corriger chaque valeur et vérifier le retour vert.
2. Choisir 1 heure pour le préavis d’annulation. L’enregistrement est bloqué. Tester ensuite 24 heures, 7 jours, 2 semaines ou 1 mois. Les mois calendaires sont limités à 12 et la dernière date du mois remplace le jour manquant. Le champ delai_annulation_mois existe sur prestations et reservations_prestations. Aucune nouvelle table.
3. Pour une activité le 31 mars 2030 à 10 h à Tunis, vérifier la limite du 30 mars à 10 h avec un jour de préavis et du 28 février à 10 h avec un mois. Le délai de modification est indépendant.
4. Dans le récapitulatif voyageur, vérifier l’avertissement quand le délai d’annulation est déjà dépassé. Les réservations de dernière minute restent possibles. Une annulation automatique liée au séjour ne passe pas par la règle d’annulation manuelle.
