# Development journey: QuizSpin API

Student: Revan Gealone · Section: 3-1 · Group: Group 7

One entry per milestone, written the week you did it. Newest at the bottom.

## M1 · Accounts, passwords and tokens
- Dates worked: [e.g. Dec 2 to Dec 4, 2026] · Time spent: [hours]
- Goal: Add real accounts so every request is made by a logged-in user, not by an X-Demo-User header.
- What I built: a migration that uppercases roles and allows ADMIN; POST /auth/register, POST /auth/login and GET /auth/me; a demo-passwords seeder; a Postman collection that logs in and sends a bearer token; POST /sessions/:code/answers.
- Evidence: [pull request link] · 338c33f · cd036de · 2f4daa0 · 99558f5
- Problem I hit: [in your own words, for example: token.js read env.jwt.secret but my env.js exported jwtSecret, so login would have crashed]
- How I solved it: [what you tried, what worked, where you found the answer]
- Decision I made and why: [for example: a wrong password and an unknown school ID give the same 401, so nobody can find which accounts exist]
- Changes to my design set: [the users table now has password_hash and roles PLAYER, HOST, ADMIN, or "none"]
- What I would explain to a classmate: [one idea from the Learn box, in your own words]
- AI tools: [say what you used an AI assistant for, and that you can explain every line]

## M2 · The question bank

## M3 · Gameplay

## M4 · Automated tests and server preparation

## M5 · API documentation and deployment

## M6 · The SE1 portfolio and the release

## M7 · The Test Report