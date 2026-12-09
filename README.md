# QuizSpin API

Backend API for **QuizSpin**, a tournament game for the SorSU Bulan Campus library.
CS 313 Software Engineering 1, A.Y. 2026-2027.

- Developer: Revan Gealone (revangealone-eng), BSCS 3-1
- Group and game concept: Group 7, a quiz game where players spin a wheel to get a question category and earn points by answering correctly.

This is my own build of my group's game concept. Every commit in this repository was made by me, with Git, on my own computer or in my own Codespace.

## Tech stack

| Layer | Tool |
|---|---|
| Runtime | Node.js 22 LTS or newer |
| Web framework | Express 5 |
| Database | PostgreSQL 16 or newer |
| ORM and migrations | Sequelize 6 with sequelize-cli |

## Setup

```
git clone https://github.com/revangealone-eng/quizspin-api.git
cd quizspin-api
npm install
```

Copy `.env.example` to `.env`, then put your own PostgreSQL password in `DB_PASSWORD`.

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
| PORT | 3001 | Port the API listens on (the library assigns the final port at deployment) |
| DB_HOST | 127.0.0.1 | PostgreSQL host |
| DB_PORT | 5432 | PostgreSQL port |
| DB_NAME | quizspin | Database name: your game slug, with underscores |
| DB_USER | postgres | Database user |
| DB_PASSWORD | (your own) | Database password. Never commit this. |
| HUB_API_KEY | dev-hub-key | Key the Library Game Hub sends to read results. The library gives the real one at deployment. |

## Endpoints (Hub Contract v1.2)

Base URL: `http://localhost:3001/api/v1`

Until login arrives in Week 12, the caller says who they are with the header `X-Demo-User: <school ID>`.

| Method | Path | Who may call it | Purpose | Success |
|---|---|---|---|---|
| GET | /health | Anyone | Is the API up and can it reach the database? | 200 (503 when the database is down) |
| GET | /game-info | Anyone | Slug, name, group, developer, description, player limits, version | 200 |
| GET | /results | The Library Game Hub (`X-Hub-Key` header) | Finished games, every player, and the top 3. Optional `?since=` | 200 (401 without the key) |
| GET | /question-sets | A host | List your own question sets | 200 |
| POST | /question-sets | A host | Create a question set; the owner is the caller | 201 |
| GET | /question-sets/{id} | The host who owns it | Read one question set | 200 |
| PATCH | /question-sets/{id} | The host who owns it | Change the title or description | 200 |
| DELETE | /question-sets/{id} | The host who owns it | Delete a question set that no game used | 204 |
| POST | /sessions | The host who owns the question set | Start a game; the server makes the six-digit code | 201 |
| GET | /sessions/{code} | Anyone | Read one game by its code | 200 |
| PATCH | /sessions/{code} | The host of that game | Change the status (waiting, active, completed) if the change is allowed | 200 |
| POST | /sessions/{code}/players | Any account | Join a game, or rejoin it and get the same seat | 201 (new seat), 200 (rejoin) |
| GET | /sessions/{code}/players | Anyone | List nicknames and scores | 200 |

## What "completed" means in my game

A player completed the game if they answered every question in the question set.

## Tables

| Table | Purpose |
|---|---|
| users | Accounts for hosts and players (school_id, full_name, email, role) |
| question_sets | Quiz sets owned by a host |
| questions | Questions in a set, with four choices and the correct one |
| game_sessions | Games with a join code and a status (waiting, active, completed) |
| players | A user's seat in a game, with a nickname and score (one seat per account per game) |
| answers | The choice a player submitted for a question and whether it was correct |


## Database scripts

| Command | What it does |
|---|---|
| npm run db:migrate | Runs migrations that have not run yet |
| npm run db:migrate:status | Lists every migration as up or down |
| npm run db:seed | Loads the seed data |
| npm run db:check | Counts the rows in every table |
| npm run db:reset | Empties the database, rebuilds every table and reloads the seed data |
| npm run check | Runs the same automatic check that GitHub runs after every push |
## Demo accounts

Every demo account uses the password `Password123!`. They exist only on your own computer.

| School ID | Role |
|---|---|
| 2099-0001 | HOST |
| 2099-0002 to 2099-0006 | PLAYER |
| 2099-0008 | ADMIN |

## Scoring

Each question has 20 seconds. The server measures the time, never the client.
A correct answer scores `round(points x (1 - elapsed / (2 x 20 s)))`, where `points` is the question's own value.
A correct answer at 0 s earns full points, one at 20 s earns half, and a wrong or late answer earns 0.
A late answer is still saved, so it counts toward completing the game.
Equal scores share a rank (1, 2, 2, 4). A player has completed the game when they answered every question.

## How to run the tests

Run npm test for all tests, or npm run test:coverage for all tests and a coverage report.

The tests use their own database, <DB_NAME>_test, rebuilt from the migrations and seed data on every run, so your own data is never touched. Unit tests (tests/unit) replace the repositories with fakes. HTTP tests (tests/api) send real requests through every layer with supertest.


Live API: https://quizspin-api-revan.onrender.com/api/v1


API docs: https://quizspin-api-revan.onrender.com/api/v1/docs/


## Documentation

- [Technical specification](docs/technical-spec.md)
- [User guide](docs/user-guide.md)
- [SE2 handoff](docs/se2-handoff.md)
- [Data dictionary](docs/data-dictionary.md)
- [API reference](docs/api-reference.md)
- [Diagrams](docs/diagrams/)
- [Development journey](docs/development-journey.md)
- [Changelog](CHANGELOG.md)