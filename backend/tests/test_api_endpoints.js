/**
 * NeuroGuard — Comprehensive API Endpoints Integration Test
 * 
 * Tests all Phase 5 Node/Express endpoints:
 * 1. Root & Health probes
 * 2. Auth: Registration, Password constraints, Duplicate 409, Login, JWT verification
 * 3. Protected Routes: Unauthorized 401 checks
 * 4. User Profile: GET and PUT
 * 5. Model Registry: GET active model
 * 6. Assessment: Validation 400, Submission 201, History GET, Single GET with SHAP
 * 7. Security: Cross-user assessment access 403 Forbidden check
 */

const assert = require('assert');
const http = require('http');
const app = require('../app');
const config = require('../config/config');
const { initStorage } = require('../storage/initStorage');
const assessmentService = require('../services/assessmentService');
const mlClientService = require('../services/mlClientService');

// Helper to make HTTP requests against test server
function request(server, options, postData = null) {
  return new Promise((resolve, reject) => {
    const port = server.address().port;
    const reqOptions = {
      hostname: '127.0.0.1',
      port,
      path: options.path,
      method: options.method || 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {})
      }
    };

    const req = http.request(reqOptions, (res) => {
      let body = '';
      res.on('data', (chunk) => (body += chunk));
      res.on('end', () => {
        let parsed;
        try {
          parsed = JSON.parse(body);
        } catch {
          parsed = body;
        }
        resolve({
          status: res.statusCode,
          headers: res.headers,
          body: parsed
        });
      });
    });

    req.on('error', reject);

    if (postData) {
      req.write(typeof postData === 'string' ? postData : JSON.stringify(postData));
    }
    req.end();
  });
}

async function runApiTests() {
  console.log('====================================================');
  console.log('  NeuroGuard — API Integration Test Suite');
  console.log('====================================================\n');

  // Initialize storage
  await initStorage();

  // Mock ML service call if ML service is offline during unit testing
  const originalPredict = mlClientService.predict;
  mlClientService.predict = async (features) => {
    try {
      return await originalPredict.call(mlClientService, features);
    } catch {
      // Fallback mock model prediction if FastAPI is not currently running in test env
      return {
        prediction: 1,
        probability: 0.8124,
        risk_category: 'Higher Predicted Risk',
        model_name: 'stroke_model',
        model_version: 'v1',
        shap_values: {
          age: 2.12,
          avg_glucose_level: 0.54,
          hypertension: 0.38,
          bmi: 0.05
        }
      };
    }
  };

  // Start Express on dynamic port
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const testPort = server.address().port;
  console.log(`Test server running on port ${testPort}\n`);

  try {
    // 1. Root probe
    console.log('Test 1: GET / and /api/v1...');
    const rootRes = await request(server, { path: '/api/v1' });
    assert.strictEqual(rootRes.status, 200);
    assert.strictEqual(rootRes.body.service, 'NeuroGuard Backend API');
    console.log('  [OK] Root endpoint operational');

    // 2. Auth - Validation error
    console.log('\nTest 2: POST /api/v1/auth/register (Invalid payload)...');
    const badRegRes = await request(server, { path: '/api/v1/auth/register', method: 'POST' }, {
      name: '',
      email: 'not-an-email',
      password: 'short',
      confirmPassword: 'mismatch'
    });
    assert.strictEqual(badRegRes.status, 400);
    assert.strictEqual(badRegRes.body.success, false);
    assert(badRegRes.body.errors.length >= 3, 'Should catch multiple validation errors');
    console.log('  [OK] Registration validation properly rejected invalid payload');

    // 3. Auth - Valid Registration
    console.log('\nTest 3: POST /api/v1/auth/register (Valid user)...');
    const emailA = `dr_alice_${Date.now()}@example.com`;
    const regRes = await request(server, { path: '/api/v1/auth/register', method: 'POST' }, {
      name: 'Dr. Alice Walker',
      email: emailA,
      password: 'SecurePass123!',
      confirmPassword: 'SecurePass123!'
    });
    assert.strictEqual(regRes.status, 201);
    assert.strictEqual(regRes.body.success, true);
    console.log(`  [OK] User registered: ${emailA}`);

    // 4. Auth - Duplicate email
    console.log('\nTest 4: POST /api/v1/auth/register (Duplicate email rejection)...');
    const dupRes = await request(server, { path: '/api/v1/auth/register', method: 'POST' }, {
      name: 'Dr. Alice Clone',
      email: emailA,
      password: 'SecurePass123!',
      confirmPassword: 'SecurePass123!'
    });
    assert.strictEqual(dupRes.status, 409);
    console.log('  [OK] Duplicate registration rejected with 409 Conflict');

    // 5. Auth - Login
    console.log('\nTest 5: POST /api/v1/auth/login...');
    // Wrong password
    const badLogin = await request(server, { path: '/api/v1/auth/login', method: 'POST' }, {
      email: emailA,
      password: 'WrongPassword!'
    });
    assert.strictEqual(badLogin.status, 401);

    // Correct password
    const loginRes = await request(server, { path: '/api/v1/auth/login', method: 'POST' }, {
      email: emailA,
      password: 'SecurePass123!'
    });
    assert.strictEqual(loginRes.status, 200);
    assert(loginRes.body.data.token, 'Must return JWT token');
    const tokenA = loginRes.body.data.token;
    const userA = loginRes.body.data.user;
    console.log(`  [OK] Login successful — JWT issued for user ${userA.id}`);

    // 6. Protected route without token
    console.log('\nTest 6: Protected route without token (401 check)...');
    const noTokenRes = await request(server, { path: '/api/v1/auth/me' });
    assert.strictEqual(noTokenRes.status, 401);
    console.log('  [OK] Unauthorized request rejected with 401');

    // 7. GET /api/v1/auth/me with Bearer token
    console.log('\nTest 7: GET /api/v1/auth/me with Bearer token...');
    const meRes = await request(server, {
      path: '/api/v1/auth/me',
      headers: { Authorization: `Bearer ${tokenA}` }
    });
    assert.strictEqual(meRes.status, 200);
    assert.strictEqual(meRes.body.data.user.email, emailA);
    console.log(`  [OK] Authenticated user retrieved: ${meRes.body.data.user.name}`);

    // 8. User Profile GET and PUT
    console.log('\nTest 8: GET and PUT /api/v1/users/profile...');
    const getProfRes = await request(server, {
      path: '/api/v1/users/profile',
      headers: { Authorization: `Bearer ${tokenA}` }
    });
    assert.strictEqual(getProfRes.status, 200);

    const updateProfRes = await request(
      server,
      {
        path: '/api/v1/users/profile',
        method: 'PUT',
        headers: { Authorization: `Bearer ${tokenA}` }
      },
      {
        name: 'Dr. Alice Smith',
        gender: 'Female',
        age: 48
      }
    );
    assert.strictEqual(updateProfRes.status, 200);
    assert.strictEqual(updateProfRes.body.data.user.name, 'Dr. Alice Smith');
    assert.strictEqual(updateProfRes.body.data.profile.gender, 'Female');
    assert.strictEqual(Number(updateProfRes.body.data.profile.age), 48);
    console.log('  [OK] Profile updated and verified successfully');

    // 9. Model info endpoint
    console.log('\nTest 9: GET /api/v1/model/info...');
    const modelRes = await request(server, { path: '/api/v1/model/info' });
    assert.strictEqual(modelRes.status, 200);
    assert.strictEqual(modelRes.body.data.model.status, 'active');
    console.log(`  [OK] Active model info retrieved: ${modelRes.body.data.model.model_name}`);

    // 10. Assessment submission
    console.log('\nTest 10: POST /api/v1/assessments (Clinical feature submission)...');
    const validAssessment = {
      gender: 'Female',
      age: 67,
      hypertension: 1,
      heart_disease: 1,
      ever_married: 'Yes',
      work_type: 'Private',
      residence_type: 'Urban',
      avg_glucose_level: 215.8,
      bmi: 34.2,
      smoking_status: 'formerly smoked'
    };

    const submitRes = await request(
      server,
      {
        path: '/api/v1/assessments',
        method: 'POST',
        headers: { Authorization: `Bearer ${tokenA}` }
      },
      validAssessment
    );

    assert.strictEqual(submitRes.status, 201);
    assert(submitRes.body.data.assessment.id, 'Must return assessment ID');
    assert(submitRes.body.data.prediction.id, 'Must return prediction ID');
    assert.strictEqual(submitRes.body.data.prediction.risk_category, 'Higher Predicted Risk');
    const assessmentId = submitRes.body.data.assessment.id;
    console.log(`  [OK] Assessment and prediction recorded: ID=${assessmentId}, Risk=${submitRes.body.data.prediction.risk_category}`);

    // 11. User Assessment History
    console.log('\nTest 11: GET /api/v1/assessments (User history)...');
    const historyRes = await request(server, {
      path: '/api/v1/assessments',
      headers: { Authorization: `Bearer ${tokenA}` }
    });
    assert.strictEqual(historyRes.status, 200);
    assert(historyRes.body.data.assessments.length >= 1, 'History must contain assessment');
    console.log(`  [OK] Retrieved user assessment history (${historyRes.body.data.assessments.length} records)`);

    // 12. Single Assessment by ID
    console.log('\nTest 12: GET /api/v1/assessments/:id (Detail query)...');
    const detailRes = await request(server, {
      path: `/api/v1/assessments/${assessmentId}`,
      headers: { Authorization: `Bearer ${tokenA}` }
    });
    assert.strictEqual(detailRes.status, 200);
    assert(detailRes.body.data.prediction.shap_values, 'Must include SHAP values');
    console.log('  [OK] Detailed assessment & SHAP values retrieved');

    // 13. Security: Cross-user access check (User B cannot view User A's assessment)
    console.log('\nTest 13: Cross-user authorization check (403 Forbidden)...');
    // Register User B
    const emailB = `dr_bob_${Date.now()}@example.com`;
    await request(server, { path: '/api/v1/auth/register', method: 'POST' }, {
      name: 'Dr. Bob Johnson',
      email: emailB,
      password: 'SecurePass123!',
      confirmPassword: 'SecurePass123!'
    });
    const loginB = await request(server, { path: '/api/v1/auth/login', method: 'POST' }, {
      email: emailB,
      password: 'SecurePass123!'
    });
    const tokenB = loginB.body.data.token;

    // User B attempts to access User A's assessment
    const forbiddenRes = await request(server, {
      path: `/api/v1/assessments/${assessmentId}`,
      headers: { Authorization: `Bearer ${tokenB}` }
    });
    assert.strictEqual(forbiddenRes.status, 403, 'Cross-user access must return 403');
    console.log('  [OK] Unauthorized cross-user data access correctly rejected with 403');

    // 14. 404 handler check
    console.log('\nTest 14: 404 handler for undefined route...');
    const notFoundRes = await request(server, { path: '/api/v1/nonexistent' });
    assert.strictEqual(notFoundRes.status, 404);
    console.log('  [OK] Undefined endpoint correctly returns 404');

    console.log('\n====================================================');
    console.log('  [ALL API INTEGRATION TESTS PASSED SUCCESSFULLY!]');
    console.log('====================================================\n');
  } finally {
    server.close();
  }
}

runApiTests().catch((err) => {
  console.error('\n[API TEST SUITE FAILED]:', err);
  process.exit(1);
});
