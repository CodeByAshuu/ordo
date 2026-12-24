# Ordo

A modern real-time queue management platform built with the MERN stack.

## Tech Stack

- **Frontend:** React (Vite), Tailwind CSS, React Router DOM, Axios, Lucide React
- **Backend:** Node.js, Express.js, MongoDB (Mongoose), Socket.IO, Zod, JWT, bcrypt
- **Tooling:** ESLint, Prettier, Nodemon, Concurrently

## Getting Started

### Prerequisites

- Node.js (v18+ recommended)
- MongoDB (local instance or MongoDB Atlas URI)

### Environment Setup

Create `server/.env` from `server/.env.example`:

```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/ordo
CLIENT_URL=http://localhost:5173
```

Create `client/.env` from `client/.env.example`:

```env
VITE_API_BASE_URL=http://localhost:5000/api
```

### Install Dependencies

```bash
npm install
npm install --prefix client
npm install --prefix server
```

### Run in Development

```bash
npm run dev
```

- Frontend: `http://localhost:5173`
- Backend: `http://localhost:5000`
- Health Check: `GET http://localhost:5000/api/health`
