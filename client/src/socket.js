import { io } from 'socket.io-client';

const socket = io('/', {
    autoConnect: true,
    reconnection: true,
    reconnectionAttempts: 5,
    reconnectionDelay: 1000,
});

socket.on('connect', () => {
    console.log('🔌 Socket connected:', socket.id);
});

socket.on('disconnect', () => {
    console.log('❌ Socket disconnected');
});

export default socket;
