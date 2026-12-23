# AnyRent

[![CI](https://github.com/mirendex/anyrent/actions/workflows/ci.yml/badge.svg)](https://github.com/mirendex/anyrent/actions/workflows/ci.yml)

A peer-to-peer rental marketplace: people list things they own (tools, cameras, tents) and rent them to others by the day.

This is a portfolio version without terms of use, a privacy policy and other legal texts, so it is not ready to run as a real service.

- **Listings**: up to 20 photos with drag-and-drop sorting, weekly and monthly prices, a calendar of blocked dates.
- **Search**: full-text search that handles word forms and typos, filters by city, category, price and free dates.
- **Bookings**: request, approval, cancellation, return. Once approved, both sides can download a PDF rental agreement.
- **Chat** in real time over WebSocket, with photos, PDF files and read receipts.
- **Notifications** in the app and as browser push messages, even when the site is closed.
- **Blind reviews**: both reviews appear at the same time, or 14 days after the rental.
- **Accounts** by phone number, with confirmation codes from Telegram Gateway or SMS (Twilio).
- **SEO for a single-page app**: Django puts meta tags, JSON-LD and the first data of the page into `index.html`.

## Screenshots

The data is from `seed_demo`, the pictures of the items are [generated](backend/core/data/demo_images/README.md).

![Catalog with filters](docs/screenshots/catalog.webp)

| | |
|---|---|
| ![A listing with the rental calendar](docs/screenshots/listing.webp) | ![Bookings with two requests](docs/screenshots/bookings.webp) |
| The price for the chosen dates | Requests waiting for the owner |

<p align="center">
  <img src="docs/screenshots/phone-catalog.webp" width="300" alt="Catalog on a phone">
  &nbsp;&nbsp;&nbsp;
  <img src="docs/screenshots/phone-chat.webp" width="300" alt="Chat on a phone">
</p>

## Stack

| | |
|---|---|
| Backend | Python 3.12, Django 6, Django REST Framework, Channels, PostgreSQL 16, Redis 7 |
| Frontend | React 19, TypeScript, Vite, TanStack Query, Zustand, Tailwind CSS, PWA |
| Deployment | Docker Compose, nginx |

## Run it

You need Docker.

```sh
cp .env.example .env
docker compose up -d --build
docker compose exec backend python manage.py seed_demo   # optional demo data
```

Open http://localhost:8080. Sign in as `12125550101` (Ben) or `12125550102` (Anna) to see both sides of a booking. The admin panel (http://localhost:8080/admin/) opens with `12125550100`. The password of all demo accounts is `demo-password`.

With `DEBUG=True` confirmation codes are not sent, they are printed to the log: `docker compose logs backend`.

## Development

Backend: Python 3.12 and PostgreSQL. Redis is optional when `DEBUG=True`.

```sh
cd backend
python -m venv .venv && . .venv/bin/activate
pip install -r requirements-dev.txt
cat > .env <<EOF
SECRET_KEY=local-development-key-0123456789
DEBUG=True
DATABASE_URL=postgres://user:password@localhost:5432/anyrent
NUM_PROXIES=0
EOF
python manage.py migrate
python manage.py seed_demo
python manage.py runserver
```

WeasyPrint, which makes the PDF, needs Pango: see the [installation guide](https://doc.courtbouillon.org/weasyprint/stable/first_steps.html).

Frontend: Node.js 22.22 or newer. The site opens on http://localhost:5173, API requests are proxied to port 8000.

```sh
cd frontend
npm install
npm run dev
```

Checks:

```sh
cd backend  && ruff check . && python manage.py test --settings=config.test_settings
cd frontend && npm run lint && npm test && npm run build
```

The backend tests need a database user that may create databases and the `pg_trgm` extension.

GitHub Actions runs the same checks on every push to `main` and also starts the whole application in Docker.

## How it is organized

```
backend/
  config/         settings, URLs, ASGI entry point
  users/          accounts, confirmation codes, sessions, profiles
  items/          listings, photos, categories, search
  bookings/       rental life cycle, PDF agreement
  messaging/      chats: REST API and WebSocket
  notifications/  saved notifications and their live delivery
  webpush/        browser push subscriptions
  reviews/  wishlist/  faq/
  seo/            HTML of the pages: meta tags, JSON-LD, sitemap
  core/           cities, shared helpers, demo data
frontend/src/
  pages/          one component per route, loaded on demand
  components/     grouped by feature, general ones are in ui/
  hooks/          server data (TanStack Query) and browser APIs
  stores/         client state (Zustand)
  lib/            HTTP client, session, WebSocket, error texts
deploy/nginx/     configuration of the web server
docs/screenshots/ pictures for this file
```

Some decisions worth knowing:

- Business rules live in `services.py` of each app. Views only parse the request and call them.
- The refresh token is in an HttpOnly cookie, the access token only in memory. Refresh tokens rotate and are revoked when the password changes.
- A longer rental never costs less than a shorter one: with a weekly discount, six days cost at most as much as a week.
- Bookings of one listing are created under a row lock, so two people cannot get the same dates.
- A chat message carries an id made by the client. If the socket does not confirm it, the client repeats it over HTTP, and the server does not save it twice.
- Files of private chats are not public: the API gives the participants a signed link, and nginx sends the file only after Django has checked it.
- `frontend/src/router.tsx` and `backend/seo/urls.py` list the same pages. A page that is only in the first one returns 404.

## Known limitations

- Chats, bookings and reviews are loaded without pagination.
- A rental day starts at the same moment in all cities, `TIME_ZONE` in `.env` decides when.
- Prices are whole US dollars. The currency is set in `backend/core/text.py` and `frontend/src/utils/rentalPrice.ts`.
- Payments are out of scope: the owner and the renter settle directly.

## Deployment

1. Copy `.env.example` to `.env` and set `DEBUG=False`, random `SECRET_KEY` and `POSTGRES_PASSWORD` (`openssl rand -hex 32`), `DOMAIN`, `ALLOWED_HOSTS`, `SITE_URL=https://<domain>`, `HTTP_PORT=80` and the keys of the services you use.
2. Get a certificate with certbot on the host: `certbot certonly --standalone -d <domain>`. Later renew it with `certbot renew --webroot -w /var/www/certbot` and restart the `web` container.
3. Start everything and create an administrator, the login is a phone number:

   ```sh
   docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build
   docker compose exec backend python manage.py load_cities
   docker compose exec backend python manage.py createsuperuser
   ```

4. Add categories and subcategories in the admin, a listing needs a category.
5. The support chat is off until you set it up: put the id of a staff user into `SUPPORT_USER_ID` and start the containers again.
