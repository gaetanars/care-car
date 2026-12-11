# vehicles Specification

## Purpose

Gérer les véhicules d'un utilisateur, de leur création à leur archivage, avec leur synthèse, leurs fluides et leur banque de pièces de référence.

## Requirements

### Requirement: Création d'un véhicule

L'utilisateur SHALL pouvoir créer un véhicule avec immatriculation, marque, modèle, énergie (essence, diesel, hybride, électrique), date de première immatriculation et VIN facultatif. Un véhicule a un seul propriétaire.

#### Scenario: Création

- **WHEN** un utilisateur enregistre un nouveau véhicule
- **THEN** le véhicule lui appartient et apparaît parmi ses véhicules actifs

### Requirement: Modification d'un véhicule

L'utilisateur SHALL pouvoir modifier l'identité d'un véhicule actif, sauf son énergie.

#### Scenario: Énergie non modifiable

- **WHEN** un utilisateur modifie un véhicule existant
- **THEN** l'énergie ne peut pas être changée

### Requirement: Archivage et désarchivage

L'utilisateur SHALL pouvoir archiver un véhicule (cession), avec un motif facultatif, puis le désarchiver. L'archivage est la voie normale pour sortir un véhicule.

#### Scenario: Archivage

- **WHEN** un utilisateur archive un véhicule
- **THEN** il quitte les véhicules actifs et apparaît parmi les véhicules archivés

### Requirement: Véhicule archivé en lecture seule

Les écritures sur un véhicule archivé MUST être refusées côté serveur. La liste des véhicules archivés permet leur consultation, l'export PDF et le désarchivage.

#### Scenario: Écriture sur un véhicule archivé

- **WHEN** une saisie vise un véhicule archivé
- **THEN** elle est refusée

### Requirement: Suppression d'un véhicule

La suppression d'un véhicule SHALL exiger une double confirmation, dont la saisie exacte de son immatriculation, et supprimer toutes ses données et ses fichiers.

#### Scenario: Immatriculation erronée

- **WHEN** l'immatriculation saisie ne correspond pas exactement
- **THEN** rien n'est supprimé

#### Scenario: Suppression confirmée

- **WHEN** la suppression est confirmée avec l'immatriculation exacte
- **THEN** le véhicule, ses données et ses fichiers sur disque sont supprimés

### Requirement: Synthèse d'un véhicule

La synthèse d'un véhicule SHALL afficher, en lecture seule, son identité, son kilométrage actuel, les km/jour projetés et les échéances du plan avec statut, dernière et prochaine réalisation.

#### Scenario: Consultation

- **WHEN** un utilisateur ouvre un véhicule
- **THEN** la synthèse s'affiche et la modification se fait sur un écran distinct

### Requirement: Fluides

L'utilisateur SHALL pouvoir gérer les fluides d'un véhicule : type (huile moteur, huile de boîte, liquide de refroidissement, liquide de frein, autre), quantité en litres et norme constructeur.

#### Scenario: Ajout d'un fluide

- **WHEN** un utilisateur ajoute un fluide à son véhicule
- **THEN** il apparaît dans la liste des fluides

### Requirement: Banque de pièces de référence

L'utilisateur SHALL pouvoir gérer pour chaque véhicule une banque de pièces de référence : type, marque, référence, notes facultatives et URLs fournisseurs avec libellé facultatif, sans prix.

#### Scenario: Consultation d'une URL fournisseur

- **WHEN** un utilisateur consulte une pièce qui a une URL fournisseur
- **THEN** l'URL est un lien cliquable

### Requirement: URLs fournisseurs en http ou https

Une URL fournisseur MUST utiliser le schéma `http` ou `https`.

#### Scenario: Autre schéma

- **WHEN** un utilisateur saisit une URL `javascript:` ou `ftp:`
- **THEN** elle est refusée

### Requirement: Suppression d'une pièce référencée

La suppression d'une pièce utilisée par une ligne de pièce d'une intervention MUST être refusée. La pièce peut être signalée comme inutilisée dans ses notes.

#### Scenario: Pièce utilisée

- **WHEN** un utilisateur supprime une pièce référencée par une intervention
- **THEN** la suppression est refusée
