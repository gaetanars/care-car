# analytics Specification

## Purpose

Analyser la fréquence et les coûts d'entretien, pour un véhicule ou l'ensemble des véhicules d'un utilisateur.

## Requirements

### Requirement: Vue globale et vue par véhicule

L'analytique SHALL exister en vue globale, filtrable par véhicule, et en onglet d'un véhicule avec le même contenu et le véhicule figé. Les véhicules archivés sont inclus.

#### Scenario: Onglet d'un véhicule

- **WHEN** un utilisateur ouvre l'analyse depuis un véhicule
- **THEN** les indicateurs ne portent que sur ce véhicule

### Requirement: Filtres

Les filtres SHALL être le véhicule, la période (année ou plage de dates) et la catégorie d'opération, portés par la query string (`vehicle`, `year`, `from`, `to`, `category`). `from`/`to` l'emportent sur `year`.

#### Scenario: Année et plage

- **WHEN** l'URL porte à la fois `year` et `from`
- **THEN** la plage de dates s'applique

### Requirement: Valeur de filtre invalide

Une valeur de filtre invalide SHALL être ignorée.

#### Scenario: Année non numérique

- **WHEN** l'URL porte `year=abc`
- **THEN** la page s'affiche sans filtre d'année

### Requirement: Coût total

L'analytique SHALL afficher les coûts pièces, main d'œuvre et total, par véhicule et par année.

#### Scenario: Deux années

- **WHEN** des interventions existent sur deux années
- **THEN** les coûts sont ventilés sur chacune

### Requirement: Coût par catégorie

Le coût par catégorie SHALL présenter les pièces par catégorie (Entretien, Réparation, Réglementaire) et la main d'œuvre sur une ligne séparée, non ventilée.

#### Scenario: Intervention avec MO

- **WHEN** une intervention a de la main d'œuvre
- **THEN** elle apparaît sur la ligne « Main d'œuvre » et dans aucune catégorie

### Requirement: Coût pièces par type d'opération

Le coût par type d'opération SHALL porter uniquement sur les pièces.

#### Scenario: Opération sans pièce

- **WHEN** une opération n'a que de la main d'œuvre sur son intervention
- **THEN** son coût par type est nul

### Requirement: Filtre par catégorie

Avec un filtre de catégorie, les coûts SHALL ne porter que sur les pièces de cette catégorie ; la main d'œuvre est masquée avec un rappel. La courbe kilométrique ne change pas.

#### Scenario: Catégorie Réparation

- **WHEN** un utilisateur filtre sur Réparation
- **THEN** la MO est masquée et un rappel l'explique

### Requirement: Kilomètres parcourus sur une période

Les km d'une période SHALL être la différence des km réels interpolés au jour à ses bornes, sans extrapoler au-delà du premier et du dernier point. Un résultat négatif vaut 0. En vue globale, les km des véhicules s'additionnent.

#### Scenario: Période débordant les points

- **WHEN** la période commence avant le premier point kilométrique
- **THEN** le calcul part du premier point

### Requirement: Coût au kilomètre

Le coût au km SHALL être (pièces + MO) divisé par les km réels parcourus sur la période, sans filtre de catégorie. Avec 0 km, il s'affiche « — ».

#### Scenario: Aucun kilomètre

- **WHEN** aucun kilomètre n'est parcouru sur la période
- **THEN** le coût au km affiche « — »

### Requirement: Fréquence

L'analytique SHALL afficher le nombre d'occurrences par type d'opération et par véhicule, et la chronologie des interventions.

#### Scenario: Deux vidanges

- **WHEN** un véhicule a deux vidanges sur la période
- **THEN** le type Vidange compte 2 occurrences

### Requirement: Kilométrage

L'analytique SHALL afficher la courbe des points kilométriques réels et les km par an.

#### Scenario: Changement de compteur

- **WHEN** un compteur a été remplacé
- **THEN** la courbe, en km réels, ne retombe pas
