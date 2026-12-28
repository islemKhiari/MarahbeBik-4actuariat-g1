# Tester les prestations dans IntelliJ IDEA

> Pour tester la branche actuelle, commencer par le [scénario frontend et backend](Tester-Prestations.md). Les exemples de ports et les anciens relevés ci-dessous correspondent au poste de développement.

## Où copier les fichiers

Le projet d’origine est déjà modifié. Pour une autre copie de `feature/frontend` basée sur `a201af9`, utiliser **MS3-Voyageur-MySQL.zip**. Décompresser et fusionner les quatre dossiers avec ceux de la racine du projet. Un dossier comme `.run` peut être masqué. Si un coéquipier a travaillé sur le même fichier, comparer avant de remplacer. Préserver les autres fichiers. Le [détail des 49 chemins](MS3-Prestations.md#fichiers-de-cette-version) distingue ajouts et modifications.

| Dossier à fusionner | Fichiers | Contenu |
| --- | ---: | --- |
| `Backend` | 18 | MS3 uniquement, ses tests, sa configuration MySQL et les deux scripts Windows |
| `Frontend` | 22 | Catalogue, réservation, agenda, galerie, écrans hôte et voyageur, tests et messages de réservation de chambre |
| `.run` | 7 | Six configurations Java et un lancement groupé IntelliJ |
| `Documentation` | 2 | Installation, scénarios de test, règles et inventaire |

Les secrets, les données, les photos utilisateur, les dépendances téléchargées, `target`, `.idea` et `node_modules` restent sur chaque poste. Ce lot complète un dépôt existant.

## 1. Ouvrir le bon dossier

Dans IntelliJ, sélectionner **File → Open** et ouvrir **MarahbeBik-4actuariat-g1**. Les dossiers `Backend`, `Frontend` et `.run` doivent être au même niveau. Sous **File → Project Structure → Project**, choisir un JDK 17 pour reproduire les tests. Recharger les projets Maven. Les six POM ont déjà été liés sur le PC d’origine.

Sur un autre PC, si les modules ne sont pas reconnus, utiliser **Add as Maven Project** sur les six fichiers `pom.xml` dans `Backend/discovery`, `Backend/gateway`, `Backend/microservices/ms1_hebergement`, `Backend/microservices/ms2_reservation`, `Backend/microservices/Prestations` et `Backend/microservices/Avis`. Attendre la fin de l’import. Pour démarrer un service isolé, utiliser le triangle vert de sa classe principale.

Ouvrir le terminal intégré avec **Alt + F12**. Les commandes suivantes sont pour PowerShell depuis la racine du projet, dans des onglets séparés quand une commande reste active.

## 2. Démarrer les bases et la connexion

Sur le poste d’origine, XAMPP exécute MariaDB 10.4.32 sur 3306 pour Hébergement et Avis. Garder son bouton « MySQL » actif. PostgreSQL 18 et RabbitMQ fonctionnent comme services Windows. En cas de besoin, vérifier leur état dans `services.msc`. MS2 utilise `reservation_db` sur 5432. Le service de messages écoute sur 5672.

**Onglet 1.** Lancer la commande ci-dessous. Elle peut être relancée quand le serveur fonctionne déjà.

```powershell
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File .\Backend\microservices\Prestations\outils\MySQL-MS3.ps1
```

MySQL Community Server écoute uniquement sur `127.0.0.1:3307`. Son installation est déjà prête sur le PC d’origine. Sur un nouveau poste Windows x64, le premier démarrage télécharge l’[archive officielle MySQL 8.4](https://dev.mysql.com/downloads/mysql/8.4.html) et contrôle son empreinte. Il faut une connexion Internet et de l’espace pour l’archive, les binaires et la base. Le script ne crée aucun service Windows. Après un redémarrage du PC, relancer la commande. Ajouter `-Action Etat` pour consulter l’état ou `-Action Arreter` pour l’arrêter une fois Prestations fermé.

Le dossier privé `%LOCALAPPDATA%\MarahbeBik\MS3` contient les binaires, le répertoire `data`, le journal `mysql.log` et les accès locaux. Le compte applicatif `prestations_app` a des droits sur `prestations_db`. Spring lit son mot de passe dans `connexion.properties`. Ne pas diffuser ce dossier. Pour une installation MySQL existante, configurer dans IntelliJ les variables `MS3_MYSQL_HOST`, `MS3_MYSQL_PORT`, `MS3_MYSQL_USER` et `MS3_MYSQL_PASSWORD` selon le poste et préparer `prestations_db`. La liaison JDBC demande TLS. Si des variables `SPRING_DATASOURCE_*` sont déjà définies, vérifier qu’elles ne renvoient pas MS3 vers 3306.

Pour examiner la base depuis **Database → + → Data Source → MySQL**, utiliser `127.0.0.1`, port `3307`, base `prestations_db` et utilisateur `prestations_app`. Récupérer localement la valeur de `ms3.local.password` dans le fichier privé. Le contrôle SQL suivant est facultatif.

```sql
SELECT VERSION(), @@port, DATABASE();
SELECT COUNT(*) FROM prestations;
SELECT COUNT(*) FROM reservations_prestations;
```

La copie initiale conserve les cinq tables métier. Les 11 prestations et les 3 réservations ont été comparées avec la source. Les trois autres tables étaient vides. La table historique `reservations_prestations_backup` reste sur XAMPP. Une sauvegarde locale d’avant la mise à jour est conservée dans `copie-ms3-20261225.sql` dans le dossier privé. Les deux serveurs évoluent indépendamment. Ne pas importer cette sauvegarde sur une base déjà remplie.

**Dans le même onglet**, lancer Keycloak et garder la commande active. Le chemin correspond au PC d’origine. Adapter le dossier si nécessaire sur une autre machine.

```powershell
& 'C:\keycloak-26.8.4\bin\kc.bat' start-dev --http-host=127.0.0.1 --http-port=8099
```

Vérifier le [realm MarhbaBiik](http://localhost:8099/realms/MarhbaBiik/.well-known/openid-configuration). Le client Angular est `marhbabiik-frontend`. Un nouveau poste doit disposer du realm de l’équipe, des rôles et des comptes de test. Réutiliser les comptes existants sur le PC d’origine.

## 3. Lancer les applications Java

Dans la liste des configurations en haut d’IntelliJ, exécuter **MarahbeBik 1 - Eureka**. Attendre que [la page Eureka](http://localhost:8761) réponde. Puis exécuter **MarahbeBik 2 - Services**. Cette [configuration groupée IntelliJ](https://www.jetbrains.com/help/idea/run-debug-multiple.html) lance cinq applications en parallèle. Éviter de lancer deux fois une même classe. En cas de configuration absente, démarrer les classes suivantes avec les triangles verts dans l’ordre du tableau.

| Classe principale | Module | Port |
| --- | --- | ---: |
| `DiscoveryApplication` | discovery | 8761 |
| `Ms1HebergementApplication` | ms1_hebergement | 8082 |
| `Ms2ReservationApplication` | ms2_reservation | 8084 |
| `PrestationsApplication` | Prestations | 8083 |
| `AvisApplication` | Avis | 8085 |
| `GatewayApplication` | gateway | 8089 |

Attendre que les services soient `UP` dans Eureka. Ouvrir [la santé de MS3](http://localhost:8083/actuator/health), [son Swagger](http://localhost:8083/swagger-ui/index.html) ou [son contrat via la passerelle](http://localhost:8089/ms3/v3/api-docs). Le contrat doit contenir `/mes-sejours` et `/options-modification`.

## 4. Lancer Angular et contrôler les ports

**Onglet 2.** Utiliser Node 24. Sur une installation neuve, lancer `npm.cmd ci` dans `Frontend` avant la première exécution.

```powershell
Set-Location .\Frontend
npm.cmd start
```

**Onglet 3.** Depuis la racine, exécuter le contrôle en lecture seule. Il vérifie les ports, le realm, les enregistrements Eureka, les routes de Prestations et la présence du frontend. Si les services viennent de démarrer, patienter puis relancer ce contrôle.

```powershell
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File .\Backend\microservices\Prestations\outils\Verifier-MS3.ps1
```

**Facultatif pour MS3.** Pour ouvrir aussi les recommandations, lancer dans un nouvel onglet depuis la racine, si l’environnement Python et `recommandation_db` sont configurés selon le [guide MS5](../Backend/microservices/Recommandation/README.md).

```powershell
Set-Location .\Backend\microservices\Recommandation
.\.venv\Scripts\python.exe run.py
```

## 5. Tester un vrai séjour

1. Avec le compte hôte, ouvrir [Gérer mes prestations](http://localhost:4200/proprietaire/prestations). Choisir une maison, ajouter une activité active avec deux horaires futurs et vérifier la capacité. Les photos se renseignent dans ce formulaire.
2. Avec le compte voyageur, ouvrir [Hébergements](http://localhost:4200/hebergements) et réserver cette même maison sur des dates compatibles. Vérifier la disponibilité de la chambre. La politique d’annulation est facultative si une politique active par défaut existe dans MS2.
3. Ouvrir [Prestations](http://localhost:4200/prestations) puis « Choisir un séjour ». Sélectionner la maison, l’horaire et deux participants, contrôler le montant et confirmer.
4. Dans [Mes prestations](http://localhost:4200/voyageur/prestations), modifier l’heure, puis vérifier la restitution des places après une annulation de test. Le détail des cas figure dans le [guide de démonstration](MS3-Prestations.md).
5. Si l’écran est vide, vérifier le rôle voyageur, le compte connecté, le statut du séjour, la maison, les dates et les places. Une base neuve ne contient aucune offre. Une panne temporaire se diagnostique avec le script de contrôle et les consoles de l’IDE.

Le démarrage de MS3 a été vérifié sur la nouvelle base avec un serveur HTTP de test et les autres services désactivés pour ce contrôle. Les tests automatisés du parcours navigateur utilisent des données isolées. Le lancement groupé depuis l’interface IntelliJ, le parcours Keycloak connecté et les échanges complets entre services restent à confirmer dans la pile de l’équipe.
