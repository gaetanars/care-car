# costs Specification

## Purpose

Définir le calcul des coûts d'entretien et de réparation, utilisé par le carnet, l'export, l'analytique et le serveur MCP.

## Requirements

### Requirement: Coût d'une opération

Le coût d'une opération SHALL être la somme des montants de ses lignes de pièces, en centimes entiers TTC.

#### Scenario: Deux lignes

- **WHEN** une opération a des lignes de 12,50 € et 40,00 €
- **THEN** son coût est 52,50 €

### Requirement: Coût d'une intervention

Le coût d'une intervention SHALL être la somme des coûts de ses opérations augmentée de la main d'œuvre.

#### Scenario: Pièces et main d'œuvre

- **WHEN** les opérations totalisent 50 € et la MO 80 €
- **THEN** l'intervention coûte 130 €

### Requirement: Main d'œuvre non répartie

La main d'œuvre MUST NOT être répartie entre les opérations. Les analyses par type d'opération portent donc uniquement sur les pièces, et l'interface le rappelle.

#### Scenario: Analyse par type d'opération

- **WHEN** un utilisateur consulte un coût par type d'opération
- **THEN** seules les pièces sont comptées et un rappel l'indique
