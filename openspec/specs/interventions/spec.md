# interventions Specification

## Purpose

Tenir le carnet des interventions d'un véhicule : opérations réalisées, pièces, main d'œuvre et prestataire.

## Requirements

### Requirement: Contenu d'une intervention

Une intervention SHALL porter une date, un km affiché, un prestataire, des notes, un montant de main d'œuvre, des opérations et des factures. Chaque opération a un type du catalogue, un détail facultatif et des lignes de pièces.

#### Scenario: Intervention à plusieurs opérations

- **WHEN** un utilisateur saisit une vidange et un remplacement de plaquettes le même jour
- **THEN** une seule intervention porte les deux opérations

### Requirement: Lignes de pièces

Une ligne de pièce SHALL désigner une pièce de la banque ou un libellé libre (l'un des deux est obligatoire), avec une quantité et le montant payé pour la ligne.

#### Scenario: Ligne sans désignation

- **WHEN** une ligne n'a ni pièce de la banque ni libellé
- **THEN** elle est refusée

### Requirement: Saisie du prestataire

Le prestataire SHALL être saisi librement, avec suggestion des prestataires déjà utilisés et « Moi-même » proposé.

#### Scenario: Prestataire déjà utilisé

- **WHEN** un utilisateur commence à saisir le prestataire
- **THEN** les prestataires déjà utilisés et « Moi-même » sont suggérés

### Requirement: Total calculé en direct

Le formulaire d'intervention SHALL afficher le total calculé en direct pendant la saisie.

#### Scenario: Ajout d'une ligne

- **WHEN** un utilisateur modifie un montant de pièce ou la main d'œuvre
- **THEN** le total se met à jour sans enregistrer

### Requirement: Accès à la saisie

La saisie d'une intervention SHALL être accessible en un geste depuis le tableau de bord et la fiche d'un véhicule non archivé.

#### Scenario: Véhicule archivé

- **WHEN** un utilisateur ouvre la fiche d'un véhicule archivé
- **THEN** la saisie d'une intervention n'est pas proposée

### Requirement: Modification et suppression

L'utilisateur SHALL pouvoir modifier une intervention et la supprimer après confirmation. La suppression retire ses opérations, ses lignes de pièces et ses fichiers.

#### Scenario: Suppression confirmée

- **WHEN** un utilisateur confirme la suppression d'une intervention
- **THEN** ses opérations, ses lignes et ses fichiers sur disque sont supprimés

### Requirement: Carnet

Le carnet d'un véhicule SHALL lister les interventions de la plus récente à la plus ancienne, avec date, km, prestataire, opérations, montant total et indicateur de facture jointe.

#### Scenario: Intervention avec facture

- **WHEN** une intervention du carnet a une facture jointe
- **THEN** un indicateur le signale

### Requirement: Contre-visite saisissable

La contre-visite CT SHALL pouvoir être saisie comme opération d'une intervention, afin de tracer son coût.

#### Scenario: Saisie d'une contre-visite

- **WHEN** un utilisateur ajoute une opération « Contre-visite CT » à une intervention
- **THEN** elle est enregistrée avec ses coûts et l'échéance du contrôle technique ne change pas
