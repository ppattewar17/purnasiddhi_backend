# Purnsiddhi Developers & Investors - Backend

**Tagline:** One Call. Complete Property Solution.

Node.js/Express backend API for the Purnsiddhi property services platform.

## Features

- RESTful API design
- Service data endpoints
- Dashboard statistics
- CORS enabled
- Easy to extend with database

## Getting Started

### Installation

```bash
npm install
```

### Environment Setup

Copy `.env.example` to `.env` and configure:

```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/purnasiddhi
NODE_ENV=development
```

### Development

```bash
npm run dev
```

Server will run on http://localhost:5000

### Production

```bash
npm start
```

## API Endpoints

### Base
- `GET /api` - API information
- `GET /api/health` - Health check

### Services
- `GET /api/services` - Get all services
- `GET /api/services/:id` - Get specific service
- `GET /api/services/:id/sub-services` - Get sub-services

### Dashboard
- `GET /api/dashboard/stats` - Get dashboard statistics
- `GET /api/dashboard/activities` - Get recent activities

## Project Structure

```
src/
├── data/
│   └── servicesData.js    # Service hierarchy data
├── routes/
│   ├── servicesRoutes.js  # Services API routes
│   └── dashboardRoutes.js # Dashboard API routes
└── server.js              # Main server file
```

## Future Enhancements

- MongoDB integration
- Authentication & Authorization
- File upload handling
- Service request management
- Email notifications
- Payment gateway integration
- Analytics and reporting

## Technologies

- Node.js
- Express.js
- CORS
- dotenv
