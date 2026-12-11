---
paths:
  - "src/server/auth/**"
  - "src/app/api/**"
  - "src/app/calendar/**"
  - "src/server/services/**"
---

# Auth et sécurité (spec access-control)

- Better Auth, provider Google, sessions en base. Doc : `https://www.better-auth.com/llms.txt` (WebFetch) avant de toucher la config.
- `user.allowed` vérifié à chaque requête, pas seulement à la connexion. Le retrait d'un utilisateur supprime ses sessions.
- Session 30 jours glissants.
- Jeton iCal : ≥ 256 bits d'aléa, stocké haché, comparé en temps constant, régénérable (spec ical-feed).
- Fichiers : PDF uniquement, type vérifié par magic bytes, 10 Mo max par envoi, servis uniquement après contrôle du propriétaire, jamais en statique (spec invoices).
- Validation serveur de toute entrée (types, bornes, tailles) avec `zod`.
- Aucun secret dans le dépôt : variables d'environnement uniquement.
- Jeton MCP (spec mcp-server) : audience = `${APP_URL}/api/mcp`, scope `carecar:read` ; `sub` = propriétaire, jamais un argument d'outil ; aucun passthrough du jeton ; `user.allowed` revérifié à chaque appel ; outils en lecture seule ; page de consentement : nom du client en texte seul, jamais son `logo_uri`.
