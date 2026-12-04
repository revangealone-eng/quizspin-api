# Development journey: QuizSpin API

Student: Revan Gealone · Section: 3-1 · Group: Group 7

One entry per milestone, written the week you did it. Newest at the bottom.

## M1 · Accounts, passwords and tokens
- Dates worked: Dec 2 to Dec 4, 2026 · Time spent: 8 hours
- Goal: Give the API real accounts, so every request comes from a logged-in user with a token instead of the X-Demo-User header.
- What I built: a migration that changes roles to PLAYER, HOST and ADMIN; POST /auth/register, POST /auth/login and GET /auth/me; auth validators; a demo-passwords seeder and a demo admin seeder; admin routes (GET /users and PATCH /users/:id/role); POST /sessions/:code/answers so a game can be played to the end; and a Postman collection with 61 requests that logs in and sends a bearer token.
- Evidence: https://github.com/revangealone-eng/quizspin-api/pull/4 · 338c33f · cd036de · 2f4daa0 · 99558f5 · 5ffde37 · 26cbe88 · 9321005
- Problem I hit: Three things went wrong. First, token.js read env.jwt.secret but my env.js exported jwtSecret, so login would have crashed. Second, my demo-passwords seeder only updated accounts with a NULL password, but the old seeder had saved the text "not-a-real-hash", so nobody could log in. Third, after I added the validator, /auth/me answered 500 and weak passwords were accepted, because the old auth controller and routes were still in place.
- How I solved it: For the first, I changed env.js to export a jwt object with secret and expiresIn so it matches token.js. For the second, I changed the seeder to also replace the placeholder hash, and I fixed its undo, because the password_hash column cannot be NULL. For the third, I replaced the controller and routes with the new versions and ran npm run check again until lines H, I and J were green.
- Decision I made and why: A wrong password and an unknown school ID return the same 401 (INVALID_CREDENTIALS). If the messages were different, someone could use the login to find which school IDs have accounts. Register also always creates a PLAYER, even if the body asks for ADMIN, so nobody can make themselves an admin.
- Changes to my design set: The users table now has a password_hash column, and roles are PLAYER, HOST and ADMIN in capitals. I also added the endpoints /auth/register, /auth/login, /auth/me, /users, /users/:id/role and /sessions/:code/answers to my endpoint table.
- What I would explain to a classmate: bcrypt turns a password into a hash that cannot be reversed, and it adds a random salt, so two people with the same password get different hashes. We store only the hash. A login token is signed with JWT_SECRET, so anyone can read it but nobody can change it without the signature failing.
- AI tools: I used an AI assistant to help write and fix the auth code, the seeders, the answers feature and the Postman collection, and to read error messages. I ran every command myself and I read each file so I can explain it.

## M2 · The question bank

## M3 · Gameplay

## M4 · Automated tests and server preparation

## M5 · API documentation and deployment

## M6 · The SE1 portfolio and the release

## M7 · The Test Report