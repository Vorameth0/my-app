# User Profile Management

## Features
- JWT Authentication
- User Profile (Email, Firstname, Lastname)
- Profile Image Upload
- Image validation (image only)
- Random encrypted filename
- Public storage (/public/uploads)

## How to Run

1. npm install
2. create .env.local

JWT_SECRET=your_secret
MONGODB_URI=your_mongodb_connection

3. npm run dev

## Routes

- /login
- /profile
- /api/user/login
- /api/user/profile
- /api/user/profile/image
