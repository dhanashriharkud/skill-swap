const { io } = require('socket.io-client');

const socket = io('http://localhost:4001', {
  path: '/socket.io',
  transports: ['websocket', 'polling'],
});

socket.on('connect', () => {
  console.log('✅ Socket connected successfully to http://localhost:4001');
  process.exit(0);
});

socket.on('connect_error', (err) => {
  console.error('❌ Socket connection failed:', err.message);
  process.exit(1);
});

setTimeout(() => {
  console.error('❌ Socket connection timed out');
  process.exit(1);
}, 5000);
