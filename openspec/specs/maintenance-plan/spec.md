# maintenance-plan Specification

## Purpose

Définir pour chaque véhicule la liste de ses opérations périodiques, initialisée depuis le plan type de son énergie puis ajustable.

## Requirements

### Requirement: Copie du plan type à la création

À la création d'un véhicule, les lignes du plan type de son énergie SHALL être copiées dans son plan d'entretien.

#### Scenario: Véhicule diesel

- **WHEN** un utilisateur crée un véhicule diesel
- **THEN** son plan contient une copie des lignes du plan type diesel

### Requirement: Pas de propagation des plans types

Une modification d'un plan type MUST NOT être propagée aux véhicules existants.

#### Scenario: Plan type modifié

- **WHEN** un admin change un intervalle d'un plan type
- **THEN** le plan des véhicules déjà créés ne change pas

### Requirement: Modification et suppression de lignes

L'utilisateur SHALL pouvoir, depuis l'écran Plan d'entretien, modifier les intervalles et la base de calcul d'une ligne, ou supprimer la ligne.

#### Scenario: Modification d'un intervalle

- **WHEN** un utilisateur change l'intervalle km d'une ligne
- **THEN** l'échéance est recalculée avec le nouvel intervalle

### Requirement: Ajout d'une ligne

L'utilisateur SHALL pouvoir ajouter une ligne à partir de n'importe quel type d'opération actif, sauf la contre-visite CT.

#### Scenario: Contre-visite

- **WHEN** un utilisateur ajoute une ligne à son plan
- **THEN** la contre-visite CT n'est pas proposée et son ajout est refusé

#### Scenario: Type désactivé

- **WHEN** un type d'opération est désactivé
- **THEN** il ne peut pas être ajouté à un plan

### Requirement: Une ligne par type d'opération

Le plan d'un véhicule SHALL porter au plus une ligne par type d'opération.

#### Scenario: Doublon

- **WHEN** un utilisateur ajoute un type d'opération déjà présent dans le plan
- **THEN** l'ajout est refusé

### Requirement: Base de calcul par défaut

La base de calcul d'une ligne SHALL valoir « inconnue » (`unknown`) par défaut, sauf pour le contrôle technique qui part de la première immatriculation (`since_registration`).

#### Scenario: Nouvelle ligne

- **WHEN** un utilisateur ajoute une ligne autre que le contrôle technique sans préciser la base
- **THEN** la base vaut `unknown`
