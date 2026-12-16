# Build from integration_project with the complete exchange/dist produced by Vite.
FROM bt-integration-web:perf-v2
COPY exchange/dist/ /srv/sites/exchange/
RUN set -eu; cd /srv/sites/exchange/assets; \
    refs="$(grep -hoE '[[:alnum:]_-]+\.png' ./*.js ./*.css | sort -u)"; \
    for file in $refs; do test -s "$file" || { echo "Missing asset: $file"; exit 1; }; done; \
    nginx -t
