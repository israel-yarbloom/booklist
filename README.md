# Booklist

A booking management system for artist managers. It keeps track of artists, booked events and the dates each artist is unavailable, and shows everything on a dashboard with a calendar view.

Built as a full-stack side project: a **FastAPI** backend with **MySQL**, a **Next.js** frontend, and **Docker Compose** to run it all.

![Python](https://img.shields.io/badge/Python-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-8.0-4479A1?logo=mysql&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?logo=tailwindcss&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?logo=docker&logoColor=white)

## Features

- **Artists:** add, edit and remove artists with contact details, genre and bio
- **Events:** book events with date, time, venue, city and price, and move them through a status flow (pending, confirmed, rejected, cancelled)
- **Double-booking check:** an artist can't be booked twice for the same date and time
- **Unavailable dates:** block dates per artist and check availability
- **Authentication:** email and password sign-up with hashed passwords and JWT, plus optional Google sign-in
- **Dashboard:** artists, events and a calendar view

## Architecture

```
Next.js frontend (:3000)  ──►  FastAPI backend (:8001, /api/v1)  ──►  MySQL 8.0
```

The backend is organized in layers: **routers** (HTTP endpoints), **schemas** (Pydantic request and response models), **models** (SQLAlchemy tables) and **utils** (password hashing and JWT).

## Project structure

```
.
├── app/                    # FastAPI backend
│   ├── routers/            # artists, events, unavailable_dates, auth
│   ├── schemas/            # Pydantic models
│   ├── models/             # SQLAlchemy models
│   ├── utils/security.py   # bcrypt + JWT
│   ├── config.py
│   └── main.py
├── frontend/               # Next.js + TypeScript + Tailwind
│   ├── app/dashboard/      # artists, events, calendar pages
│   └── lib/                # API client and auth context
├── docker-compose.yml
└── .env.example
```

## Getting started

**Requirements:** Docker and Docker Compose.

```bash
cp .env.example .env          # then set your own values
docker compose up -d --build
```

| Service | URL |
|---|---|
| Frontend | http://localhost:3000 |
| API | http://localhost:8001/api/v1 |
| API docs (Swagger) | http://localhost:8001/docs |

## API overview

All endpoints are under `/api/v1`.

| Resource | Endpoints |
|---|---|
| Auth | `POST /auth/register`, `POST /auth/login`, `POST /auth/google`, `GET /auth/verify-token` |
| Artists | `GET/POST /artists`, `GET/PUT/DELETE /artists/{id}` |
| Events | `GET/POST /events`, `GET/PUT/DELETE /events/{id}`, `PATCH /events/{id}/status` |
| Unavailable dates | `POST /unavailable-dates`, `GET /unavailable-dates/artist/{id}`, `GET /unavailable-dates/check/{id}/{date}`, `DELETE /unavailable-dates/{id}` |

## Configuration

| Variable | Description |
|---|---|
| `MYSQL_ROOT_PASSWORD` | MySQL root password |
| `DB_PASSWORD` | Password for the application database user |
| `SECRET_KEY` | Key used to sign JWT tokens |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Optional, for Google sign-in |
| `NEXT_PUBLIC_API_URL` | API URL used by the frontend |

## Known limitations

- The artist and event endpoints don't require a logged-in user yet
- Creating an event doesn't check the artist's unavailable dates yet
