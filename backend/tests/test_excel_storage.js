/**
 * NeuroGuard — Comprehensive Excel Storage Test Suite
 * 
 * Tests:
 * 1. Storage bootstrapping and active model seeding
 * 2. User CRUD, bcrypt hashing, and duplicate email constraint
 * 3. Profile CRUD and 1:1 user linkage
 * 4. Assessment insertion with full 10 features
 * 5. Prediction storage and SHAP attribution serialization
 * 6. User assessment + prediction history joins
 * 7. Model registry lifecycle and active model constraint
 * 8. Concurrency stress test: 10 parallel writes under mutex
 */

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

const { initStorage } = require('../storage/initStorage');
const userRepository = require('../storage/userRepository');
const profileRepository = require('../storage/profileRepository');
const assessmentRepository = require('../storage/assessmentRepository');
const predictionRepository = require('../storage/predictionRepository');
const modelRepository = require('../storage/modelRepository');
const { excelStorage } = require('../services/excelStorageService');

async function runTests() {
  console.log('====================================================');
  console.log('  NeuroGuard — Excel Storage Test Suite');
  console.log('====================================================\n');

  // 1. Initialization
  console.log('Test 1: Initializing Storage...');
  await initStorage();

  const files = ['users.xlsx', 'profiles.xlsx', 'assessments.xlsx', 'predictions.xlsx', 'model_registry.xlsx'];
  for (const f of files) {
    const p = path.join(excelStorage.storageDir, f);
    assert(fs.existsSync(p), `Missing file: ${f}`);
    console.log(`  [OK] Verified file exists: ${f}`);
  }

  // 2. Active model check
  console.log('\nTest 2: Verifying Active Model Registry...');
  const activeModel = await modelRepository.getActiveModel();
  assert(activeModel, 'Active model must exist');
  assert.strictEqual(activeModel.status, 'active');
  assert.strictEqual(activeModel.model_name, 'stroke_model');
  assert(activeModel.metrics.roc_auc > 0.8, 'ROC-AUC should be > 0.8');
  console.log(`  [OK] Active model: ${activeModel.model_name} ${activeModel.version} (ROC-AUC: ${activeModel.metrics.roc_auc})`);

  // 3. User Repository
  console.log('\nTest 3: Testing User Repository...');
  const testEmail = `test_${Date.now()}@example.com`;
  const user = await userRepository.create({
    name: 'Dr. Jane Doe',
    email: testEmail,
    password: 'SecurePassword123!'
  });

  assert(user.id, 'User must have an ID');
  assert.strictEqual(user.name, 'Dr. Jane Doe');
  assert.strictEqual(user.email, testEmail);
  assert.strictEqual(user.password_hash, undefined, 'password_hash must NOT be exposed');
  console.log(`  [OK] User created: ${user.id} (${user.email})`);

  // Verify password with findByEmail
  const userWithPassword = await userRepository.findByEmail(testEmail);
  assert(userWithPassword.password_hash, 'Internal findByEmail should have password_hash');
  const passwordValid = await bcrypt.compare('SecurePassword123!', userWithPassword.password_hash);
  assert(passwordValid, 'Bcrypt password compare must succeed');
  console.log('  [OK] Bcrypt password hashing verified successfully');

  // Verify duplicate email constraint
  try {
    await userRepository.create({
      name: 'Duplicate Jane',
      email: testEmail,
      password: 'AnotherPassword!'
    });
    assert.fail('Duplicate email should have thrown an error');
  } catch (err) {
    assert(err.message.includes('already exists'), 'Expected duplicate email error');
    console.log('  [OK] Duplicate email correctly rejected with 409');
  }

  // Verify user update
  const updatedUser = await userRepository.update(user.id, { name: 'Dr. Jane Smith' });
  assert.strictEqual(updatedUser.name, 'Dr. Jane Smith');
  console.log('  [OK] User name update verified');

  // 4. Profile Repository
  console.log('\nTest 4: Testing Profile Repository...');
  const profile = await profileRepository.create({
    user_id: user.id,
    gender: 'Female',
    age: 42
  });
  assert(profile.id, 'Profile must have ID');
  assert.strictEqual(String(profile.user_id), String(user.id));
  assert.strictEqual(Number(profile.age), 42);
  console.log(`  [OK] Profile created: Gender=${profile.gender}, Age=${profile.age}`);

  // Update profile
  const updatedProfile = await profileRepository.update(user.id, { age: 43 });
  assert.strictEqual(Number(updatedProfile.age), 43);
  console.log('  [OK] Profile update verified (Age updated to 43)');

  // 5. Assessment Repository
  console.log('\nTest 5: Testing Assessment Repository...');
  const assessment = await assessmentRepository.create({
    user_id: user.id,
    gender: 'Female',
    age: 67,
    hypertension: 1,
    heart_disease: 0,
    ever_married: 'Yes',
    work_type: 'Private',
    residence_type: 'Urban',
    avg_glucose_level: 195.2,
    bmi: 32.4,
    smoking_status: 'formerly smoked'
  });
  assert(assessment.id, 'Assessment must have ID');
  assert.strictEqual(Number(assessment.hypertension), 1);
  assert.strictEqual(Number(assessment.avg_glucose_level), 195.2);
  console.log(`  [OK] Assessment recorded with 10 features: ID=${assessment.id}`);

  // 6. Prediction Repository
  console.log('\nTest 6: Testing Prediction Repository...');
  const prediction = await predictionRepository.create({
    assessment_id: assessment.id,
    model_id: activeModel.id,
    prediction: 1,
    probability: 0.742,
    risk_category: 'Higher Predicted Risk',
    shap_values: {
      age: 1.84,
      avg_glucose_level: 0.52,
      hypertension: 0.41,
      bmi: 0.08
    }
  });
  assert(prediction.id, 'Prediction must have ID');
  assert.strictEqual(Number(prediction.prediction), 1);
  assert.strictEqual(Number(prediction.probability), 0.742);
  assert.strictEqual(prediction.risk_category, 'Higher Predicted Risk');
  console.log(`  [OK] Prediction stored: Risk=${prediction.risk_category}, Prob=${prediction.probability}`);

  // Verify joined history query
  console.log('\nTest 7: Testing User History (Joined Assessments & Predictions)...');
  const history = await predictionRepository.findByUserId(user.id);
  assert.strictEqual(history.length, 1, 'Should find 1 prediction for this user');
  assert(history[0].assessment, 'Prediction must have joined assessment object');
  assert.strictEqual(history[0].assessment.gender, 'Female');
  assert.strictEqual(history[0].shap_values.age, 1.84, 'SHAP values must be parsed JSON');
  console.log(`  [OK] History joined successfully: Assessment ID=${history[0].assessment.id}, Prediction ID=${history[0].id}`);

  // 7. Model Lifecycle Test
  console.log('\nTest 8: Testing Model Registry Lifecycle...');
  const newModel = await modelRepository.create({
    model_name: 'stroke_model',
    version: 'v2-experimental',
    algorithm: 'XGBoost',
    dataset_version: 'fedesoriano_v1',
    feature_version: 'features_v1',
    metrics: { roc_auc: 0.865 },
    status: 'candidate'
  });
  assert.strictEqual(newModel.status, 'candidate');
  console.log(`  [OK] Candidate model created: ${newModel.version}`);

  // Promote new model to active
  await modelRepository.updateStatus(newModel.id, 'active');
  const currentActive = await modelRepository.getActiveModel();
  assert.strictEqual(String(currentActive.id), String(newModel.id), 'New model should now be active');

  // Verify previous model was retired
  const previousModel = await modelRepository.findById(activeModel.id);
  assert.strictEqual(previousModel.status, 'retired', 'Previous model must be transitioned to retired');
  console.log(`  [OK] Active model updated to ${currentActive.version}, previous model retired`);

  // Restore activeModel to v1 for system consistency
  await modelRepository.updateStatus(activeModel.id, 'active');
  console.log('  [OK] Restored model v1 to active status');

  // 8. Concurrency Test
  console.log('\nTest 9: Testing Concurrency Safety (10 Parallel Writes under Mutex)...');
  const parallelTasks = Array.from({ length: 10 }, (_, i) => {
    return assessmentRepository.create({
      user_id: user.id,
      gender: 'Male',
      age: 50 + i,
      hypertension: 0,
      heart_disease: 0,
      ever_married: 'No',
      work_type: 'Private',
      residence_type: 'Rural',
      avg_glucose_level: 100 + i,
      bmi: 25.0 + i,
      smoking_status: 'never smoked'
    });
  });

  const parallelResults = await Promise.all(parallelTasks);
  assert.strictEqual(parallelResults.length, 10, 'All 10 parallel inserts must resolve');

  // Confirm row count in Excel file
  const userAssessments = await assessmentRepository.findByUserId(user.id);
  // 1 initial + 10 parallel = 11
  assert.strictEqual(userAssessments.length, 11, 'All 11 assessments must be stored without race conditions');
  console.log(`  [OK] Concurrency stress test passed: 10 parallel writes serialized cleanly (Total: ${userAssessments.length} rows)`);

  console.log('\n====================================================');
  console.log('  [ALL TESTS PASSED SUCCESSFULLY!]');
  console.log('====================================================\n');
}

runTests().catch((err) => {
  console.error('\n[TEST SUITE FAILED]:', err);
  process.exit(1);
});
