# Internationalization

This guide describes how the frontend and FastAPI backend share the user's language preference. The frontend keeps its existing lightweight dictionary; it does not require a separate i18n framework.

## Frontend

The shared runtime in `shared/ui-runtime.ts` supports `zh-CN` and `en-US`. It persists the selected locale and synchronizes preferences between the Vue host and Wujie child applications. English-hosted domains default to English only when the user has not already saved a preference.

Static interface text and supported attributes such as `placeholder`, `title`, and `aria-label` are translated through the shared dictionary. Add stable UI copy to `translations`. Do not add user records, seed/demo values, AI answers, or knowledge-base content as dictionary entries. Mark user-controlled or generated content with `data-i18n-skip` when it is rendered in a translatable area.

API clients send the active locale in the `Accept-Language` header. This includes Axios clients and direct Fetch or XHR requests such as AI streaming and chunked uploads.

## Backend Contract

The backend uses `Accept-Language` to localize supported API prompts. Chinese remains the default when no supported English preference is present. JSON localization is restricted to the `msg`, `detail`, and `error` fields; ordinary `data` and `message` fields are not rewritten. AI-generated answers and knowledge-base excerpts are also kept as provided.

See the [backend internationalization notes](https://github.com/wjt162286793/fastapi_server/blob/master/docs/internationalization.md) for the message map, response middleware, and SSE behavior.

## Validation

Run these checks from each frontend application's directory:

```powershell
npm run typecheck
npm run build
```

Run the backend test suite from the FastAPI repository root:

```powershell
python -m pytest -q
```
