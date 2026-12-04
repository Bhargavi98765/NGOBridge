# NGOBridge

NGOBridge is a full-stack web platform that connects **NGOs, donors, volunteers and administrators** in one place. NGOs can list their work and post events, donors can find and support NGOs, volunteers can apply to events, and admins verify NGOs and moderate the platform.

## Features

- **Four user roles**, each with its own dashboard: NGO, Donor, Volunteer and Admin
- **Authentication** with bcrypt password hashing and token-based sessions
- **Role-based access control** on protected API routes
- **NGO profiles** with image uploads, plus an admin verification flow
- **Events**: NGOs create and manage events, volunteers browse and apply
- **Donations** with donation history and an NGO-side view
- **Messaging and contact form** between users and NGOs
- **Admin panel**: verify NGOs, manage users and events, moderate media, view reports

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | HTML, CSS, JavaScript, Bootstrap |
| Backend | Node.js, Express |
| Database | MongoDB with Mongoose |
| Auth | bcryptjs, Bearer token sessions |
| File uploads | Multer |
| Testing | Jest, Supertest |

## Project Structure

```
NGOBridge/
├── BackEnd/
│   ├── server.js            # Entry point, connects to MongoDB
│   ├── src/
│   │   ├── app.js           # Express app, routes, static file serving
│   │   ├── controllers/     # Request handling logic
│   │   ├── routes/          # API route definitions
│   │   └── middleware/      # Auth, role checks, upload handling
│   ├── models/              # Mongoose models
│   ├── scripts/             # JSON to MongoDB migration script
│   ├── tests/               # Jest tests
│   └── uploads/             # Uploaded images
└── FrontEnd/
    ├── public/              # Landing, NGOs, events, about, contact
    ├── auth/                # Login and registration pages
    ├── donor/  ngo/  volunteer/  admin/   # Role dashboards
    └── assets/              # CSS, JS, images
```

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) 18 or newer
- MongoDB (a local installation or a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster)

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/Bhargavi98765/NGOBridge.git
cd NGOBridge/BackEnd

# 2. Install dependencies
npm install

# 3. Create your environment file
cp .env.example .env        # on Windows: copy .env.example .env
```

### Environment variables

Open `BackEnd/.env` and set your own values:

| Variable | Description |
|----------|-------------|
| `PORT` | Port for the server (default `5000`) |
| `MONGO_URI` | Your MongoDB connection string |
| `ADMIN_SEED_SECRET` | A long random string that protects the one-time admin creation endpoint |
| `SESSION_DAYS` | How many days a login session stays valid |

The `.env` file is ignored by Git and is never committed. Generate a strong secret with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### Run the app

```bash
npm start        # production mode
npm run dev      # development mode with auto-restart (nodemon)
```

The backend also serves the frontend. Open:

```
http://localhost:5000/public/index.html
```

### Create the first admin

Send a `POST` request to `/api/admin/seed` with a JSON body:

```json
{
  "secret": "<your ADMIN_SEED_SECRET>",
  "name": "Admin",
  "email": "admin@example.com",
  "password": "at-least-8-characters"
}
```

### Run tests

```bash
npm test
```

## API Overview

All endpoints are available under `/api` (and mirrored under `/api/v1`).

| Route | Purpose |
|-------|---------|
| `/api/auth` | Register and log in |
| `/api/ngos` | NGO profiles and listings |
| `/api/events` | Create, list and manage events |
| `/api/donations` | Make and view donations |
| `/api/applications` | Volunteer applications to events |
| `/api/dashboard` | Role-specific dashboard data |
| `/api/admin` | Admin-only: verify NGOs, manage users and events, reports |
| `/api/contact` | Contact messages |
| `/api/videos` | Media and videos |

## Security Notes

- Passwords are hashed with bcrypt and never stored in plain text.
- Secrets are loaded from environment variables, and `.env` is excluded from version control.
- Admin routes require an authenticated user with the `admin` role.

## Author

**Bhargavi**, [github.com/Bhargavi98765](https://github.com/Bhargavi98765)
