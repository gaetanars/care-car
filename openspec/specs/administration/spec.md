# administration Specification

## Purpose

Permettre à l'admin de gérer les données partagées : liste blanche, catalogue des types d'opérations et plans types par énergie.

## Requirements

### Requirement: Écran Admin

L'écran Admin SHALL donner accès à la liste blanche, au catalogue des types d'opérations et aux plans types par énergie, et être réservé au rôle admin.

#### Scenario: Ouverture par un admin

- **WHEN** un admin ouvre l'écran Admin
- **THEN** il voit la liste blanche, le catalogue et les plans types

### Requirement: Gestion de la liste blanche

L'admin SHALL pouvoir ajouter un email à la liste blanche, en retirer un et changer le rôle d'un utilisateur.

#### Scenario: Ajout d'un email

- **WHEN** un admin ajoute un email à la liste blanche
- **THEN** la personne correspondante peut se connecter avec Google

### Requirement: Catalogue des types d'opérations

L'admin SHALL gérer le catalogue des types d'opérations. Chaque type a un nom unique, une catégorie (Entretien, Réparation ou Réglementaire) et un état actif ou désactivé.

#### Scenario: Nom déjà pris

- **WHEN** un admin crée un type avec le nom d'un type existant
- **THEN** la création est refusée

### Requirement: Suppression d'un type d'opération

Un type d'opération utilisé MUST NOT être supprimé : il peut seulement être désactivé.

#### Scenario: Type utilisé

- **WHEN** un admin tente de supprimer un type d'opération utilisé
- **THEN** la suppression est refusée et la désactivation reste possible

### Requirement: Types à code verrouillés

Les types à code (contrôle technique `controle_technique`, contre-visite `contre_visite_ct`) MUST garder leur catégorie et ne peuvent être ni désactivés ni supprimés. Seul leur nom est modifiable.

#### Scenario: Désactivation du contrôle technique

- **WHEN** un admin tente de désactiver ou de supprimer le type Contrôle technique
- **THEN** l'action est refusée

#### Scenario: Renommage

- **WHEN** un admin renomme un type à code
- **THEN** le nouveau nom est enregistré et le type garde son code et sa catégorie

### Requirement: Plans types par énergie

L'admin SHALL gérer un plan type par énergie (essence, diesel, hybride, électrique), composé de lignes associant un type d'opération à un intervalle en km, en mois, ou les deux.

#### Scenario: Ligne sans intervalle

- **WHEN** un admin enregistre une ligne de plan type sans intervalle km ni mois
- **THEN** l'enregistrement est refusé

### Requirement: Une ligne par type d'opération

Un plan type SHALL porter au plus une ligne par type d'opération.

#### Scenario: Doublon

- **WHEN** un admin ajoute à un plan type un type d'opération qui y figure déjà
- **THEN** l'ajout est refusé

### Requirement: Contrôle technique dans les plans types

Chaque plan type SHALL contenir le contrôle technique (24 mois), et cette ligne MUST NOT être modifiable ni supprimable.

#### Scenario: Suppression de la ligne du contrôle technique

- **WHEN** un admin tente de modifier ou de supprimer la ligne du contrôle technique d'un plan type
- **THEN** l'action est refusée

### Requirement: Contre-visite exclue des plans types

La contre-visite CT MUST NOT pouvoir être ajoutée à un plan type.

#### Scenario: Ajout de la contre-visite

- **WHEN** un admin tente d'ajouter la contre-visite CT à un plan type
- **THEN** l'ajout est refusé
