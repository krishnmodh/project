const { connectDatabase, disconnectDatabase } = require('../config/db');
const { seedDatabase } = require('./seedData');

async function run() {
  await connectDatabase();
  await seedDatabase({ reset: true });
  console.log('[Seed] Database seeded successfully.');
  console.log('Demo accounts (password: MarketPulse@123):');
  console.log('  Admin:             admin@marketpulse.io');
  console.log('  Sales Manager:     manager@marketpulse.io');
  console.log('  Sales Rep:         rep@marketpulse.io');
  console.log('  Marketing Manager: marketing@marketpulse.io');
  await disconnectDatabase();
}

run().catch((err) => {
  console.error('[Seed] Error:', err);
  process.exit(1);
});
