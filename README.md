# Hisab - Expense & Equity Tracker

A full-stack web application for managing expenses and member equity tracking for businesses.

## Features

- **Authentication**: User registration and JWT-based login
- **Channel System**: Create channels with unique invite codes
- **Role-based Permissions**: Admin and Member roles
- **File Management**: Upload and view documents (Word/Docs/Markdown)
- **Expense Tracking**: Track member contributions and equity

## Tech Stack

- **Frontend**: React + Vite + TailwindCSS
- **Backend**: Node.js + Express.js + Mongoose
- **Database**: MongoDB
- **File Storage**: GridFS (MongoDB)
- **Authentication**: JWT

## Quick Start

1. **Install dependencies**:
   ```bash
   npm run install:all
   ```

2. **Set up environment variables**:
   - Copy `.env.example` to `.env` in the server folder
   - Update MongoDB connection string and JWT secret

3. **Start development servers**:
   ```bash
   npm run dev
   ```

4. **Access the application**:
   - Frontend: http://localhost:5173
   - Backend API: http://localhost:5000

## Project Structure

```
├── client/          # React frontend
├── server/          # Express backend
└── README.md        # This file
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - User login

### Channels
- `POST /api/channels/create` - Create new channel
- `POST /api/channels/join` - Join channel with invite code
- `GET /api/channels/user` - Get user's channels

### Files
- `POST /api/files/upload` - Upload file (Admin only)
- `GET /api/files/:channelId` - Get channel files
- `DELETE /api/files/:fileId` - Delete file (Admin only)

## Default Admin User

For testing purposes, a default admin user is created:
- Username: admin
- Password: admin123

## Development

- Frontend runs on port 5173
- Backend runs on port 5000
- MongoDB connection required

## License

ISC