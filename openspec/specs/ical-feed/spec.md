# ical-feed Specification

## Purpose

Exposer les échéances d'un utilisateur sous forme d'agenda abonné (cible : Apple Calendar), qui tient lieu de système d'alerte.

## Requirements

### Requirement: Une URL de flux par utilisateur

Chaque utilisateur SHALL disposer d'une URL de flux `/calendar/<token>.ics`, accessible sans session : le jeton fait office d'authentification.

#### Scenario: Client agenda

- **WHEN** un client agenda demande l'URL avec un jeton valide, sans cookie
- **THEN** il reçoit le flux de cet utilisateur

#### Scenario: Jeton inconnu ou révoqué

- **WHEN** l'URL porte un jeton inconnu ou révoqué
- **THEN** aucun flux n'est servi

### Requirement: Jeton aléatoire haché

Le jeton MUST être aléatoire, d'au moins 256 bits. Seule son empreinte SHA-256 est stockée, et la comparaison se fait en temps constant.

#### Scenario: Lecture de la base

- **WHEN** quelqu'un lit la base
- **THEN** il ne peut pas reconstituer les URLs de flux

### Requirement: Liste blanche appliquée au flux

Le flux MUST n'être servi que si son propriétaire est toujours en liste blanche.

#### Scenario: Utilisateur retiré

- **WHEN** le propriétaire du jeton a été retiré de la liste blanche
- **THEN** le flux n'est plus servi

### Requirement: Génération depuis les Paramètres

L'écran Paramètres SHALL permettre de générer et régénérer l'URL du flux. L'URL est affichée et copiable à la génération uniquement.

#### Scenario: Retour sur les Paramètres

- **WHEN** un utilisateur revient sur l'écran après avoir généré son URL
- **THEN** l'URL n'est plus affichée

#### Scenario: Régénération

- **WHEN** un utilisateur régénère son URL
- **THEN** l'ancienne est révoquée

### Requirement: Un événement par échéance datée

Le flux SHALL contenir un événement sur la journée entière pour chaque ligne de plan, de chaque véhicule actif, qui a une date d'échéance effective.

#### Scenario: Échéance sans date

- **WHEN** une ligne de plan n'a pas de date effective
- **THEN** elle ne produit pas d'événement

### Requirement: Contenu d'un événement

Chaque événement SHALL avoir pour `SUMMARY` `[Immatriculation] Type d'opération`, et une `DESCRIPTION` donnant l'échéance km et date, le statut et l'origine de la date (calendaire ou projection).

#### Scenario: Date issue de la projection

- **WHEN** la date effective vient de la projection kilométrique
- **THEN** la description l'indique

### Requirement: Identifiant stable

L'`UID` d'un événement MUST être stable pour une ligne de plan, afin qu'une mise à jour remplace l'événement.

#### Scenario: Échéance déplacée

- **WHEN** la date d'une échéance change
- **THEN** l'agenda déplace l'événement existant sans en créer un second

### Requirement: Alerte 28 jours avant

Chaque événement SHALL porter un `VALARM` 28 jours avant, sans second événement d'alerte.

#### Scenario: Abonnement dans Apple Calendar

- **WHEN** l'agenda est abonné au flux
- **THEN** une alerte se déclenche 28 jours avant chaque échéance

### Requirement: Calcul à la demande

Le flux SHALL être calculé à chaque requête, sans tâche planifiée. Son délai de rafraîchissement dépend du client agenda.

#### Scenario: Nouvelle intervention

- **WHEN** le client agenda rafraîchit après la saisie d'une intervention
- **THEN** le flux reflète la nouvelle échéance
