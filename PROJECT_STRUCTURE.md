# Hisab Web Application - Project Structure

## 📁 Server Architecture (Backend)

```
server/
├── 📄 server.js                    # Main server entry point
├── 📄 package.json                 # Dependencies and scripts
├── 📄 .env                         # Environment variables
├── 📄 .env.example                 # Environment variables template
├── 📄 query                        # Database queries
├── src/                            # Source code directory
│   ├── config/                     # Configuration files
│   │   ├── 📄 database.js          # MongoDB connection config
│   │   └── 📄 server.js            # Express server configuration
│   ├── models/                     # Database schemas/models
│   │   ├── 📄 User.js              # User authentication model
│   │   ├── 📄 Channel.js           # Channel/Group model
│   │   ├── 📄 Section.js           # Section model
│   │   ├── 📄 Member.js            # Member model
│   │   ├── 📄 Transaction.js       # Financial transaction model
│   │   ├── 📄 Asset.js             # Asset management model
│   │   ├── 📄 BusinessEntry.js     # Business entry model
│   │   ├── 📄 Entry.js             # General entry model
│   │   ├── 📄 Season.js            # Season/Period model
│   │   └── 📄 MemberEnhanced.js    # Enhanced member model
│   ├── routes/                     # API route handlers
│   │   ├── 📄 auth.js              # Authentication routes (/api/auth)
│   │   ├── 📄 channels.js          # Channel management routes
│   │   ├── 📄 sections.js          # Section management routes
│   │   ├── 📄 members.js           # Member management routes
│   │   ├── 📄 transactions.js      # Transaction routes
│   │   ├── 📄 financial.js         # Financial operations routes
│   │   ├── 📄 business.js          # Business logic routes
│   │   ├── 📄 assets.js            # Asset management routes
│   │   ├── 📄 files.js             # File handling routes
│   │   └── 📄 seasons.js           # Season management routes
│   ├── middleware/                 # Custom middleware
│   │   ├── 📄 auth.js              # JWT authentication middleware
│   │   ├── 📄 businessValidation.js # Business logic validation
│   │   └── 📄 channelAccess.js     # Channel access control
│   ├── services/                   # Business logic services
│   │   └── 📄 FinancialService.js  # Financial calculations service
│   ├── scripts/                    # Database scripts and utilities
│   │   ├── 📄 createSampleSections.js # Sample data creation
│   │   └── 📄 seedData.js          # Database seeding script
│   └── app.js                      # Application configuration
└── tests/                          # Test files
    └── 📄 test-server.js           # Server testing utilities
```

## 📁 Client Architecture (Frontend)

```
client/
├── 📄 index.html                   # HTML entry point
├── 📄 package.json                 # Dependencies and scripts
├── 📄 vite.config.js              # Vite configuration
├── 📄 tailwind.config.js          # Tailwind CSS configuration
├── 📄 postcss.config.js           # PostCSS configuration
├── public/                         # Static assets
│   └── 📄 test.html                # Test HTML file
├── src/                            # Source code directory
│   ├── 📄 main.jsx                 # React application entry point
│   ├── 📄 App.jsx                  # Main App component
│   ├── features/                   # Feature-based modules
│   │   ├── auth/                   # Authentication feature
│   │   │   ├── 📄 Login.jsx        # Login page component
│   │   │   ├── 📄 Register.jsx     # Registration page component
│   │   │   └── 📄 index.js         # Auth feature exports
│   │   ├── dashboard/              # Dashboard feature
│   │   │   ├── 📄 Dashboard.jsx    # Main dashboard
│   │   │   ├── 📄 BusinessDashboard.jsx # Business dashboard
│   │   │   ├── 📄 Channel.jsx      # Channel overview page
│   │   │   ├── 📄 SectionDetails.jsx # Section details page
│   │   │   ├── 📄 SectionDetailsFixed.jsx # Fixed section details
│   │   │   ├── 📄 SectionDetailsSimple.jsx # Simple section details
│   │   │   └── 📄 index.js         # Dashboard feature exports
│   │   └── financial/              # Financial management feature
│   │       ├── pages/              # Financial pages
│   │       │   ├── 📄 FinancialDashboard.jsx # Financial overview
│   │       │   ├── 📄 MemberManagement.jsx # Member management
│   │       │   ├── 📄 Reports.jsx  # Financial reports
│   │       │   └── 📄 TransactionManagement.jsx # Transaction management
│   │       ├── 📄 financial.css    # Financial feature styles
│   │       └── 📄 index.js         # Financial feature exports
│   ├── shared/                     # Shared components and utilities
│   │   ├── ui/                     # Reusable UI components
│   │   │   ├── 📄 Alert.jsx        # Alert component
│   │   │   ├── 📄 LoadingSpinner.jsx # Loading spinner component
│   │   │   ├── 📄 Modal.jsx        # Modal component
│   │   │   ├── 📄 Navbar.jsx       # Navigation bar component
│   │   │   ├── 📄 ProtectedRoute.jsx # Route protection component
│   │   │   └── 📄 index.js         # UI components exports
│   │   ├── hooks/                  # Custom hooks and context
│   │   │   ├── 📄 AuthContext.jsx  # Authentication context
│   │   │   └── 📄 index.js         # Hooks exports
│   │   └── services/               # API and utility services
│   │       ├── 📄 api.js           # API client configuration
│   │       ├── 📄 constants.js     # Application constants
│   │       ├── 📄 services.js      # Service layer functions
│   │       └── 📄 index.js         # Services exports
│   └── assets/                     # Static assets and styles
│       └── 📄 index.css            # Global styles
└── backup-files/                   # Backup/alternative components
    ├── 📄 App.backup.jsx           # App component backup
    ├── 📄 App.simple.jsx           # Simplified App version
    └── 📄 App.test.jsx             # Test App version
```

## 🏗️ Architecture Benefits

### Server Organization
- **Separation of Concerns**: Clear separation between configuration, business logic, and API routes
- **Modular Structure**: Each feature has its own route, model, and middleware
- **Scalability**: Easy to add new features without affecting existing code
- **Testing**: Dedicated test directory for unit and integration tests
- **Configuration Management**: Centralized config management for database and server setup

### Client Organization
- **Feature-Based Architecture**: Each major feature (auth, dashboard, financial) is self-contained
- **Shared Resources**: Common UI components, hooks, and services are centralized
- **Component Reusability**: Shared UI components can be used across features
- **Clear Import Paths**: Barrel exports make imports clean and maintainable
- **Asset Management**: Centralized location for styles and static assets

## 🚀 Development Workflow

### Adding New Features
1. **Server**: Create new model → Add route → Implement middleware (if needed) → Add to app.js
2. **Client**: Create feature directory → Add components → Create index.js exports → Update main App.jsx

### Import Examples
```javascript
// Clean imports with barrel exports
import { Login, Register } from '../features/auth';
import { Dashboard, Channel } from '../features/dashboard';
import { Alert, Modal, LoadingSpinner } from '../shared/ui';
import { AuthContext } from '../shared/hooks';
import { api, constants } from '../shared/services';
```

## 📋 Next Steps
1. Update all import statements to use new paths
2. Configure absolute imports in vite.config.js for cleaner imports
3. Add feature-specific documentation in each feature directory
4. Set up automated testing structure
5. Configure ESLint rules for the new structure