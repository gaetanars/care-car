# odometer Specification

## Purpose

Suivre le kilométrage d'un véhicule, y compris à travers les changements de compteur, et projeter son usage.

## Requirements

### Requirement: Saisie du kilométrage affiché

L'utilisateur SHALL toujours saisir le kilométrage affiché au compteur.

#### Scenario: Saisie après un changement de compteur

- **WHEN** un utilisateur saisit un relevé après un changement de compteur
- **THEN** il saisit la valeur lue sur le nouveau compteur

### Requirement: Kilométrage réel

Le kilométrage réel SHALL être le kilométrage affiché augmenté de la somme des décalages (`old_counter_km − new_counter_km`) des changements de compteur dont la date est antérieure ou égale à celle du point.

#### Scenario: Après un changement de compteur

- **WHEN** un compteur est remplacé à 120 000 km par un compteur à 0, puis qu'un relevé affiche 5 000 km
- **THEN** le kilométrage réel de ce relevé est 125 000 km

#### Scenario: Avant le changement

- **WHEN** un point est antérieur à tout changement de compteur
- **THEN** son kilométrage réel égale son kilométrage affiché

### Requirement: Calculs sur le kilométrage réel

Tous les calculs (échéances, projection, coût au km) MUST utiliser le kilométrage réel. L'interface affiche le kilométrage affiché, avec le réel en info-bulle quand ils diffèrent.

#### Scenario: Valeurs différentes

- **WHEN** le kilométrage réel d'un point diffère de l'affiché
- **THEN** l'affiché est montré et le réel est disponible en info-bulle

### Requirement: Points kilométriques et kilométrage actuel

Les points kilométriques SHALL réunir les relevés et les kilométrages des interventions. Le kilométrage actuel est le point le plus récent ; à date égale, celui de plus grand kilométrage réel.

#### Scenario: Deux points le même jour

- **WHEN** deux points portent la date la plus récente
- **THEN** le kilométrage actuel est le plus élevé des deux en réel

### Requirement: Projection kilométrique

Les km/jour SHALL être calculés comme la différence de km réel entre le dernier et le premier point de la fenêtre des 12 derniers mois, divisée par le nombre de jours qui les séparent. Les points postérieurs à aujourd'hui sont exclus.

#### Scenario: Deux points dans la fenêtre

- **WHEN** la fenêtre contient 10 000 km puis 13 000 km à 100 jours d'écart
- **THEN** la projection est de 30 km/jour

### Requirement: Projection indisponible

Il MUST NOT y avoir de projection si la fenêtre ne contient pas au moins 2 points séparés d'au moins 1 jour, ou si les km/jour sont inférieurs ou égaux à 0. Les échéances au kilométrage ne sont alors pas converties en date.

#### Scenario: Un seul point

- **WHEN** un seul point kilométrique tombe dans les 12 derniers mois
- **THEN** aucune projection n'est calculée

#### Scenario: Usage nul

- **WHEN** les points de la fenêtre portent le même kilométrage réel
- **THEN** aucune projection n'est calculée

### Requirement: Écran Relevés

L'écran Relevés SHALL lister les relevés et les changements de compteur d'un véhicule et permettre d'en ajouter et d'en supprimer. Ils ne sont pas modifiables.

#### Scenario: Correction d'un relevé

- **WHEN** un utilisateur veut corriger un relevé erroné
- **THEN** il le supprime et en saisit un nouveau

### Requirement: Saisie rapide d'un relevé

La saisie d'un relevé (date, par défaut aujourd'hui, et km) SHALL être accessible en un geste depuis le tableau de bord et la fiche d'un véhicule non archivé.

#### Scenario: Depuis le tableau de bord

- **WHEN** un utilisateur déclenche « + Relevé » sur la carte d'un véhicule
- **THEN** le formulaire s'ouvre avec la date du jour

### Requirement: Avertissement de kilométrage incohérent

Un kilométrage de relevé ou d'intervention incohérent avec les points voisins (km réel décroissant dans le temps) SHALL déclencher un avertissement à confirmer explicitement. La saisie MUST NOT être refusée pour ce motif.

#### Scenario: Km inférieur au point précédent

- **WHEN** un utilisateur saisit un km réel inférieur à celui d'un point antérieur
- **THEN** un avertissement s'affiche et la saisie n'est enregistrée qu'après confirmation
