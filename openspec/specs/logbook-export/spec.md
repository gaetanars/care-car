# logbook-export Specification

## Purpose

Produire à la demande un PDF unique du carnet d'un véhicule, factures incluses, par exemple pour sa revente.

## Requirements

### Requirement: Export à la demande

L'utilisateur SHALL pouvoir exporter le carnet d'un véhicule actif ou archivé, depuis sa synthèse ou la liste des véhicules archivés. Le téléchargement est un PDF unique nommé `carnet-<immatriculation>-<date>.pdf`.

#### Scenario: Export

- **WHEN** un utilisateur exporte le carnet de son véhicule
- **THEN** un seul fichier PDF est téléchargé

### Requirement: Export réservé au propriétaire

L'export MUST répondre 404 à une personne anonyme ou qui n'est pas propriétaire du véhicule.

#### Scenario: Véhicule d'un autre

- **WHEN** un utilisateur demande l'export du véhicule d'un autre
- **THEN** la réponse est 404

### Requirement: Contenu de la fiche

La fiche A4 SHALL contenir l'identité du véhicule, le km actuel, les fluides, le plan d'entretien, l'historique complet des interventions (opérations, pièces, MO, totaux), le total général et la date d'édition.

#### Scenario: Véhicule avec historique

- **WHEN** le carnet d'un véhicule avec des interventions est exporté
- **THEN** chacune figure dans la fiche avec ses montants

### Requirement: Plan selon l'état du véhicule

La fiche d'un véhicule actif SHALL montrer le plan avec les statuts. Celle d'un véhicule archivé montre le plan sans statut ni échéance, avec une mention d'archivage.

#### Scenario: Véhicule archivé

- **WHEN** le carnet d'un véhicule archivé est exporté
- **THEN** le plan n'a ni statut ni échéance et l'archivage est mentionné

### Requirement: Factures fusionnées

Les PDF de factures SHALL être fusionnés à la suite de la fiche, par date d'intervention croissante.

#### Scenario: Deux interventions

- **WHEN** deux interventions ont chacune une facture
- **THEN** la facture de la plus ancienne vient en premier

### Requirement: Facture illisible

Une facture illisible (absente, chiffrée, corrompue) SHALL être ignorée, listée dans « Factures non incluses » sur la fiche et journalisée, sans faire échouer l'export.

#### Scenario: Facture chiffrée

- **WHEN** une facture est protégée par mot de passe
- **THEN** l'export aboutit et la signale comme non incluse

### Requirement: Kilométrage dans la fiche

La fiche SHALL afficher le km affiché, suivi de « (réel N km) » quand le km réel diffère.

#### Scenario: Après un changement de compteur

- **WHEN** une intervention a un km réel différent de l'affiché
- **THEN** les deux valeurs apparaissent

### Requirement: Caractères non pris en charge

Un texte contenant des caractères hors de l'encodage WinAnsi de la police SHALL être rendu avec `?` à leur place, sans faire échouer l'export.

#### Scenario: Emoji dans des notes

- **WHEN** des notes contiennent un emoji
- **THEN** le PDF est produit et l'emoji est remplacé par `?`
