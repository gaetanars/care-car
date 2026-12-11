# mcp-server Specification

## Purpose

Permettre d'interroger CareCar en langage naturel depuis claude.ai (historique, coûts, fiche technique, échéances), en lecture seule.

## Requirements

### Requirement: Point d'accès MCP

Le serveur MCP SHALL être exposé à `${APP_URL}/api/mcp`, URL qui est aussi l'identifiant de ressource (`resource`) des jetons. La cible est le connecteur personnalisé distant de claude.ai.

#### Scenario: Ajout du connecteur

- **WHEN** un utilisateur saisit `${APP_URL}/api/mcp` dans claude.ai
- **THEN** claude.ai découvre le serveur d'autorisation et lance la connexion

### Requirement: Protocole sans état

Le serveur SHALL fonctionner sans état, servir les clients MCP des versions 2025 et 2026-07-28, n'accepter que `POST` (405 pour `GET` et `DELETE`) et valider les en-têtes Host et Origin.

#### Scenario: GET

- **WHEN** une requête `GET` arrive sur le point d'accès
- **THEN** la réponse est 405

### Requirement: Lecture seule

Aucun outil MUST NOT écrire de données. Tous portent `readOnlyHint: true`, `destructiveHint: false`, `idempotentHint: true` et `openWorldHint: false`.

#### Scenario: Liste des outils

- **WHEN** un client liste les outils
- **THEN** chacun est annoncé en lecture seule

### Requirement: Autorisation OAuth 2.1

L'accès SHALL exiger un jeton OAuth 2.1 émis par l'application. Sans jeton, la réponse est 401 avec un en-tête `WWW-Authenticate` indiquant `resource_metadata`. Les métadonnées annoncent la ressource, le CIMD, l'authentification client `none` et PKCE `S256`.

#### Scenario: Requête sans jeton

- **WHEN** un `POST` arrive sans jeton
- **THEN** la réponse est 401 avec `WWW-Authenticate`

### Requirement: Enregistrement des clients par CIMD

Les clients SHALL s'enregistrer par Client ID Metadata Document, lu en HTTPS par le serveur. L'enregistrement dynamique de clients est désactivé.

#### Scenario: Enregistrement dynamique

- **WHEN** un client tente un enregistrement dynamique
- **THEN** il est refusé

### Requirement: Consentement

Après la connexion Google, l'utilisateur SHALL consentir sur la page `/oauth/consent`, qui affiche le nom du client en texte seul et jamais son logo.

#### Scenario: Première connexion

- **WHEN** claude.ai demande l'accès pour la première fois
- **THEN** la page de consentement s'affiche avant l'émission du jeton

### Requirement: Scopes

Le serveur SHALL n'exposer que le scope `carecar:read`, plus `offline_access` pour un refresh token non réutilisable après rotation.

#### Scenario: Réutilisation d'un refresh token

- **WHEN** un refresh token déjà échangé est présenté de nouveau
- **THEN** il est refusé

### Requirement: Propriétaire issu du jeton

Le propriétaire MUST être le `sub` d'un jeton vérifié (signature, émetteur, audience égale à `resource`, scope), jamais un argument d'outil. Le jeton n'est transmis à aucun tiers.

#### Scenario: Véhicule d'un autre

- **WHEN** un outil reçoit l'identifiant d'un véhicule d'un autre utilisateur
- **THEN** aucune donnée de ce véhicule n'est renvoyée

### Requirement: Liste blanche et révocation

La liste blanche MUST être revérifiée à chaque appel MCP (401 sinon). Le retrait d'un utilisateur supprime aussi ses refresh tokens, jetons d'accès stockés et consentements OAuth.

#### Scenario: Utilisateur retiré

- **WHEN** un utilisateur retiré de la liste blanche appelle un outil avec un jeton non expiré
- **THEN** la réponse est 401

### Requirement: Format des résultats

Les noms et descriptions d'outils SHALL être en anglais et les données en français. Les résultats sont fournis en texte et en `structuredContent`, avec les montants en euros et en centimes TTC et les dates ISO.

#### Scenario: Montant

- **WHEN** un outil renvoie un coût
- **THEN** il est donné en euros et en centimes

### Requirement: Outil list_vehicles

L'outil `list_vehicles` SHALL renvoyer les véhicules actifs et archivés : identifiant, immatriculation, marque, modèle, énergie et km actuel affiché et réel.

#### Scenario: Véhicule archivé

- **WHEN** l'utilisateur a un véhicule archivé
- **THEN** il figure dans la liste

### Requirement: Outil get_vehicle

L'outil `get_vehicle` SHALL renvoyer l'identité, le km actuel, les km/jour, les fluides, les pièces et leurs URLs, et le plan avec échéances et statuts. Pour un véhicule archivé, le plan est donné sans statut.

#### Scenario: Véhicule archivé

- **WHEN** l'outil vise un véhicule archivé
- **THEN** le plan ne porte aucun statut

### Requirement: Outil list_due_items

L'outil `list_due_items` SHALL renvoyer les échéances des véhicules actifs, triées comme sur le tableau de bord et sans les « À renseigner », avec un filtre de statut facultatif et les km d'échéance en affiché et réel.

#### Scenario: Filtre En retard

- **WHEN** l'outil est appelé avec le statut « En retard »
- **THEN** seules ces échéances sont renvoyées

### Requirement: Outil search_interventions

L'outil `search_interventions` SHALL filtrer les interventions par véhicule, type d'opération (texte), période et prestataire, et renvoyer opérations, pièces, MO et totaux.

#### Scenario: Recherche par type

- **WHEN** l'outil est appelé avec le texte « vidange »
- **THEN** les interventions comportant cette opération sont renvoyées

### Requirement: Outil get_costs

L'outil `get_costs` SHALL renvoyer les indicateurs de l'analytique avec les mêmes filtres, et rappeler que la main d'œuvre n'est pas ventilée.

#### Scenario: Coûts d'une année

- **WHEN** l'outil est appelé pour une année
- **THEN** les chiffres sont ceux de l'écran d'analyse pour la même année

### Requirement: Factures non exposées

Le serveur MUST NOT exposer les fichiers de factures. Les résultats contiennent des liens `${APP_URL}/...` vers les pages de l'application.

#### Scenario: Intervention avec facture

- **WHEN** un outil renvoie une intervention qui a une facture
- **THEN** il fournit un lien vers l'application, pas le fichier
