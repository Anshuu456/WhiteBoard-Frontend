import { io } from 'socket.io-client';

// Use env variable in production (set VITE_BACKEND_URL in Vercel dashboard)
// Falls back to localhost for local development
const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:4000';

// Single shared socket instance — prevents duplicate connections
const socket = io(BACKEND_URL, {
    autoConnect: false, // We'll manually connect when user enters a room
});

export default socket;
