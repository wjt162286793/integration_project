FROM bt-integration-web:assets-v3
COPY aisystem/dist/ /srv/sites/aisystem/
RUN nginx -t
