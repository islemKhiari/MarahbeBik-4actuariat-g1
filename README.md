# MarhbaBiik

**Plateforme de réservation de maisons d’hôtes**  
**Projet académique — Architecture Web Distribuée (AWD)**


## 1. Présentation

**MarhbaBiik** est une plateforme web qui met en relation les voyageurs et les propriétaires de maisons d’hôtes. Elle permet de découvrir des hébergements, réserver une chambre ou une maison entière, participer à des activités proposées pendant un séjour, consulter des avis et recevoir des recommandations personnalisées.

### Acteurs

- **Voyageur** : recherche un hébergement, réserve un séjour, s’inscrit à une séance et consulte ses réservations.
- **Hôte / propriétaire** : gère ses hébergements, ses prestations et les séances associées.
- **Administrateur** : supervise les catégories et les opérations autorisées par son rôle.

## 2. Microservices et bases de données

Chaque microservice possède **sa propre base de données** et ne lit pas directement les tables des autres services.

| Microservice | Responsabilité |
|---|---|
| **MS1 — Hébergements** | Gestion des maisons d’hôtes, chambres et informations d’hébergement |
| **MS2 — Réservations de séjour** | Réservation de chambres ou maisons, dates, états et annulations |
| **MS3 — Prestations et événements** | Catégories, prestations, séances, capacités et réservations d’activités |
| **MS4 — Avis** | Notes et commentaires des voyageurs |
| **MS5 — Recommandation intelligente** | Suggestions d’hébergements et d’expériences |



## 3. Technologies et architecture cible

| Technologie | Rôle |
|---|---|
| Angular | Interface web |
| Java / Spring Boot | Développement des API REST |
| Spring Cloud Gateway | Point d’entrée et routage des requêtes |
| Netflix Eureka | Découverte des microservices |
| Spring Cloud Config Server | Centralisation de la configuration |
| Keycloak / JWT | Authentification et gestion des rôles |
| OpenFeign | Appels synchrones entre microservices |
| RabbitMQ | Échange asynchrone d’événements |
| Spring Data JPA / Hibernate | Accès aux bases relationnelles |
| MySQL | Stockage relationnel de MS1 à MS4 |
| Docker / Docker Compose | Conteneurisation et orchestration locale |
| Git / GitHub | Versionnement et collaboration |

### Vue simplifiée

```mermaid
flowchart TD
    U[Voyageur / Hôte / Administrateur] --> A[Frontend Angular]
    A --> G[API Gateway]
    G --> M1[MS1 Hébergements]
    G --> M2[MS2 Réservations de séjour]
    G --> M3[MS3 Prestations et événements]
    G --> M4[MS4 Avis]
    G --> M5[MS5 Recommandation]
    M1 --> D1[(MySQL MS1)]
    M2 --> D2[(MySQL MS2)]
    M3 --> D3[(MySQL MS3)]
    M4 --> D4[(MySQL MS4)]
    M5 --> D5[(MongoDB / PostgreSQL à confirmer)]
    M3 -. OpenFeign .-> M1
    M3 -. OpenFeign .-> M2
    M2 --> R[RabbitMQ]
    R --> M3
    K[Keycloak] -. JWT .-> G
    E[Eureka] -. Découverte .-> G
    C[Config Server] -. Configuration .-> M3
```

> Le diagramme illustre les interactions principales, et non l’intégralité des dépendances de configuration ou de sécurité.



## 5. Organisation du dépôt

Structure cible à adapter aux dossiers réellement présents :

```text
MarhbaBiik/
├── Backend/
│   ├── ms-hebergements/
│   ├── ms-reservations-sejour/
│   ├── ms-prestations-evenements/
│   ├── ms-avis/
│   ├── ms-recommandation/
│   ├── api-gateway/
│   ├── discovery-server/
│   └── config-server/
├── Frontend/
├── Documentation/
│   ├── Presentation/
│   └── Diagrams/
├── docker-compose.yml          # prévu
└── README.md
```


## 6. Déploiement avec Docker

Toute la plateforme (backend, frontend, bases de données, message broker et serveur d'authentification) est conteneurisée et orchestrée par **Docker Compose**.

### Prérequis

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (ou Docker Engine + Compose v2 sur la VM)
- ~8 Go de RAM disponible pour Docker

### Lancement

```bash
# À la racine du dépôt
docker compose up -d
```

Le premier démarrage télécharge les images (`mysql`, `postgres`, `rabbitmq`, `keycloak`) et construit les images applicatives. Comptez 5 à 10 minutes.

### URLs après démarrage

| Service | URL |
|---|---|
| Application web (frontend) | http://localhost:4200 |
| API Gateway | http://localhost:8089 |
| Eureka Dashboard | http://localhost:8761 |
| Keycloak Admin | http://localhost:8099/admin (admin / admin) |
| RabbitMQ Management | http://localhost:15672 (guest / guest) |
| Swagger MS1 | http://localhost:8082/swagger-ui.html |
| Swagger MS2 | http://localhost:8084/swagger-ui.html |
| Swagger MS3 | http://localhost:8083/swagger-ui.html |
| Swagger MS4 | http://localhost:8085/swagger-ui.html |
| API Docs MS5 | http://localhost:8086/docs |

MS4 expose également `GET /api/avis/statistiques?produitId={maisonId}` (nombre, moyenne et répartition des notes des avis publiés) et `GET /api/avis/tendances?periode=30j&produitId={maisonId}` (tendance quotidienne; période `7j`, `30j` ou `90j`, `produitId` facultatif). Ces routes exigent un JWT ayant le rôle `VOYAGEUR`, `HOTE` ou `ADMIN`. Les statistiques sont affichées dans l’écran Angular **Propriétaire → Avis sur mes biens**.

### Architecture des conteneurs

```text
docker-compose.yaml
├── Infrastructure : eureka, mysql, postgres, rabbitmq, keycloak
├── Backend        : ms1-hebergement, ms2-reservation, ms3-prestations,
│                    ms4-avis, ms5-recommandation, gateway
└── Frontend       : frontend (build Angular servi par nginx)
```

- Les `Dockerfile` de chaque service sont multi-stage (build Maven/Node dans un conteneur jetable, image finale légère JRE/nginx).
- Les bases sont créées automatiquement au premier démarrage via `docker/mysql/init.sql` et `docker/postgres/init.sql`.
- Le realm Keycloak `MarhbaBiik` (rôles VOYAGEUR / HOTE / ADMIN, utilisateurs de test et client `marhbabiik-frontend`) est importé automatiquement depuis `docker/keycloak/MarhbaBiik-realm.json`.
- Les variables d'environnement du compose remplacent les `localhost` des fichiers `application.properties` : aucun changement de code n'est nécessaire entre le mode local et Docker.

### Images Docker Hub

Les images sont publiées sous `mo3tazzz/` :

```bash
docker compose build     # build local
docker compose push      # publication sur Docker Hub (docker login requis)
```

Sur une VM vierge : `git clone <repo> && docker compose up -d` suffit — pas besoin d'IntelliJ ni de lancer les services un par un.

### Commandes utiles

```bash
docker compose ps              # état des conteneurs
docker compose logs -f <svc>   # logs d'un service (ex: ms1-hebergement)
docker compose down            # arrêter (les données persistent dans les volumes)
docker compose down -v         # arrêter ET supprimer les volumes (reset complet)
docker compose restart <svc>   # redémarrer un service
```

---

## 7. Équipe

**Nom d’équipe :** à confirmer  
**Établissement :** ESPRIT  
**Module :** Architecture Web Distribuée (AWD)  
**Année universitaire :** 2026–2027

| Membre | Microservice |
|---|---|
| À Islem Khiari | MS1 — Hébergements |
| À Moetez Guider | MS2 — Réservations de séjour |
| À Yassmine Saidi | MS3 — Prestations et événements |
| À Mariem Samaali | MS4 — Avis |
| Travail collectif | MS5 — Recommandation intelligente |



---

*MarhbaBiik — Un séjour, des rencontres, des expériences.*
