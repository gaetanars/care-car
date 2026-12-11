---
paths:
  - "src/domain/**"
---

# Moteur de règles (specs odometer, due-dates, maintenance-plan, costs)

- Module pur : ni base, ni HTTP, ni framework. ESLint l'impose (imports interdits, `new Date()` et `Date.now()` interdits).
- `today` (`YYYY-MM-DD`) est toujours un paramètre injecté.
- Tous les calculs utilisent le km **réel** (spec odometer), jamais le km affiché.
- Seuils 28 jours / 1 000 km : constantes de `constants.ts`, jamais en dur ailleurs (spec due-dates).
- Une règle métier nouvelle se code ici, avec ses tests, avant tout usage ailleurs.
- Couverture branches 100 % exigée (`pnpm test`). Cas de test obligatoires : changement de compteur, absence de projection (spec odometer), contrôle technique 48 puis 24 mois (spec due-dates), contre-visite sans effet sur l'échéance, véhicule sans base de calcul.
- Montants en centimes entiers, dates ISO texte.
