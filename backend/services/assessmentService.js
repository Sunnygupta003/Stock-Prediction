/**
 * NeuroGuard — Assessment Business Logic Service
 * 
 * Orchestrates clinical assessment submission, calling ML service, and persistence.
 */

const assessmentRepository = require('../storage/assessmentRepository');
const predictionRepository = require('../storage/predictionRepository');
const modelRepository = require('../storage/modelRepository');
const mlClientService = require('./mlClientService');

class AssessmentService {
  /**
   * Submit an assessment, generate an ML prediction, and persist both records
   */
  async submitAssessment(userId, features) {
    if (!userId) {
      throw new Error('User ID is required to submit an assessment.');
    }

    // 1. Get requested or active model from registry
    const selectedModel = features.model
      ? (await modelRepository.findByName(features.model)) || (await modelRepository.getActiveModel())
      : await modelRepository.getActiveModel();
    const modelId = selectedModel ? selectedModel.id : null;

    // 2. Call ML Service
    const mlResult = await mlClientService.predict(features);

    // 3. Persist Assessment in Excel
    const assessment = await assessmentRepository.create({
      user_id: userId,
      patient_id: userId,
      patient_code: features.patient_code || '',
      gender: features.gender,
      age: features.age,
      hypertension: features.hypertension,
      heart_disease: features.heart_disease,
      ever_married: features.ever_married,
      work_type: features.work_type,
      residence_type: features.Residence_type || features.residence_type,
      avg_glucose_level: features.avg_glucose_level,
      bmi: features.bmi,
      smoking_status: features.smoking_status,
      notes: features.notes || ''
    });

    // 4. Persist Prediction in Excel
    const predictionRecord = await predictionRepository.create({
      assessment_id: assessment.id,
      model_id: modelId,
      prediction: mlResult.prediction,
      probability: mlResult.probability,
      risk_category: mlResult.risk_category,
      shap_values: mlResult.shap_values,
      all_models: mlResult.all_models || []
    });

    return {
      assessment,
      prediction: {
        id: predictionRecord.id,
        prediction: mlResult.prediction,
        probability: mlResult.probability,
        risk_category: mlResult.risk_category,
        model_name: mlResult.model_name || (selectedModel ? selectedModel.model_name : 'lightgbm'),
        model_version: mlResult.model_version || (selectedModel ? selectedModel.version : 'v1'),
        shap_values: mlResult.shap_values,
        all_models: mlResult.all_models || []
      }
    };
  }

  /**
   * Get all assessments for a user with risk summary
   */
  async getUserAssessments(userId) {
    const history = await predictionRepository.findByUserId(userId);
    return history.map((item) => ({
      id: item.assessment_id,
      assessment_id: item.assessment_id,
      created_at: item.created_at,
      prediction: item.prediction,
      probability: item.probability,
      risk_category: item.risk_category,
      model_version: item.model_id ? 'v1' : 'v1',
      shap_values: item.shap_values,
      assessment: item.assessment
    }));
  }

  /**
   * Get detailed assessment and prediction by assessment UUID (with ownership check)
   */
  async getAssessmentById(assessmentId, requestingUser) {
    const assessment = await assessmentRepository.findById(assessmentId);
    if (!assessment) {
      const error = new Error('Assessment not found');
      error.statusCode = 404;
      throw error;
    }

    const userId = typeof requestingUser === 'object' ? requestingUser.id : requestingUser;
    if (String(assessment.user_id) !== String(userId)) {
      const error = new Error('Unauthorized to view this assessment');
      error.statusCode = 403;
      throw error;
    }

    const prediction = await predictionRepository.findByAssessmentId(assessmentId);

    return {
      assessment,
      prediction: prediction || null
    };
  }

  /**
   * Delete an assessment by ID (with ownership check)
   */
  async deleteAssessment(assessmentId, userId) {
    const assessment = await assessmentRepository.findById(assessmentId);
    if (!assessment) {
      const error = new Error('Assessment not found');
      error.statusCode = 404;
      throw error;
    }

    if (String(assessment.user_id) !== String(userId)) {
      const error = new Error('Unauthorized to delete this assessment');
      error.statusCode = 403;
      throw error;
    }

    return await assessmentRepository.delete(assessmentId);
  }

  /**
   * Get aggregated KPI and trend statistics for dashboard
   */
  async getUserStats(userId) {
    const history = await this.getUserAssessments(userId);
    const totalAssessments = history.length;

    if (totalAssessments === 0) {
      return {
        totalAssessments: 0,
        latestRiskPercent: 0,
        latestRiskCategory: 'No Assessments',
        dominantRiskFactor: 'None',
        riskTrend: 'stable',
        trendDelta: 0,
        timeline: [],
        factorRadar: [],
        distribution: { lower: 0, moderate: 0, higher: 0 }
      };
    }

    // Sorted descending by created_at
    const latest = history[0];
    const previous = history.length > 1 ? history[1] : null;

    const latestRiskPercent = Math.round(Number(latest.probability) * 1000) / 10;
    const prevRiskPercent = previous ? Math.round(Number(previous.probability) * 1000) / 10 : latestRiskPercent;
    const delta = Math.round((latestRiskPercent - prevRiskPercent) * 10) / 10;

    let riskTrend = 'stable';
    if (delta > 0.5) riskTrend = 'up';
    else if (delta < -0.5) riskTrend = 'down';

    // Find dominant risk factor from latest shap values or clinical factors
    let dominantRiskFactor = 'Age';
    let maxImpact = -Infinity;
    const factorRadar = [];

    if (latest.shap_values && typeof latest.shap_values === 'object') {
      const shapMap = latest.shap_values;
      const factorLabels = {
        age: 'Age',
        avg_glucose_level: 'Blood Glucose',
        bmi: 'BMI / Weight',
        hypertension: 'Hypertension',
        heart_disease: 'Heart Disease',
        smoking_status: 'Smoking',
        work_type: 'Work Strain',
        Residence_type: 'Environment',
        ever_married: 'Marital Status',
        gender: 'Gender'
      };

      for (const [key, val] of Object.entries(shapMap)) {
        const numVal = Number(val) || 0;
        const label = factorLabels[key] || key;
        if (numVal > maxImpact) {
          maxImpact = numVal;
          dominantRiskFactor = label;
        }
        factorRadar.push({
          factor: label,
          impact: Math.round(Math.abs(numVal) * 100) / 100,
          rawImpact: numVal
        });
      }
    }

    if (factorRadar.length === 0 && latest.assessment) {
      if (latest.assessment.age >= 60) dominantRiskFactor = 'Advanced Age';
      else if (latest.assessment.hypertension === 1) dominantRiskFactor = 'Hypertension';
      else if (latest.assessment.avg_glucose_level >= 140) dominantRiskFactor = 'Elevated Glucose';
      else if (latest.assessment.bmi >= 30) dominantRiskFactor = 'High BMI';
      else if (latest.assessment.smoking_status === 'smokes') dominantRiskFactor = 'Smoking';
    }

    // Chronological timeline for area/line chart
    const timeline = [...history]
      .reverse()
      .map((item, idx) => ({
        index: idx + 1,
        date: new Date(item.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        fullDate: item.created_at,
        riskScore: Math.round(Number(item.probability) * 1000) / 10,
        riskCategory: item.risk_category
      }));

    // Distribution
    const distribution = { lower: 0, moderate: 0, higher: 0 };
    history.forEach((h) => {
      const cat = (h.risk_category || '').toLowerCase();
      if (cat.includes('lower') || h.probability < 0.2) distribution.lower++;
      else if (cat.includes('moderate') || (h.probability >= 0.2 && h.probability < 0.5)) distribution.moderate++;
      else distribution.higher++;
    });

    return {
      totalAssessments,
      latestRiskPercent,
      latestRiskCategory: latest.risk_category,
      dominantRiskFactor,
      riskTrend,
      trendDelta: delta,
      timeline,
      factorRadar: factorRadar.slice(0, 6),
      distribution
    };
  }

  /**
   * Get full report data for PDF or clinical print view
   */
  async getAssessmentReport(assessmentId, requestingUser) {
    const data = await this.getAssessmentById(assessmentId, requestingUser);
    const { assessment, prediction } = data;

    const probPercent = (prediction.probability * 100).toFixed(1);

    // Build evidence-based clinical recommendations
    const recommendations = [];
    if (assessment.avg_glucose_level >= 140) {
      recommendations.push({
        category: 'Endocrine',
        priority: 'High',
        title: 'Glycemic Optimization & HbA1c Evaluation',
        guideline: 'Average glucose exceeds 140 mg/dL. Consider formal fasting HbA1c screening and maintain a low-glycemic Mediterranean-style diet.'
      });
    }
    if (assessment.hypertension === 1) {
      recommendations.push({
        category: 'Cardiovascular',
        priority: 'High',
        title: 'Blood Pressure Management',
        guideline: 'Active hypertension detected. Monitor BP twice daily with an automated cuff and keep a log for your records toward a target BP < 130/80 mmHg.'
      });
    }
    if (assessment.smoking_status === 'smokes' || assessment.smoking_status === 'formerly smoked') {
      recommendations.push({
        category: 'Pulmonary / Vascular',
        priority: 'Medium',
        title: 'Vascular Protection & Tobacco Avoidance',
        guideline: 'Nicotine causes endothelial inflammation and arterial stiffening. Structured cessation coaching reduces recurrent cerebrovascular risk.'
      });
    }
    if (assessment.bmi >= 30) {
      recommendations.push({
        category: 'Metabolic',
        priority: 'Medium',
        title: 'Weight Optimization & Aerobic Conditioning',
        guideline: 'BMI indicates metabolic strain. Target 150 minutes weekly of moderate-intensity aerobic exercise (e.g. brisk walking, cycling).'
      });
    }
    if (recommendations.length === 0) {
      recommendations.push({
        category: 'Preventive Wellness',
        priority: 'Low',
        title: 'Routine Health Maintenance',
        guideline: 'Clinical biomarkers indicate low baseline vulnerability. Continue annual preventative check-ups and balanced hydration.'
      });
    }

    return {
      reportId: `NRG-${assessment.id.slice(0, 8).toUpperCase()}`,
      generatedAt: new Date().toISOString(),
      assessment,
      prediction: {
        ...prediction,
        probabilityPercent: probPercent
      },
      recommendations,
      disclaimer: 'Statistical estimate from an educational machine-learning screening model. Not a definitive medical diagnosis. In case of acute stroke symptoms, immediately call emergency services (112 / 911).'
    };
  }
}

module.exports = new AssessmentService();
