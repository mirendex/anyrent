<h1 align="center">
  <img width="128" src="frontend/public/icons/icon.svg" alt="AnyRent">
</h1>

<p align="center">
  <b>A marketplace where people rent things from each other instead of buying them.</b><br>
  With search, a booking calendar, real-time chat, reviews and a PDF agreement.
</p>

<p align="center">
  <a href="https://github.com/mirendex/anyrent/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/mirendex/anyrent/actions/workflows/ci.yml/badge.svg"></a>
  <img alt="Python 3.12" src="https://img.shields.io/badge/Python-3.12-7a5fb0?logo=python&logoColor=white">
  <img alt="Django 6" src="https://img.shields.io/badge/Django-6-7a5fb0?logo=django&logoColor=white">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-7a5fb0?logo=react&logoColor=white">
  <img alt="TypeScript strict" src="https://img.shields.io/badge/TypeScript-strict-7a5fb0?logo=typescript&logoColor=white">
  <img alt="Docker Compose" src="https://img.shields.io/badge/Docker-Compose-7a5fb0?logo=docker&logoColor=white">
</p>

![The home page on a computer and a chat on a phone](docs/screenshots/hero.webp)

## What it does

<img align="right" width="450" src="docs/screenshots/catalog.webp" alt="Catalog with filters">

### Find an item

Full-text search handles word forms and typos. Filters narrow the list by city, category, price and free dates.

<br clear="all">

<img align="right" width="450" src="docs/screenshots/listing.webp" alt="A listing with the rental calendar and the total price">

### Choose the dates

The calendar shows which days are booked, requested or blocked by the owner. The total appears as soon as the dates are chosen.

A longer rental never costs less than a shorter one.

<br clear="all">

<img align="right" width="450" src="docs/screenshots/bookings.webp" alt="Two requests waiting for the owner">

### Agree on a booking

The owner approves or declines a request, and either side can cancel before the start date. After the approval both can download a PDF rental agreement.

When the rental is over, both sides leave a review. The two reviews appear at the same time, or 14 days after the rental, so nobody can answer a bad review with another one.

<br clear="all">

<img align="right" width="450" src="docs/screenshots/chat.webp" alt="Chat between a renter and an owner">

### Talk to each other

The chat works in real time, with photos, PDF files and read receipts.

Notifications come in the app and as browser push messages, even when the site is closed.

<br clear="all">

<img align="right" width="450" src="docs/screenshots/my-listings.webp" alt="Listings of an owner">

### Rent out your own things

A listing has up to 20 photos, sorted by dragging, with a daily, weekly and monthly price. The owner can block dates and hide the listing at any time.

<br clear="all">

### On a phone

The same app, with its own navigation and full-screen chats. It can be installed on the home screen.

<p align="center">
  <img width="30%" src="docs/screenshots/phone-home.webp" alt="Home page on a phone">
  &nbsp;
  <img width="30%" src="docs/screenshots/phone-listing.webp" alt="A listing on a phone">
  &nbsp;
  <img width="30%" src="docs/screenshots/phone-bookings.webp" alt="Bookings on a phone">
</p>

The screenshots show the demo data from `seed_demo`. The photos of the items are [generated](backend/core/data/demo_images/README.md).

## Under the hood

| Part | Built with |
|---|---|
| **Backend** | Python 3.12, Django 6, Django REST Framework, Channels, PostgreSQL 16, Redis 7 |
| **Frontend** | React 19, TypeScript, Vite, TanStack Query, Zustand, Tailwind CSS, PWA |
| **Deployment** | Docker Compose, nginx |
| **Checks** | GitHub Actions: Ruff, ESLint, 156 backend and 88 frontend tests, a full start in Docker |

### Decisions worth knowing

- **No double bookings.** Bookings of one listing are created under a row lock, so two people cannot get the same dates.
- **No lost or repeated messages.** A chat message carries an id made by the client. If the socket does not confirm it, the client repeats it over HTTP, and the server does not save it twice.
- **Private files stay private.** The API gives the participants of a chat a signed link, and nginx sends the file only after Django has checked it.
- **Sessions can be revoked.** The refresh token is in an HttpOnly cookie, the access token only in memory. Refresh tokens rotate and are revoked when the password changes.
- **Fair prices.** With a weekly discount, six days cost at most as much as a week.
- **Search engines see a full page.** Django puts meta tags, JSON-LD and the first data of the page into `index.html` of the single-page app.
- **Business rules have one place.** They live in `services.py` of each app. Views only parse the request and call them.

### How it is organized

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

A new page goes into both `frontend/src/router.tsx` and `backend/seo/urls.py`. A page that is only in the first one returns 404.

## Run it

You need Docker.

```sh
cp .env.example .env
docker compose up -d --build
docker compose exec backend python manage.py seed_demo   # optional demo data
```

Open http://localhost:8080. Sign in as `12125550101` (Ben) or `12125550102` (Anna) to see both sides of a booking. The admin panel (http://localhost:8080/admin/) opens with `12125550100`. The password of all demo accounts is `demo-password`.

With `DEBUG=True` confirmation codes are not sent, they are printed to the log: `docker compose logs backend`.

<details>
<summary><b>Development without Docker</b></summary>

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

</details>

<details>
<summary><b>Deployment to a server</b></summary>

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

</details>

## Known limitations

- This is a portfolio version without terms of use, a privacy policy and other legal texts, so it is not ready to run as a real service.
- Chats, bookings and reviews are loaded without pagination.
- A rental day starts at the same moment in all cities, `TIME_ZONE` in `.env` decides when.
- Prices are whole US dollars. The currency is set in `backend/core/text.py` and `frontend/src/utils/rentalPrice.ts`.
- Payments are out of scope: the owner and the renter settle directly.

## License

© 2026 mirendex. Feel free to read the code and run it locally. Please ask before using it in your own project.
