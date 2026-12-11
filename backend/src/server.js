const http = require('http');
const app = require('./app');
const env = require('./config/env');
const { connectDatabase, disconnectDatabase } = require('./config/db');
const { initSocket } = require('./config/socket');
const { seedIfEmpty } = require('./seeds/seedData');

async function startServer() {
  await connectDatabase();

  if (env.USE_IN_MEMORY_DB || !env.MONGODB_URI) {
    const seeded = await seedIfEmpty();
    if (seeded) {
      console.log('[Seed] Populated embedded MongoDB with sample B2B data.');
      console.log('[Seed] Demo credentials (password: MarketPulse@123):');
      console.log('       Admin:     admin@marketpulse.io');
      console.log('       Manager:   manager@marketpulse.io');
      console.log('       Sales Rep: rep@marketpulse.io');
      console.log('       Marketing: marketing@marketpulse.io');
    }
  }

  const httpServer = http.createServer(app);
  initSocket(httpServer);

  httpServer.listen(env.PORT, () => {
    console.log(`[MarketPulse] Backend API & Socket.IO listening on http://localhost:${env.PORT}`);
  });

  const shutdown = async () => {
    console.log('\n[MarketPulse] Shutting down gracefully...');
    httpServer.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startServer().catch((err) => {
  console.error('[MarketPulse] Failed to start server:', err);
  process.exit(1);
});
