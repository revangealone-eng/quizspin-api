# Changelog

All notable changes, newest first.

## 1.0.1 (Week 17): game description fix
- Fixed the /game-info description, which still said players spin a wheel. It now describes the real game.

## 1.0.0 (Weeks 15 to 16): SE1 final release
- Added OpenAPI documentation with Swagger UI at /docs/ (26 operations, each with a summary and responses).
- Deployed the API live on Render from render.yaml, with a free PostgreSQL database.
- Wrote the SE1 portfolio in docs/: technical specification, user guide, SE2 handoff, data dictionary, API reference and six diagrams.
- Linked the portfolio from the README.

## 0.4.0 (Week 14): Tests and server preparation
- Added 52 Jest tests in 9 files (unit tests with jest.mock and HTTP tests with supertest) with 84.29% line coverage.
- Tests run on their own database, the real name plus _test.
- Added CORS (only origins in CORS_ORIGINS) and helmet security headers.
- Added DATABASE_URL support and the start:render script (migrations, first admin, server).

## 0.3.0 (Week 13): Question bank and gameplay
- Added question sets and questions with paging, search, allow-listed sorting and ?include=questions.
- Added cover picture upload (one PNG or JPEG, at most 1 MB).
- Question sets used by a game are frozen (409 QUESTION_SET_IN_USE).
- Added gameplay: the host starts the game and moves question by question, and the server measures time and scores every answer.
- Added GET /sessions/{code}/question, POST /sessions/{code}/answers and the leaderboard, where ties share a rank.
- GET /results now lists completed players and the podium.

## 0.2.0 (Week 12): Accounts, passwords and tokens
- Added register, login and GET /auth/me with bcrypt password hashes and JWT tokens (1 hour).
- Added roles PLAYER, HOST and ADMIN; register always creates a PLAYER.
- Added admin routes GET /users and PATCH /users/{id}/role.
- Removed X-Demo-User: every request now sends a Bearer token.

## 0.1.0 (Weeks 10 to 11): foundation
- Created the six tables with migrations and added seed data with a finished game.
- Added /health, /game-info and /results with the Hub key.
- Added question set CRUD, game sessions, and join and rejoin.
- Added validation, one error format and a constraint map.