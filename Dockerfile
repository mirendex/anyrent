# Two images from one build: `backend` (Django) and `web` (nginx with the built frontend).
# Django needs the built index.html too: it adds the SEO tags to it.

FROM node:22-alpine AS frontend-build
WORKDIR /app
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend ./
ARG VITE_SUPPORT_EMAIL
RUN npm run build


FROM python:3.12-slim-bookworm AS backend
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
# Libraries and fonts for WeasyPrint, which makes the PDF of the rental agreement.
RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        libpango-1.0-0 libpangoft2-1.0-0 libharfbuzz-subset0 fonts-dejavu-core fonts-liberation \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY backend/requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt
COPY backend ./
COPY --from=frontend-build /app/dist ./frontend_build
# The settings require these variables, but the command does not use them.
RUN SECRET_KEY=build REDIS_URL=redis://build DATABASE_URL=postgres://build python manage.py collectstatic --noinput
RUN useradd --create-home app && mkdir media && chown app media
USER app
EXPOSE 8000
CMD ["sh", "-c", "python manage.py migrate --noinput && exec daphne -b 0.0.0.0 -p 8000 config.asgi:application"]


FROM nginx:stable-alpine AS web
COPY deploy/nginx/proxy_headers.inc deploy/nginx/security_headers.inc deploy/nginx/csp.inc /etc/nginx/
# The entrypoint of the image replaces ${DOMAIN} and ${ADMIN_PATH} in templates.
COPY deploy/nginx/http.conf /etc/nginx/conf.d/00-http.conf
COPY deploy/nginx/site.inc.template deploy/nginx/default.conf.template /etc/nginx/templates/
COPY --from=frontend-build /app/dist /srv/frontend
