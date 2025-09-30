# 🚀 Hisab - Complete Setup Guide

## Prerequisites Installation

### 1. Install MongoDB
Download and install MongoDB Community Server:
- **Windows**: https://www.mongodb.com/try/download/community
- **macOS**: `brew install mongodb-community`
- **Linux**: Follow MongoDB official installation guide

After installation, start MongoDB:
```bash
# Windows (as Service)
net start MongoDB

# macOS/Linux
brew services start mongodb-community
# or
sudo systemctl start mongod
```

### 2. Install Node.js
Download and install Node.js (v16 or higher):
- **Download**: https://nodejs.org/
- Verify installation: `node --version`

## Quick Start

### 1. Install Dependencies
```bash
cd "d:\Web Developing\hisab"
npm run install:all
```

### 2. Start MongoDB
Make sure MongoDB is running on `mongodb://localhost:27017`

### 3. Seed Initial Data
```bash
npm run seed
```

### 4. Start Development Servers
```bash
npm run dev
```

This will start:
- Frontend: http://localhost:5173
- Backend: http://localhost:5000

## Default Login Credentials

After seeding data, you can login with:
- **Username**: `admin`
- **Password**: `admin123`

## Project Features ✨

### 🔐 Authentication System
- User registration and login
- JWT-based authentication
- Secure password hashing
- Session management

### 🏢 Channel Management
- Create channels with unique invite codes
- Join channels using invite codes
- Role-based permissions (Admin/Member)
- Channel member management

### 📁 File Management
- Upload files (DOC, DOCX, PDF, TXT, MD)
- File size limit: 10MB
- GridFS storage in MongoDB
- Download and delete files
- Admin-only upload permissions

### 🎨 Modern UI/UX
- Responsive design with TailwindCSS
- Clean and intuitive interface
- Toast notifications
- Loading states and modals
- Icon-rich interface

## Available Scripts

### Root Directory
```bash
npm run dev          # Start both client and server
npm run setup        # Run setup script
npm run seed         # Seed initial data
npm run install:all  # Install all dependencies
npm run build        # Build for production
npm start           # Start production server
```

### Client Directory
```bash
npm run dev         # Start Vite dev server
npm run build       # Build for production
npm run preview     # Preview production build
npm run lint        # Run ESLint
```

### Server Directory
```bash
npm run dev         # Start with nodemon
npm start          # Start production server
npm run seed       # Seed database
```

## Environment Configuration

### Server Environment (.env)
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/hisab
JWT_SECRET=hisab-super-secure-jwt-secret-key-2024-change-this-in-production
NODE_ENV=development
```

## Architecture Overview

```
Frontend (React + Vite)     Backend (Express)      Database (MongoDB)
     Port 5173         ←→       Port 5000        ←→    GridFS + Collections
┌─────────────────┐         ┌─────────────────┐    ┌─────────────────┐
│ • Authentication│         │ • JWT Auth      │    │ • Users         │
│ • Channel UI    │         │ • File Upload   │    │ • Channels      │
│ • File Management│        │ • API Routes    │    │ • Files (GridFS)│
│ • Responsive    │         │ • Middleware    │    │ • Indexes       │
└─────────────────┘         └─────────────────┘    └─────────────────┘
```

## Core Models

### User Model
- Username (unique)
- Password (hashed)
- Channel memberships
- Timestamps

### Channel Model
- Name and description
- Unique invite code
- Admin user reference
- Member list with roles
- Active status

### File Storage (GridFS)
- File metadata
- Channel association
- Upload information
- Binary file data

## API Endpoints Summary

### Authentication
- `POST /api/auth/register` - Register
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Get profile

### Channels
- `POST /api/channels/create` - Create channel
- `POST /api/channels/join` - Join channel
- `GET /api/channels/user` - Get user channels
- `GET /api/channels/:id` - Channel details

### Files
- `POST /api/files/upload` - Upload file (Admin)
- `GET /api/files/:channelId` - List files
- `GET /api/files/download/:fileId` - Download
- `DELETE /api/files/:fileId` - Delete (Admin)

## Security Features

✅ **Password Security**: bcryptjs hashing with salt  
✅ **JWT Authentication**: Secure token-based auth  
✅ **Input Validation**: Server-side validation  
✅ **File Type Restrictions**: Only allowed file types  
✅ **Role-based Access**: Admin/Member permissions  
✅ **CORS Protection**: Configured for security  

## Troubleshooting

### MongoDB Connection Issues
```bash
# Check if MongoDB is running
mongo --eval "db.adminCommand('ismaster')"

# Start MongoDB (Windows)
net start MongoDB

# Start MongoDB (macOS/Linux)
brew services start mongodb-community
```

### Port Already in Use
```bash
# Kill process on port 5000
npx kill-port 5000

# Kill process on port 5173
npx kill-port 5173
```

### File Upload Issues
- Check file size (max 10MB)
- Verify file type is allowed
- Ensure user has admin role
- Check MongoDB connection

## Next Steps / Future Enhancements

🔮 **Planned Features**:
- Expense tracking and equity calculations
- Real-time notifications
- File preview capabilities
- Advanced analytics dashboard
- Mobile responsive improvements
- Backup and export functionality

## Support

If you encounter any issues:
1. Check the console for error messages
2. Verify MongoDB is running
3. Ensure all dependencies are installed
4. Check environment variables
5. Review the TECHNICAL.md for detailed information

## License

ISC License - Feel free to modify and use for your projects!

---

**🎉 Congratulations! Your Hisab application is ready to use!**

Access your application at: http://localhost:5173
API documentation available in TECHNICAL.md