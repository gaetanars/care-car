# invoices Specification

## Purpose

Joindre les factures PDF aux interventions et les restituer à leur seul propriétaire.

## Requirements

### Requirement: Factures d'une intervention

Une intervention SHALL pouvoir porter de zéro à plusieurs factures (pièces et/ou garage).

#### Scenario: Deux factures

- **WHEN** un utilisateur joint la facture des pièces et celle du garage
- **THEN** les deux sont rattachées à l'intervention

### Requirement: PDF uniquement

Seuls les fichiers PDF SHALL être acceptés, le type étant vérifié sur le contenu (magic bytes `%PDF-`) et non sur le nom.

#### Scenario: Image renommée en PDF

- **WHEN** un utilisateur envoie une image dont le nom finit par `.pdf`
- **THEN** le fichier est refusé

### Requirement: Taille maximale d'un envoi

Le total des fichiers d'une soumission MUST NOT dépasser 10 Mo.

#### Scenario: Deux fichiers de 6 Mo

- **WHEN** un utilisateur envoie deux fichiers de 6 Mo en une fois
- **THEN** l'envoi est refusé

### Requirement: Stockage sur le volume de données

Les factures SHALL être stockées sous `DATA_DIR/files/<vehicle_id>/<intervention_id>/`, et référencées en base par un chemin relatif à `DATA_DIR/files`.

#### Scenario: Dépôt

- **WHEN** une facture est enregistrée
- **THEN** le fichier est écrit dans le dossier de son intervention

### Requirement: Consultation et téléchargement

L'utilisateur SHALL pouvoir consulter une facture dans le navigateur et la télécharger depuis la fiche de l'intervention.

#### Scenario: Consultation

- **WHEN** un utilisateur ouvre une facture depuis l'intervention
- **THEN** le PDF s'affiche dans le navigateur

### Requirement: Fichiers servis après contrôle du propriétaire

Un fichier MUST n'être servi qu'après contrôle du propriétaire, jamais en accès statique direct.

#### Scenario: Facture d'un autre utilisateur

- **WHEN** un utilisateur demande l'URL d'une facture d'un autre
- **THEN** le fichier n'est pas servi
