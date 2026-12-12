/**
 * NeuroGuard — HTTP Server Entry Point
 */

const app = require('./app');
const config = require('./config/config');
const { initStorage } = require('./storage/initStorage');
const mlClientService = require('./services/mlClientService');

async function startServer() {
  try {
    console.log('====================================================');
    console.log('  NeuroGuard Backend API Server');
    console.log('====================================================');

    // 1. Initialize Excel storage files
    await initStorage();

    // 2. Probe ML service connectivity
    console.log(`Checking ML service connectivity at ${config.ML_SERVICE_URL}...`);
    const mlHealth = await mlClientService.getHealth();
    if (mlHealth.status === 'healthy' && mlHealth.model_loaded) {
      console.log(`[OK] ML Service connected — Model: ${mlHealth.model_version} (Status: Healthy)`);
    } else {
      console.warn(`[WARN] ML Service is not ready or unreachable (${mlHealth.status}). Assessments will fail until ML service is started.`);
    }

    // 3. Start listening
    const server = app.listen(config.PORT, () => {
      console.log(`\nServer is listening on http://localhost:${config.PORT}`);
      console.log(`Base API endpoint: http://localhost:${config.PORT}/api/v1`);
      console.log('====================================================\n');
    });

    return server;
  } catch (err) {
    console.error('Fatal error during backend server startup:', err);
    process.exit(1);
  }
}

if (require.main === module) {
  startServer();
}

module.exports = { startServer };
