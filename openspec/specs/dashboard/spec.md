# dashboard Specification

## Purpose

Donner d'un coup d'œil l'état des véhicules actifs et des échéances à venir. Référence en temps réel pour les alertes.

## Requirements

### Requirement: Cartes des véhicules actifs

Le tableau de bord SHALL afficher une carte par véhicule actif de l'utilisateur, avec immatriculation, km actuel et nombre d'échéances « En retard » et « À prévoir ».

#### Scenario: Véhicule archivé

- **WHEN** un véhicule est archivé
- **THEN** il n'a pas de carte

### Requirement: Liste globale des échéances

Le tableau de bord SHALL lister les échéances de tous les véhicules actifs, triées par date effective, sans les échéances « À renseigner ». Les échéances sans date effective viennent en fin de liste.

#### Scenario: Échéance sans date

- **WHEN** une échéance n'a qu'un seuil km et aucune projection
- **THEN** elle figure après les échéances datées

#### Scenario: À renseigner

- **WHEN** une échéance est « À renseigner »
- **THEN** elle ne figure pas dans la liste
