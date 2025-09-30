# Hisab - Technical Documentation

## Architecture Overview

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   React Client  │    │  Express Server │    │   MongoDB       │
│   (Port 5173)   │◄──►│   (Port 5000)   │◄──►│   Database      │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

## Tech Stack

### Frontend
- **React 18** - UI library
- **Vite** - Build tool and dev server
- **TailwindCSS** - Utility-first CSS framework
- **React Router DOM** - Client-side routing
- **Axios** - HTTP client
- **React Hot Toast** - Toast notifications
- **React Icons** - Icon library
- **js-cookie** - Cookie management

### Backend
- **Node.js** - Runtime
- **Express.js** - Web framework
- **Mongoose** - MongoDB ODM
- **JWT** - Authentication
- **bcryptjs** - Password hashing
- **Multer** - File upload handling
- **GridFS** - MongoDB file storage
- **CORS** - Cross-origin resource sharing
- **Validator** - Input validation

### Database
- **MongoDB** - NoSQL database
- **GridFS** - File storage system

## Project Structure

```
hisab/
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/     # Reusable components
│   │   ├── pages/          # Page components
│   │   ├── context/        # React context
│   │   ├── utils/          # Utility functions
│   │   └── main.jsx        # App entry point
│   ├── public/
│   └── package.json
├── server/                 # Express backend
│   ├── models/             # Mongoose models
│   ├── routes/             # API routes
│   ├── middleware/         # Custom middleware
│   ├── scripts/            # Utility scripts
│   └── server.js           # Server entry point
├── scripts/                # Setup scripts
└── package.json
```

## Database Schema

### User Model
```javascript
{
  _id: ObjectId,
  username: String (unique, 3-30 chars),
  password: String (hashed),
  channels: [{
    channelId: ObjectId (ref: Channel),
    role: String (admin|member),
    joinedAt: Date
  }],
  createdAt: Date,
  updatedAt: Date
}
```

### Channel Model
```javascript
{
  _id: ObjectId,
  name: String (2-50 chars),
  inviteCode: String (unique, 8 chars),
  admin: ObjectId (ref: User),
  members: [{
    user: ObjectId (ref: User),
    role: String (admin|member),
    joinedAt: Date
  }],
  description: String (max 500 chars),
  isActive: Boolean,
  createdAt: Date,
  updatedAt: Date
}
```

### File Storage (GridFS)
```javascript
{
  _id: ObjectId,
  filename: String,
  length: Number,
  uploadDate: Date,
  metadata: {
    channelId: ObjectId,
    uploadedBy: String,
    uploadedByUserId: ObjectId,
    originalName: String,
    mimetype: String
  }
}
```

## API Endpoints

### Authentication
| Method | Endpoint | Description | Access |
|--------|----------|-------------|---------|
| POST | `/api/auth/register` | Register new user | Public |
| POST | `/api/auth/login` | User login | Public |
| GET | `/api/auth/me` | Get current user | Private |
| PUT | `/api/auth/profile` | Update profile | Private |

### Channels
| Method | Endpoint | Description | Access |
|--------|----------|-------------|---------|
| POST | `/api/channels/create` | Create channel | Private |
| POST | `/api/channels/join` | Join channel | Private |
| GET | `/api/channels/user` | Get user channels | Private |
| GET | `/api/channels/:id` | Get channel details | Members |
| PUT | `/api/channels/:id` | Update channel | Admin |
| DELETE | `/api/channels/:id` | Delete channel | Admin |
| DELETE | `/api/channels/:id/members/:memberId` | Remove member | Admin |

### Files
| Method | Endpoint | Description | Access |
|--------|----------|-------------|---------|
| POST | `/api/files/upload` | Upload file | Admin |
| GET | `/api/files/:channelId` | Get channel files | Members |
| GET | `/api/files/download/:fileId` | Download file | Members |
| GET | `/api/files/info/:fileId` | Get file info | Members |
| DELETE | `/api/files/:fileId` | Delete file | Admin |

## Authentication Flow

1. User registers/logs in
2. Server validates credentials
3. JWT token generated and sent to client
4. Client stores token in cookies
5. Token included in subsequent requests
6. Server validates token on protected routes

## File Upload Flow

1. Admin selects file (max 10MB)
2. File validation (type, size)
3. Upload to GridFS via Multer
4. Metadata stored with channel reference
5. File available for download by members

## Security Features

- **Password Hashing**: bcryptjs with salt rounds
- **JWT Authentication**: Secure token-based auth
- **Input Validation**: Server-side validation
- **File Type Restriction**: Only allowed file types
- **Role-based Access**: Admin/Member permissions
- **CORS Protection**: Configured for frontend domain

## Environment Variables

### Server (.env)
```
PORT=5000
MONGODB_URI=mongodb://localhost:27017/hisab
JWT_SECRET=your-super-secure-jwt-secret
NODE_ENV=development
```

## Development Workflow

1. **Setup**: `npm run setup`
2. **Development**: `npm run dev`
3. **Build**: `npm run build`
4. **Production**: `npm start`

## File Upload Limits

- **Max File Size**: 10MB
- **Allowed Types**: DOC, DOCX, PDF, TXT, MD
- **Storage**: MongoDB GridFS
- **Access Control**: Channel members only

## Deployment Considerations

### Production Setup
1. Use MongoDB Atlas or dedicated MongoDB server
2. Set strong JWT secret
3. Configure CORS for production domain
4. Use HTTPS in production
5. Set up file size limits
6. Configure rate limiting
7. Set up monitoring and logging

### Environment Variables (Production)
```
NODE_ENV=production
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/hisab
JWT_SECRET=super-secure-random-string
PORT=5000
```

## Troubleshooting

### Common Issues

1. **MongoDB Connection Failed**
   - Ensure MongoDB is running
   - Check connection string
   - Verify network connectivity

2. **File Upload Fails**
   - Check file size (max 10MB)
   - Verify file type is allowed
   - Ensure user has admin privileges

3. **Authentication Issues**
   - Verify JWT secret is set
   - Check token expiration
   - Validate user credentials

4. **CORS Errors**
   - Configure CORS in server
   - Check frontend URL
   - Verify request headers

## Performance Optimization

- **Database Indexing**: Username, invite codes
- **File Streaming**: GridFS streaming for large files
- **Connection Pooling**: Mongoose connection pool
- **Caching**: Browser caching for static assets
- **Compression**: Gzip compression for responses

## Testing

### Manual Testing
1. User registration/login
2. Channel creation/joining
3. File upload/download
4. Role-based permissions
5. Error handling

### API Testing
Use tools like Postman or curl to test API endpoints:

```bash
# Register user
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"testuser","password":"password123"}'

# Login
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"testuser","password":"password123"}'
```

## Future Enhancements

1. **Expense Tracking**: Add expense/equity features
2. **Real-time Updates**: WebSocket integration
3. **File Preview**: In-browser document preview
4. **Notifications**: Email/push notifications
5. **Analytics**: Usage analytics and reports
6. **Mobile App**: React Native companion app
7. **Backup/Export**: Data export functionality
8. **Advanced Permissions**: Granular role system