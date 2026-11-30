[![CI](https://github.com/ConCode-Ohjelmistoprojekti2/concode-frontend/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/ConCode-Ohjelmistoprojekti2/concode-frontend/actions/workflows/ci.yml)

# Songster — Music Video Guessing Game (frontend)

Songster is a music-video guessing game. Players watch a YouTube music-video
clip, guess the artist and song, collect points, and can save their result to a
leaderboard. The app includes a daily challenge and a survival mode with genre
filters.

## Links

- [Frontend application](https://concode-frontend.onrender.com)
- [Backend API](https://concode-backend-git-con-code.2.rahtiapp.fi)
- [Swagger / OpenAPI documentation](https://concode-backend-git-con-code.2.rahtiapp.fi/swagger-ui/index.html)
- [Project backlog](https://github.com/orgs/ConCode-Ohjelmistoprojekti2/projects/1)
- [Backend GitHub Issues](https://github.com/ConCode-Ohjelmistoprojekti2/concode-backend/issues)
- [Backend repository](https://github.com/ConCode-Ohjelmistoprojekti2/concode-backend)

## Technologies

TypeScript, React 19, Vite, React YouTube, Supabase Authentication, and CSS.
The application consumes the Spring Boot REST API and is deployed as a static
site on Render.

## Run locally

Prerequisites: Node.js 20.19+ or 22.12+ and npm. Create `.env` from `.env.example`; set the
backend URL and, for sign-in, your Supabase project URL and publishable key.

```bash
npm install
npm run dev
```

Open `http://localhost:5173`. Use `npm run build` for a production build and
`npm run lint` to run ESLint.

Players can play without an account. Signing in allows them to save scores to
the leaderboards. For local sign-in, enable email authentication in Supabase
and add `http://localhost:5173` to its allowed redirect URLs. See the backend
README for database and authentication setup.

## Deployment

Render runs `npm run build` and publishes the `dist` directory. Set
`VITE_BACKEND_URL`, `VITE_SUPABASE_URL`, and `VITE_SUPABASE_PUBLISHABLE_KEY`
for the deployment. Only public values belong in Vite environment variables.

## Development notes

The React Compiler is not enabled. ESLint is configured in `eslint.config.js`;
type-aware rules and additional React lint plugins can be added if needed.

## Tests

Component and game-logic unit tests verify opening both game modes, challenge
loading, guess validation, and scoring. They use Vitest, React Testing Library,
and jsdom.

```bash
npm test
```

## Data model

The frontend does not store its own data. It uses Supabase Authentication and
the backend's PostgreSQL database.

```mermaid
erDiagram
    auth_user["auth.users"] {
        uuid id PK
    }
    auth_user ||--o| profiles : has
    auth_user |o..o{ scores : saves
    profiles {
        uuid id PK, FK
        varchar username UK
        timestamptz created_at
    }
    scores {
        int8 id PK
        varchar player_name
        numeric score
        varchar mode
        date challenge_date "nullable"
        timestamptz created_at
        uuid user_id FK "nullable"
        int4 scoring_version "nullable"
    }
    song {
        int8 id PK
        varchar artist
        varchar title
        varchar youtube_video_id
        int4 release_year
        varchar genre
        text artist_aliases
        text title_aliases
    }
```
