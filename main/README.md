# Integration Workspace

Vue 3 host application for the Wujie micro-frontend workspace. The host runs on port `9000`; the exchange, DevOps, big data, and AI sub-applications run on ports `9001` through `9004`.

## Development

Install dependencies in each application directory, then start the host and the sub-applications in separate terminals:

```powershell
npm run dev
```

Run the command from `main`, `exchange`, `admin`, `bigdata`, or `aisystem`. Configure each application's `.env.development` to point `VITE_API_URL` at the FastAPI server (default: `http://localhost:8051`). Production bundles can be generated with `npm run build` in each directory.

## Authentication

The host, exchange, big data, and AI login screens use the FastAPI `/auth/login` and `/auth/register` endpoints. A successful sign-in stores one shared JWT under `intergration_token`; Wujie passes the token operations to child applications through the host bridge. Standalone applications use the same API and token key. Requests send `Authorization: Bearer <token>`, including AI SSE and big-file upload requests.

New accounts require a 12-character minimum password and receive access to `main`, `exchange`, `bigdata`, and `aisystem`. DevOps intentionally has no self-service registration. Its login and protected routes require the `devops` permission to be granted separately by an administrator.

See `integration_server_fastapi/README.md` for JWT key configuration, account migration, and backend setup.
