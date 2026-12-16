ARG ASSETS=source
FROM node:22-alpine AS source
WORKDIR /build
COPY main/package*.json main/
COPY exchange/package*.json exchange/
COPY admin/package*.json admin/
COPY bigdata/package*.json bigdata/
COPY aisystem/package*.json aisystem/
RUN --mount=type=cache,target=/root/.npm \
    set -eu; for app in main exchange admin bigdata aisystem; do \
      npm --prefix "$app" ci --replace-registry-host=always --no-fund --no-audit; \
    done
COPY . .
RUN set -eu; for app in main exchange admin bigdata aisystem; do npm --prefix "$app" run build; done \
    && node shared/verify-build.mjs

FROM scratch AS local
COPY main/dist /build/main/dist
COPY exchange/dist /build/exchange/dist
COPY admin/dist /build/admin/dist
COPY bigdata/dist /build/bigdata/dist
COPY aisystem/dist /build/aisystem/dist

FROM ${ASSETS} AS assets
FROM nginx:alpine
COPY docker/default.conf /etc/nginx/conf.d/default.conf
COPY --from=assets /build/main/dist/ /srv/sites/main/
COPY --from=assets /build/exchange/dist/ /srv/sites/exchange/
COPY --from=assets /build/admin/dist/ /srv/sites/admin/
COPY --from=assets /build/bigdata/dist/ /srv/sites/bigdata/
COPY --from=assets /build/aisystem/dist/ /srv/sites/aisystem/
ARG BASE_PORT=9100
ARG REVISION=local
RUN sed -i "s/<html /<html data-app-base=\"${BASE_PORT}\" /" /srv/sites/main/index.html \
    && rm -f /srv/sites/main/index.html.gz /srv/sites/main/index.html.br \
    && for site in /srv/sites/*; do printf '{"web":"%s"}\n' "$REVISION" > "$site/release.json"; done \
    && nginx -t
EXPOSE 9100 9101 9102 9103 9104
