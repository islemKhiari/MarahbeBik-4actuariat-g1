# Tester Prestations sur son PC

Branche `feature/ms3-prestations` · Angular, Spring Boot, MySQL, Keycloak et RabbitMQ

**Objectif** — Créer une activité, la réserver, vérifier le prix et retrouver l’inscription chez l’hôte et l’admin. Utiliser des comptes et des données de test. Ne pas annuler de vrai séjour.

## 1. Récupérer la branche sans modifier son propre travail

Dans PowerShell, depuis la racine de votre dépôt cloné, créer un dossier de test séparé. Si ce dossier existe, choisir un autre nom. Les commandes laissent votre branche de travail intacte.

```powershell
git fetch origin feature/ms3-prestations
git worktree add --detach ..\Test-Prestations origin/feature/ms3-prestations
Set-Location ..\Test-Prestations
git log -1 --oneline
```

Ouvrir ce nouveau dossier dans IntelliJ. Prévoir le JDK 17 pour Prestations, Node.js 24 avec npm et la configuration Keycloak de l’équipe. Le code Git ne contient ni les comptes, ni les séjours, ni les clés privées du poste d’origine.

## 2. Choisir son port MySQL

**3303 est un exemple.** Garder le port réel de MySQL. Dans MySQL Workbench, ouvrir la connexion voulue et exécuter avec un compte autorisé :

```sql
SELECT VERSION() AS version_serveur, @@port AS port_mysql;
CREATE DATABASE IF NOT EXISTS prestations_db CHARACTER SET utf8mb4;
```

Sous Docker, utiliser le port publié sur le PC, par exemple 3303 pour un mappage 3303 vers 3306. Si la version indique MariaDB, choisir une autre instance MySQL pour Prestations. Les autres services peuvent conserver leur propre moteur.

| Installation | Port à indiquer pour MS3 |
|---|---:|
| MySQL de l’équipe sur le port par défaut du projet | 3307 |
| MySQL déjà installé sur 3303 | 3303 |
| MySQL déjà installé sur 3306 | 3306 |
| XAMPP avec MariaDB sur 3306 | Garder XAMPP et démarrer MySQL sur un port libre, par exemple 3307 |

Dans IntelliJ, ouvrir **Run → Edit Configurations → PrestationsApplication → Modify options → Environment variables**. Renseigner les variables localement, une par ligne dans l’éditeur. Ne pas partager la configuration avec les secrets.

| Variable | Valeur à mettre sur votre PC |
|---|---|
| `MS3_MYSQL_HOST` | `127.0.0.1` pour un serveur local |
| `MS3_MYSQL_PORT` | Votre port, par exemple `3303` |
| `MS3_MYSQL_USER` | Votre utilisateur MySQL ayant les droits de lecture, écriture et modification du schéma sur `prestations_db` |
| `MS3_MYSQL_PASSWORD` | Son mot de passe local |

La connexion JDBC exige TLS. Le serveur doit le prendre en charge. Ne changez ni `server.port=8083`, ni les ports des autres modules pour adapter MySQL. Redémarrez Prestations après modification. Hibernate en mode `update` crée ou complète le schéma de la base existante. Il ne copie aucune donnée. Utilisez une base de test vide ou sauvegardée.

**Option Windows sans MySQL existant** — Si 3307 est libre, le script du projet peut préparer une instance dédiée, la base et le compte local. Dans ce cas, laisser les variables MS3 aux valeurs du projet. Le premier lancement télécharge MySQL.

```powershell
powershell -NoProfile -ExecutionPolicy RemoteSigned -File .\Backend\microservices\Prestations\outils\MySQL-MS3.ps1
```

## 3. Lancer les services et le frontend

1. Démarrer MySQL, les bases des modules Hébergement et Réservation, PostgreSQL 5432 et RabbitMQ 5672.
2. Démarrer Keycloak sur 8099 avec le domaine `MarhbaBiik` et le client `marhbabiik-frontend` du projet. Vérifier la configuration Keycloak de l’équipe si le client est introuvable. Préparer trois comptes distincts avec les rôles `HOTE`, `VOYAGEUR` et `ADMIN`.
3. Dans IntelliJ, charger les projets Maven et lancer Discovery (8761), Hébergement (8082), Réservation (8084), Prestations (8083), Avis (8085) puis Gateway (8089). Attendre leur inscription sur [Eureka](http://localhost:8761).
4. Ouvrir un terminal à la racine du dossier de test et lancer Angular. Garder le terminal ouvert.

```powershell
Set-Location Frontend
npm ci
npm start
```

Dans un **deuxième terminal à la racine**, tester les ports en adaptant 3303. Le script vérifie les services locaux. Les variables de la configuration IntelliJ ne sont pas automatiquement transmises à ce terminal.

```powershell
powershell -NoProfile -ExecutionPolicy RemoteSigned -File .\Backend\microservices\Prestations\outils\Verifier-MS3.ps1 -PortMySQL 3303
```

Si la base d’Hébergement et Avis utilise un autre port, ajouter `-PortHebergement 3306` avec le port réellement utilisé. Pour une base distante, vérifier directement la connexion avec Workbench et la santé de MS3.

## 4. Scénario frontend à trois rôles

Créer ou utiliser une maison de test située à Hammamet, avec une adresse, une chambre et un propriétaire reconnu par Hébergement. Préparer un séjour **confirmé** dans cette maison pour deux personnes, de J+5 à J+8, où J représente aujourd’hui. Vérifier que le voyageur est bien le titulaire du séjour. Utiliser des profils de navigateur séparés ou se déconnecter entre les rôles.

| Étape | Action | Résultat attendu |
|---|---|---|
| 1 · [Hôte](http://localhost:4200/proprietaire/prestations) | Créer « Atelier de poterie », Culture, intérieur, 60 DT par personne, 4 places, 0 invité extérieur, 90 minutes. Ajouter J+6 à 10 h et 15 h et ouvrir les réservations. | Les deux créneaux s’affichent avec quatre places chacun. |
| 2 · Hôte | Tester un tarif négatif, une date passée, un doublon et un délai d’annulation de 12 h. Corriger puis choisir un jour de préavis. | Les champs incorrects sont signalés et la sauvegarde est bloquée jusqu’à correction. |
| 3 · [Voyageur](http://localhost:4200/prestations) | Chercher « poterie », filtrer par ville, date et 2 participants. Ouvrir la fiche et sélectionner 10 h. | L’activité apparaît. Le séjour doit être compatible pour réserver. |
| 4 · Voyageur | Vérifier le récapitulatif puis confirmer une fois. | Total de 120 DT. Deux places restent à 10 h et quatre à 15 h. |
| 5 · [Mes prestations](http://localhost:4200/voyageur/prestations) | Ouvrir et télécharger le billet. Essayer une seconde réservation sur le même créneau. Modifier ensuite la première vers 15 h avant l’échéance. | Le doublon est refusé. Après modification, quatre places à 10 h et deux à 15 h. Télécharger le nouveau billet. |
| 6 · Hôte et [admin](http://localhost:4200/admin/prestations) | Actualiser les inscriptions. Vérifier les onglets Réservations et Statistiques. Suspendre l’offre avec un motif puis lever la suspension. | Une réservation confirmée de deux places. La suspension bloque les nouvelles inscriptions et conserve les anciennes. |
| 7 · Voyageur | Annuler avant l’échéance. Actualiser côté hôte. | Statut annulé, quatre places disponibles à 15 h. |
| 8 · Météo | Créer une autre activité extérieure pour demain. Ouvrir « Météo · 48 h » côté admin. | Si les conditions sont à risque, prévenir l’hôte et actualiser sa liste. Le message apparaît dans son espace. Aucune annulation automatique liée à la météo. |

**Options externes** — Les liens d’itinéraire et la météo utilisent Internet. Pour tester la rédaction, « Trouver une idée » et l’import de fichier, configurer ses propres clés via `Backend\microservices\Prestations\outils\Configurer-API.ps1` puis relancer MS3. L’import demande le droit de créer des images dans `marahbebik/prestations`. Sans clés, saisir la description directement et utiliser un lien photo ou laisser la galerie vide. La recherche libre ne nécessite aucun séjour. Avec le même exemple, « Atelier culturel à Hammamet pour deux, budget 120 DT » doit pouvoir retrouver l’offre si les conditions sont réunies. À 100 DT, elle est trop chère.

## 5. Tester le backend et les appels synchrones

[État de MS3](http://localhost:8083/actuator/health) · [Swagger MS3](http://localhost:8083/swagger-ui/index.html) · [Contrat via Gateway](http://localhost:8089/ms3/v3/api-docs)

Dans Postman, utiliser `http://localhost:8089/api` comme base et un jeton Bearer du compte de test autorisé. Ne pas partager les jetons ou les ajouter au dépôt. Autre méthode simple, ouvrir F12 → Réseau → Fetch/XHR dans Angular et observer les mêmes appels depuis les étapes ci-dessus. Les identifiants sont ceux de votre PC.

| Appel | Contrôle |
|---|---|
| GET `/prestations` | Catalogue actif. Une liste vide avec HTTP 200 est possible sur une base neuve. |
| GET `/prestations/hebergement/{maisonId}` | MS3 interroge MS1 par OpenFeign. Vérifier le nom et la ville de la maison. |
| GET `/reservations-prestations/sejours-disponibles/{prestationId}` | MS3 interroge MS2. Vérifier les dates du séjour, les horaires et les motifs éventuels. |
| POST `/reservations-prestations/devis` | Vérifier le total sans créer de réservation. |
| POST `/reservations-prestations` | Créer une fois, HTTP 201. Ne pas répéter la création déjà faite dans l’interface. |
| GET `/reservations-prestations/mes-reservations` | Le voyageur voit ses propres réservations. |
| GET `/prestations/supervision` | Le compte admin est autorisé. Le voyageur reçoit 403. |

Corps JSON pour le devis sur un créneau libre, à adapter avec les identifiants réels et la date exacte de l’offre. Utiliser le même corps pour confirmer après vérification du prix.

```json
{
  "prestationId": 12,
  "reservationSejourId": 34,
  "creneau": "2027-01-15T10:00:00",
  "nombrePlaces": 2,
  "prixUnitaire": 60,
  "participants": [],
  "invites": []
}
```

Le prix total attendu est 120 DT. Remplacer la date d’exemple par J+6 dans le séjour de test. Un appel sans authentification doit être refusé. Si le devis est refusé, vérifier le titulaire, la maison, les dates, les places et les conflits horaires.

## 6. Prouver la communication asynchrone RabbitMQ

Utiliser un **autre séjour fictif annulable** avec une activité future confirmée. Garder MS2, MS3 et RabbitMQ ouverts. Cette étape modifie les données de test.

1. Noter l’identifiant du séjour, celui de la réservation d’activité et les places restantes.
2. Dans le module Réservation, annuler le **séjour entier**. Ne pas cliquer sur l’annulation de l’activité. Vérifier que l’annulation du séjour a été acceptée.
3. Rechercher dans les logs MS2 la publication après validation de la transaction. L’échange est `marhbabiik.events`, la clé de routage `sejour.annule` et la file de MS3 `reservationAnnuleeQueue`.
4. Chercher dans les logs MS3 la ligne `Sejour <id> : 1 reservation(s) de prestation annulee(s)` si une seule activité future était confirmée. Actualiser les écrans voyageur et hôte. L’activité est annulée et les places sont libérées. Le traitement d’un doublon ne doit pas libérer les places une seconde fois.
5. Si la console RabbitMQ est activée, vérifier les consommateurs et la file d’erreurs `reservationAnnuleeQueue.dlq`. Une file vide seule ne prouve pas la livraison. Conserver les deux traces et le changement de statut.

MS1 publie aussi les événements `maison.supprimee` et `chambre.supprimee` vers `hebergement.prestations.queue`. Une suppression de chambre ne déclenche pas directement d’annulation dans MS3. Ne supprimez pas de maison partagée pour tester.

## 7. Tests automatisés et retour à l’équipe

Depuis la racine, exécuter les commandes suivantes dans PowerShell.

```powershell
Push-Location Backend\microservices\Prestations
.\mvnw.cmd test
Pop-Location
Push-Location Frontend
node --test tests/*.test.mjs
npm run build
Pop-Location
```

Ces tests utilisent notamment H2 et des services simulés. Ils complètent les essais réels entre microservices.

Pour signaler un problème, envoyer la révision Git, le rôle, l’étape, le résultat attendu, le résultat obtenu et le statut HTTP. Masquer les données personnelles, les identifiants de connexion et les jetons.
