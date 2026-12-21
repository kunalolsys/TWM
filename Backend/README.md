# HIMAIRA ERP — Backend v7 (External Universal Mediator Client)

No mediator code is embedded inside this backend. Every CRUD & query API calls the standalone **Universal API Query Mediator Service** (`QUERY_MEDIATOR_URL`, verified via `QUERY_MEDIATOR_TARGET` & `QUERY_MEDIATOR_VERIFY_ENV`).

## Run
1. Start `himaira-query-mediator-service-v2` on port 4000.
2. Configure `.env` in this backend (`QUERY_MEDIATOR_URL=http://localhost:4000/mediate`, `QUERY_MEDIATOR_TARGET=mongodb`).
3. `npm install && npm run seed && npm run dev`
