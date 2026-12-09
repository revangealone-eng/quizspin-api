# QuizSpin API

![check](https://github.com/revangealone-eng/quizspin-api/actions/workflows/check.yml/badge.svg)

Backend API for **QuizSpin**, a tournament quiz game for the SorSU Bulan Campus library.
CS 313 Software Engineering 1, A.Y. 2026-2027.

- Developer: Revan Gealone (revangealone-eng), BSCS 3-1
- Group and game concept: Group 7, a quiz game where players join with a six-digit code and answer timed questions for points.

This is my own build of my group's game concept. Every commit in this repository was made by me, with Git, on my own computer or in my own Codespace.

Live API: https://quizspin-api-revan.onrender.com/api/v1

API docs: https://quizspin-api-revan.onrender.com/api/v1/docs/

## Tech stack

| Layer | Tool |
|---|---|
| Runtime | Node.js 22 LTS or newer |
| Web framework | Express 5 |
| Database | PostgreSQL 16 or newer |
| ORM and migrations | Sequelize 6 with sequelize-cli |
| Security | bcryptjs, jsonwebtoken, helmet, cors |
| Testing | Jest and supertest |
| Documentation | OpenAPI 3 and Swagger UI |

## Setup

```
git clone https://github.com/revangealone-eng/quizspin-api.git
cd quizspin-api
npm install
```

Copy `.env.example` to `.env`, then put your own PostgreSQL password in `DB_PASSWORD` and your own secret in `JWT_SECRET`.

```
npm run db:create     (first time only)
npm run db:migrate
npm run db:seed
npm run db:check
npm run dev
```

## Environment variables

| Key | Example | Purpose |
|---|---|---|
| NODE_ENV | development | Which config block to use |
| PORT | 3001 | Port the API listens on (Render gives the final port) |
| DB_HOST | 127.0.0.1 | PostgreSQL host |
| DB_PORT | 5432 | PostgreSQL port |
| DB_NAME | quizspin | Database name: your game slug, with underscores |
| DB_USER | postgres | Database user |
| DB_PASSWORD | (your own) | Database password. Never commit this. |
| HUB_API_KEY | dev-hub-key | Key the Library Game Hub sends to read results |
| JWT_SECRET | (64 random characters) | Secret that signs login tokens. Never commit this. |
| JWT_EXPIRES_IN | 1h | How long a token lasts |
| CORS_ORIGINS | http://localhost:5173 | Browser origins allowed to read answers, separated by commas |
| DATABASE_URL | (given by Render) | One connection address on the server; when set, the five DB_ keys are not needed |
| DB_SSL | false | Set to true to connect with SSL |
| ADMIN_SCHOOL_ID | 2026-0001 | School ID of the first admin, created at start-up |
| ADMIN_PASSWORD | (12+ characters) | Password of the first admin. Never commit this. |

## Endpoints (Hub Contract v1.3)

Base URL: `http://localhost:3001/api/v1`

Log in with `POST /auth/login` and send the token as `Authorization: Bearer <token>`. The token lasts 1 hour.

| Method | Path | Who may call it | Purpose | Success |
|---|---|---|---|---|
| GET | /health | Anyone | Is the API up and can it reach the database? | 200 (503 when the database is down) |
| GET | /game-info | Anyone | Slug, name, group, developer, description, player limits, version | 200 |
| GET | /results | The Library Game Hub (`X-Hub-Key` header) | Finished games, every player, and the top 3. Optional `?since=` | 200 (401 without the key) |
| POST | /auth/register | Anyone | Create an account (always a PLAYER) | 201 |
| POST | /auth/login | Anyone | Log in and get a token | 200 |
| GET | /auth/me | Any account | Read your own account | 200 |
| GET | /users | An admin | List accounts | 200 |
| PATCH | /users/{id}/role | An admin | Change an account's role | 200 |
| GET | /question-sets | A host | List your own sets (paging, `?q=`, sorting) | 200 |
| POST | /question-sets | A host | Create a question set; the owner is the caller | 201 |
| GET | /question-sets/{id} | The host who owns it | Read one set (`?include=questions`) | 200 |
| PATCH | /question-sets/{id} | The host who owns it | Change the title or description | 200 |
| DELETE | /question-sets/{id} | The host who owns it | Delete a set that no game used | 204 |
| PUT | /question-sets/{id}/cover | The host who owns it | Upload a cover picture (PNG or JPEG, up to 1 MB) | 200 |
| GET, POST | /question-sets/{id}/questions | The host who owns it | List or add questions | 200, 201 |
| PATCH, DELETE | /question-sets/{id}/questions/{questionId} | The host who owns it | Edit or remove a question | 200, 204 |
| POST | /sessions | The host who owns the set | Start a game; the server makes the six-digit code | 201 |
| GET | /sessions/{code} | Anyone | Read one game by its code | 200 |
| PATCH | /sessions/{code} | The host of that game | Change the status or move to the next question | 200 |
| POST | /sessions/{code}/players | Any account | Join a game, or rejoin it and get the same seat | 201 (new seat), 200 (rejoin) |
| GET | /sessions/{code}/players | Anyone | List nicknames and scores | 200 |
| GET | /sessions/{code}/question | A seated player | Read the current question (never the correct answer) | 200 |
| POST | /sessions/{code}/answers | A seated player | Answer the current question | 201 |
| GET | /sessions/{code}/leaderboard | Anyone | Ranked players (`?limit=`) | 200 |

The full details of every operation are in the [API reference](docs/api-reference.md) and in Swagger UI at `/docs/`.

## What "completed" means in my game

A player completed the game if they answered every question in the question set.

## Scoring

Each question has 20 seconds. The server measures the time, never the client.
A correct answer scores `round(points x (1 - elapsed / (2 x 20 s)))`, where `points` is the question's own value.
A correct answer at 0 s earns full points, one at 20 s earns half, and a wrong or late answer earns 0.
A late answer is still saved, so it counts toward completing the game.
Equal scores share a rank (1, 2, 2, 4). A player has completed the game when they answered every question.

## Tables

| Table | Purpose |
|---|---|
| users | Accounts for hosts, players and admins (school_id, full_name, email, password_hash, role) |
| question_sets | Quiz sets owned by a host, with an optional cover picture |
| questions | Questions in a set, with four choices and the correct one |
| game_sessions | Games with a join code, a status (waiting, active, completed) and the current question |
| players | A user's seat in a game, with a nickname and score (one seat per account per game) |
| answers | The choice a player submitted, whether it was correct and the points awarded |

## Database scripts

| Command | What it does |
|---|---|
| npm run db:migrate | Runs migrations that have not run yet |
| npm run db:migrate:status | Lists every migration as up or down |
| npm run db:seed | Loads the seed data |
| npm run db:check | Counts the rows in every table |
| npm run db:reset | Empties the database, rebuilds every table and reloads the seed data |
| npm run docs:dictionary | Regenerates the data dictionary |
| npm run docs:api | Regenerates the API reference from openapi.yaml |
| npm run check | Runs the same automatic check that GitHub runs after every push |

## Demo accounts

Every demo account uses the password `Password123!`. They exist only on your own computer.

| School ID | Role |
|---|---|
| 2099-0001 | HOST |
| 2099-0002 to 2099-0006 | PLAYER |
| 2099-0008 | ADMIN |

## How to run the tests

Run `npm test` for all tests, or `npm run test:coverage` for all tests and a coverage report.

The tests use their own database, `<DB_NAME>_test`, rebuilt from the migrations and seed data on every run, so your own data is never touched. Unit tests (`tests/unit`) replace the repositories with fakes. HTTP tests (`tests/api`) send real requests through every layer with supertest.

## Documentation

- [Technical specification](docs/technical-spec.md)
- [User guide](docs/user-guide.md)
- [SE2 handoff](docs/se2-handoff.md)
- [Data dictionary](docs/data-dictionary.md)
- [API reference](docs/api-reference.md)
- [Diagrams](docs/diagrams/)
- [Development journey](docs/development-journey.md)
- [Changelog](CHANGELOG.md)

## Deploying to Render

1. Push the repository to GitHub.
2. On render.com, sign in with GitHub, choose New, then Blueprint, and pick this repository. Render reads `render.yaml`.
3. Type the four secret values: `HUB_API_KEY` (a long random key), `CORS_ORIGINS`, `ADMIN_SCHOOL_ID` and `ADMIN_PASSWORD` (12 or more characters). `JWT_SECRET` is generated by Render.
4. Click Apply and watch the logs. The start command is `npm run start:render`: it runs the migrations, creates the first admin and starts the server. No seeders run on the server.
5. Open `/api/v1/health`. It should answer `"database": "up"`.
