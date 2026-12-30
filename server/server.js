const http = require('http');
const app = require('./app');
const env = require('./config/env');
const connectDB = require('./config/db');
const { initSocket } = require('./sockets');

const startServer = async () => {
  await connectDB();

  const server = http.createServer(app);
  initSocket(server);

  server.listen(env.port, () => {
    console.log(`QueueWise AI server running in ${env.nodeEnv} mode on http://localhost:${env.port}`);
    console.log(`Gemini AI configured: ${env.geminiApiKey ? 'YES' : 'NO (set GEMINI_API_KEY in server/.env)'}`);
  });

  const gracefulShutdown = () => {
    console.log('Shutting down QueueWise AI server...');
    server.close(() => {
      process.exit(0);
    });
  };

  process.on('SIGINT', gracefulShutdown);
  process.on('SIGTERM', gracefulShutdown);
};

startServer();
