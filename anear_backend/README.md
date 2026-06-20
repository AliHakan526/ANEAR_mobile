# ANEAR Babysitter Backend

A Node.js REST API for a robot babysitter monitoring system with hazard alerts and push notifications.

## Project Setup

### Prerequisites
- Node.js (v14 or higher)
- PostgreSQL (v12 or higher)
- npm or yarn

### Installation

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Configure Environment Variables**
   - Copy `.env.example` to `.env`
   - Update the PostgreSQL credentials in `.env`
   ```bash
   cp .env.example .env
   ```

3. **Start the Server**
   ```bash
   # Development (with auto-reload)
   npm run dev

   # Production
   npm start
   ```

The server will run on `http://localhost:3000` by default.

## Project Structure

```
src/
├── config/       # Configuration files (database, environment)
├── controllers/  # Request handlers and business logic
├── models/       # Database models and queries
├── routes/       # API route definitions
├── services/     # Reusable business logic and integrations
└── server.js     # Express app initialization
```

## API Endpoints

### Health Check
- `GET /health` - Server status check

## Environment Variables

See `.env.example` for all available configuration options.

## Development

- Use `npm run dev` to start the development server with hot-reload
- Use `npm test` to run tests (jest)

## Next Steps

- Stage 2: Database Schema Design & Models
- Stage 3: Hazard Alert Routes & Controllers
- Stage 4: Push Notification Integration
