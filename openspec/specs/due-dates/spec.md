# due-dates Specification

## Purpose

Calculer, à la demande, l'échéance et le statut de chaque ligne du plan d'entretien, dont le cas du contrôle technique.

## Requirements

### Requirement: Périmètre et dernière réalisation

Une échéance SHALL être calculée pour chaque ligne du plan d'un véhicule non archivé. La dernière réalisation est la dernière opération de l'historique de même type, avec sa date et son km réel ; à date égale, le km réel le plus élevé.

#### Scenario: Véhicule archivé

- **WHEN** un véhicule est archivé
- **THEN** ses lignes de plan n'ont ni échéance ni statut

### Requirement: Base de calcul

La base de calcul SHALL être la dernière réalisation ; à défaut, si la ligne est `since_registration`, la date de première immatriculation et 0 km ; à défaut il n'y a pas de base.

#### Scenario: Jamais réalisée, depuis l'immatriculation

- **WHEN** une ligne `since_registration` n'a aucune réalisation
- **THEN** ses échéances partent de la première immatriculation et de 0 km

#### Scenario: Jamais réalisée, base inconnue

- **WHEN** une ligne `unknown` n'a aucune réalisation
- **THEN** aucune échéance n'est calculée

### Requirement: Échéances km et date

L'échéance km SHALL être le km de base plus l'intervalle km, et l'échéance date la date de base plus l'intervalle en mois, chacune seulement si l'intervalle est défini.

#### Scenario: Intervalle en km seul

- **WHEN** une ligne n'a qu'un intervalle km
- **THEN** elle a une échéance km et pas d'échéance date

### Requirement: Ajout de mois en fin de mois

Quand le jour n'existe pas dans le mois cible, l'ajout de mois SHALL retenir le dernier jour de ce mois.

#### Scenario: 31 janvier plus un mois

- **WHEN** on ajoute 1 mois au 31 janvier
- **THEN** l'échéance est le 28 février, ou le 29 les années bissextiles

### Requirement: Date projetée de l'échéance km

Si une projection existe, la date projetée SHALL être aujourd'hui plus `floor((échéance km − km actuel) / km par jour)` jours, sans borne.

#### Scenario: Échéance km déjà dépassée

- **WHEN** le km actuel dépasse l'échéance km
- **THEN** la date projetée est dans le passé

### Requirement: Date d'échéance effective

La date d'échéance effective SHALL être la plus proche entre l'échéance date et la date projetée : le premier des deux seuils atteint.

#### Scenario: Projection plus proche

- **WHEN** la date projetée précède l'échéance date
- **THEN** la date effective est la date projetée

### Requirement: Statuts

Le statut SHALL être évalué dans cet ordre : « À renseigner » sans base de calcul ; « En retard » si aujourd'hui dépasse l'échéance date ou si le km actuel atteint l'échéance km ; « À prévoir » si l'échéance date est dans 28 jours au plus ou le km actuel à 1 000 km au plus de l'échéance km ; sinon « OK ».

#### Scenario: Échéance dans 28 jours

- **WHEN** l'échéance date est exactement dans 28 jours
- **THEN** le statut est « À prévoir »

#### Scenario: Jour de l'échéance

- **WHEN** l'échéance date est aujourd'hui et le seuil km n'est pas atteint
- **THEN** le statut est « À prévoir », pas « En retard »

#### Scenario: Km atteint

- **WHEN** le km actuel égale l'échéance km
- **THEN** le statut est « En retard »

### Requirement: Seuils constants

Les seuils de 28 jours et de 1 000 km SHALL être des constantes de l'application, non configurables.

#### Scenario: Aucun réglage

- **WHEN** un utilisateur ou un admin consulte les réglages
- **THEN** aucun ne permet de changer ces seuils

### Requirement: Contrôle technique périodique

Le type « Contrôle technique » (`controle_technique`, catégorie Réglementaire), identifié par son code et jamais par son nom, SHALL avoir une périodicité de 24 mois à partir de la date de la dernière visite, même faite en avance.

#### Scenario: Visite anticipée

- **WHEN** un contrôle technique est réalisé avant son échéance
- **THEN** l'échéance suivante est la date de cette visite plus 24 mois

### Requirement: Premier contrôle technique

En l'absence de contrôle technique réalisé, son échéance date SHALL être la date de première immatriculation plus 48 mois.

#### Scenario: Véhicule neuf

- **WHEN** un véhicule immatriculé le 2024-03-15 n'a aucun contrôle technique
- **THEN** l'échéance est le 2028-03-15

### Requirement: Contre-visite sans effet

La « Contre-visite CT » (`contre_visite_ct`) MUST NOT avoir d'effet sur l'échéance du contrôle technique : seule la visite initiale compte.

#### Scenario: Contre-visite saisie

- **WHEN** une contre-visite est enregistrée après un contrôle technique
- **THEN** l'échéance reste calculée depuis la visite initiale
