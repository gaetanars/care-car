# access-control Specification

## Purpose

Réserver l'application aux personnes inscrites en liste blanche, connectées via Google, et garantir que chacune n'accède qu'à ses propres données de véhicules.

## Requirements

### Requirement: Connexion Google uniquement

L'application SHALL n'authentifier les utilisateurs que via Google (OIDC), avec les scopes `openid email profile`.

#### Scenario: Connexion d'un utilisateur autorisé

- **WHEN** une personne dont l'email est en liste blanche se connecte avec Google
- **THEN** une session est ouverte et elle accède à l'application

### Requirement: Refus des emails hors liste blanche

L'application SHALL refuser à la connexion tout email absent de la liste blanche, avec un message explicite.

#### Scenario: Email inconnu

- **WHEN** une personne dont l'email n'est pas en liste blanche se connecte avec Google
- **THEN** la connexion est refusée et un message explicite est affiché

### Requirement: Admin initial

L'email défini par la variable d'environnement `ADMIN_EMAIL` SHALL être inscrit automatiquement en liste blanche avec le rôle admin.

#### Scenario: Démarrage de l'application

- **WHEN** l'application démarre avec `ADMIN_EMAIL` défini
- **THEN** cet email est présent en liste blanche avec le rôle admin

### Requirement: Rôles admin et utilisateur

L'application SHALL distinguer deux rôles. Un utilisateur gère uniquement ses propres véhicules. Un admin gère en plus la liste blanche, le catalogue des types d'opérations et les plans types, et possède aussi ses propres véhicules.

#### Scenario: Utilisateur sur une fonction d'administration

- **WHEN** un utilisateur sans le rôle admin demande une page ou une action d'administration
- **THEN** l'accès est refusé

### Requirement: Isolation par propriétaire

Toute lecture ou écriture d'une donnée de véhicule MUST être filtrée côté serveur par son propriétaire. Un utilisateur ne voit jamais les véhicules d'un autre, admin compris.

#### Scenario: Accès au véhicule d'un autre

- **WHEN** un utilisateur demande un véhicule, ou une donnée rattachée, dont il n'est pas propriétaire
- **THEN** rien n'est lu ni modifié

#### Scenario: Admin face au véhicule d'un autre

- **WHEN** un admin demande le véhicule d'un autre utilisateur
- **THEN** il n'y a pas accès

### Requirement: Contrôles d'existence sur données partagées

Les contrôles d'existence de l'admin sur les données partagées SHALL pouvoir lire les lignes de tous les utilisateurs, mais MUST n'exposer qu'un statut.

#### Scenario: Type d'opération utilisé par un autre utilisateur

- **WHEN** un admin tente de supprimer un type d'opération utilisé par le véhicule d'un autre utilisateur
- **THEN** l'application indique que le type est utilisé, sans révéler par qui ni sur quel véhicule

### Requirement: Liste blanche vérifiée à chaque requête

La liste blanche (`user.allowed`) MUST être vérifiée à chaque connexion et à chaque requête.

#### Scenario: Session d'un utilisateur qui n'est plus autorisé

- **WHEN** une requête arrive avec la session d'un utilisateur dont `allowed` est faux
- **THEN** la requête est refusée

### Requirement: Retrait de la liste blanche

Le retrait d'un utilisateur de la liste blanche MUST bloquer sa connexion et supprimer ses sessions, avec effet immédiat. Ses données sont conservées.

#### Scenario: Retrait d'un utilisateur connecté

- **WHEN** un admin retire un utilisateur connecté de la liste blanche
- **THEN** ses sessions sont supprimées, il ne peut plus se reconnecter et ses véhicules restent en base

### Requirement: Sessions

Les sessions SHALL être stockées en base, portées par un cookie HttpOnly, Secure et SameSite=Lax, et durer 30 jours glissants.

#### Scenario: Activité régulière

- **WHEN** un utilisateur revient avant l'expiration de ses 30 jours
- **THEN** sa session reste valide et son échéance est repoussée

### Requirement: Protection des mutations

Les mutations SHALL être protégées contre le CSRF par le mécanisme du framework.

#### Scenario: Mutation depuis une autre origine

- **WHEN** un site tiers déclenche une mutation avec le navigateur d'un utilisateur connecté
- **THEN** la mutation est rejetée

### Requirement: Validation côté serveur

Toute entrée MUST être validée côté serveur (types, bornes, tailles), dont les dates au format ISO `YYYY-MM-DD`, les chaînes obligatoires non vides et les montants entiers positifs ou nuls.

#### Scenario: Entrée invalide

- **WHEN** une saisie contient une date mal formée ou un montant négatif
- **THEN** le serveur la refuse et rien n'est écrit
