# Database Setup

This project uses SQLite as the local database with the following setup:

## Database Structure

### Users Table
- `id` - Primary key (auto-increment)
- `clerk_user_id` - Unique Clerk user identifier
- `email` - User's email address
- `first_name` - User's first name
- `last_name` - User's last name
- `created_at` - Timestamp when user was created
- `updated_at` - Timestamp when user was last updated

## Running the Database Server

1. Start the database server:
   ```bash
   npm run server
   ```

2. The server will run on port 3001 (or the port specified in the PORT environment variable)

3. Database file will be created as `weave.db` in the project root

## API Endpoints

### Health Check
- `GET /api/health` - Check if the server is running

### User Management
- `POST /api/users/sync` - Create or update a user from Clerk data
- `GET /api/users/:clerk_user_id` - Get user by Clerk ID

### Webhooks
- `POST /api/webhooks/clerk` - Handle Clerk webhook events (user.created, user.updated, user.deleted)

## Usage in Frontend

The frontend can use the `useUserSync` hook to automatically sync Clerk users with the database:

```typescript
import { useUserSync } from './hooks/useUserSync';

const { dbUser, isSyncing, error } = useUserSync();
```

## Environment Variables

Make sure you have your Clerk environment variables set up:
- `VITE_CLERK_PUBLISHABLE_KEY` - Your Clerk publishable key

## Development

To run both the frontend and backend together:
```bash
npm run dev:full
```

This will start both the database server (port 3001) and the Vite dev server (port 5173).
