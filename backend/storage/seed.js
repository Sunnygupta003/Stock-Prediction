/**
 * NeuroGuard — Comprehensive Database Seeder
 * 
 * Seeds:
 * - Persistent counters initialized to NG-P-000006 and NG-D-000003
 * - 3 Doctors with complete clinical credentials and schedules
 * - 6 Patients across age, risk tiers, and consent states (including 1 revoked consent for test)
 * - Longitudinal assessments with authentic ML predictions and SHAP distributions
 * - Clinical physician impressions & progress notes
 * - Transparent access audit logs
 * - Upcoming and past telemedicine consultation appointments
 */

const { initStorage } = require('./initStorage');
const { excelStorage } = require('../services/excelStorageService');
const userRepository = require('./userRepository');
const patientRepository = require('./patientRepository');
const doctorRepository = require('./doctorRepository');
const doctorNoteRepository = require('./doctorNoteRepository');
const accessLogRepository = require('./accessLogRepository');
const appointmentRepository = require('./appointmentRepository');
const notificationRepository = require('./notificationRepository');
const assessmentRepository = require('./assessmentRepository');
const assessmentService = require('../services/assessmentService');
const counterRepository = require('./counterRepository');
const messageRepository = require('./messageRepository');

async function seedDatabase() {
  console.log('\n======================================================');
  console.log('🌱 [NeuroGuard Seeder] Starting database population...');
  console.log('======================================================\n');

  // 1. Ensure all workbooks exist
  await initStorage();

  // 2. Clear existing dynamic tables to start fresh and clean
  const tablesToClear = ['users', 'patients', 'doctors', 'assessments', 'predictions', 'doctor_notes', 'access_logs', 'notifications', 'appointments', 'messages', 'counters'];
  for (const table of tablesToClear) {
    try {
      await excelStorage.clearTable(table);
    } catch (e) {
      console.warn(`Could not clear table ${table}:`, e.message);
    }
  }

  // 3. Reset persistent counters under mutex
  await counterRepository.setCounter('patient', 6);
  await counterRepository.setCounter('doctor', 3);

  console.log('[OK] Reset counters sheet to patient: 6, doctor: 3');

  // 4. Seed Doctors
  console.log('\n--- Seeding 3 Clinical Doctors ---');
  const weeklyAvailability1 = {
    mon: [{ start: '09:00', end: '13:00' }, { start: '14:00', end: '18:00' }],
    tue: [{ start: '09:00', end: '13:00' }, { start: '14:00', end: '18:00' }],
    wed: [{ start: '09:00', end: '13:00' }, { start: '14:00', end: '18:00' }],
    thu: [{ start: '09:00', end: '13:00' }, { start: '14:00', end: '18:00' }],
    fri: [{ start: '09:00', end: '13:00' }, { start: '14:00', end: '18:00' }],
    sat: [{ start: '10:00', end: '13:00' }, { start: '14:00', end: '16:00' }]
  };

  const weeklyAvailability2 = {
    mon: [{ start: '09:30', end: '13:30' }, { start: '14:30', end: '17:30' }],
    tue: [{ start: '09:30', end: '13:30' }, { start: '14:30', end: '17:30' }],
    wed: [{ start: '09:30', end: '13:30' }, { start: '14:30', end: '17:30' }],
    thu: [{ start: '09:30', end: '13:30' }, { start: '14:30', end: '17:30' }],
    fri: [{ start: '09:30', end: '13:30' }, { start: '14:30', end: '17:30' }],
    sat: [{ start: '10:00', end: '14:00' }]
  };

  const weeklyAvailability3 = {
    mon: [{ start: '10:00', end: '13:00' }, { start: '14:00', end: '19:00' }],
    tue: [{ start: '10:00', end: '13:00' }, { start: '14:00', end: '19:00' }],
    wed: [{ start: '10:00', end: '13:00' }, { start: '14:00', end: '19:00' }],
    thu: [{ start: '10:00', end: '13:00' }, { start: '14:00', end: '19:00' }],
    fri: [{ start: '10:00', end: '13:00' }, { start: '14:00', end: '19:00' }],
    sat: [{ start: '09:00', end: '13:00' }]
  };

  const doctorDefs = [
    {
      code: 'NG-D-000001',
      name: 'Dr. Sarah Jensen, MD',
      email: 'demo.doc1@neuroguard.com',
      password: 'Password@123',
      specialization: 'Cerebrovascular Neurologist',
      hospital: 'Mayo Clinic Stroke Center',
      experience_years: 14,
      fee: 120,
      bio: 'Board-certified Vascular Neurologist specializing in acute stroke intervention and secondary ischemic prevention.',
      rating: 4.96,
      avatar: '/images/doctor_sarah.jpg',
      availability: weeklyAvailability1,
      slot_minutes: 30,
      consultation_modes: ['video', 'in-person', 'audio', 'chat']
    },
    {
      code: 'NG-D-000002',
      name: 'Dr. Marcus Vance, MD, FACC',
      email: 'demo.doc2@neuroguard.com',
      password: 'Password@123',
      specialization: 'Cardiologist & Neurovascular Specialist',
      hospital: 'Johns Hopkins Medicine',
      experience_years: 11,
      fee: 110,
      bio: 'Cardiovascular researcher focused on cardioembolic stroke mechanisms, atrial fibrillation, and hypertensive vascular remodeling.',
      rating: 4.92,
      avatar: '/images/doctor_marcus.jpg',
      availability: weeklyAvailability2,
      slot_minutes: 30,
      consultation_modes: ['video', 'in-person', 'audio']
    },
    {
      code: 'NG-D-000003',
      name: 'Dr. Priya Sharma, MBBS, MD',
      email: 'demo.doc3@neuroguard.com',
      password: 'Password@123',
      specialization: 'Preventive Neurologist & Physician',
      hospital: 'All India Institute of Medical Sciences (AIIMS)',
      experience_years: 8,
      fee: 85,
      bio: 'Dedicated to community stroke prevention, lifestyle neuro-protection, and metabolic optimization for high-risk cohorts.',
      rating: 4.88,
      avatar: '/images/doctor_priya.jpg',
      availability: weeklyAvailability3,
      slot_minutes: 30,
      consultation_modes: ['video', 'audio', 'chat', 'in-person']
    }
  ];

  const doctors = [];
  for (const doc of doctorDefs) {
    const user = await userRepository.create({
      code: doc.code,
      name: doc.name,
      email: doc.email,
      password: doc.password,
      role: 'doctor',
      avatar: doc.avatar
    });

    const docProfile = await doctorRepository.create({
      user_id: user.id,
      doctor_code: doc.code,
      specialization: doc.specialization,
      registration_no: `MCI-${Math.floor(100000 + Math.random() * 900000)}`,
      hospital: doc.hospital,
      experience_years: doc.experience_years,
      fee: doc.fee,
      bio: doc.bio,
      rating: doc.rating,
      availability: doc.availability,
      slot_minutes: doc.slot_minutes,
      consultation_modes: doc.consultation_modes,
      verified: true
    });

    doctors.push({ user, profile: docProfile });
    console.log(`[OK] Doctor Seeded: ${doc.code} — ${doc.name} (${doc.email})`);
  }

  // 5. Seed Patients
  console.log('\n--- Seeding 6 Patients with Clinical Histories ---');
  const patientDefs = [
    {
      code: 'NG-P-000001',
      name: 'Robert Chen',
      email: 'demo.patient1@neuroguard.com',
      password: 'Password@123',
      age: 67,
      gender: 'Male',
      blood_group: 'O+',
      emergency_contact: '+1 (555) 234-5678',
      consent: true,
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80',
      assessments: [
        { age: 67, gender: 'Male', hypertension: 1, heart_disease: 1, ever_married: 'Yes', work_type: 'Private', Residence_type: 'Urban', avg_glucose_level: 215.4, bmi: 32.8, smoking_status: 'smokes', notes: 'Initial assessment following acute hypertensive emergency.' },
        { age: 67, gender: 'Male', hypertension: 1, heart_disease: 1, ever_married: 'Yes', work_type: 'Private', Residence_type: 'Urban', avg_glucose_level: 198.0, bmi: 32.1, smoking_status: 'formerly smoked', notes: 'Follow-up 60 days later; initiated ACE inhibitors and smoking cessation.' },
        { age: 67, gender: 'Male', hypertension: 1, heart_disease: 0, ever_married: 'Yes', work_type: 'Private', Residence_type: 'Urban', avg_glucose_level: 165.2, bmi: 31.4, smoking_status: 'never smoked', notes: 'Quarterly review; glucose improving on Metformin therapy.' }
      ]
    },
    {
      code: 'NG-P-000002',
      name: 'Elena Rostova',
      email: 'demo.patient2@neuroguard.com',
      password: 'Password@123',
      age: 54,
      gender: 'Female',
      blood_group: 'A+',
      emergency_contact: '+1 (555) 456-7890',
      consent: true,
      avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=300&q=80',
      assessments: [
        { age: 54, gender: 'Female', hypertension: 0, heart_disease: 1, ever_married: 'Yes', work_type: 'Self-employed', Residence_type: 'Rural', avg_glucose_level: 148.5, bmi: 27.8, smoking_status: 'never smoked', notes: 'Post-cardiac stent monitoring.' },
        { age: 54, gender: 'Female', hypertension: 0, heart_disease: 1, ever_married: 'Yes', work_type: 'Self-employed', Residence_type: 'Rural', avg_glucose_level: 135.0, bmi: 26.9, smoking_status: 'never smoked', notes: 'Adherence to cardiac rehabilitation program confirmed.' }
      ]
    },
    {
      code: 'NG-P-000003',
      name: 'David Kim',
      email: 'demo.patient3@neuroguard.com',
      password: 'Password@123',
      age: 42,
      gender: 'Male',
      blood_group: 'B+',
      emergency_contact: '+1 (555) 789-0123',
      consent: true,
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=300&q=80',
      assessments: [
        { age: 42, gender: 'Male', hypertension: 0, heart_disease: 0, ever_married: 'Yes', work_type: 'Govt_job', Residence_type: 'Urban', avg_glucose_level: 96.4, bmi: 23.7, smoking_status: 'never smoked', notes: 'Annual executive preventative screening.' }
      ]
    },
    {
      code: 'NG-P-000004',
      name: 'Maria Santos',
      email: 'demo.patient4@neuroguard.com',
      password: 'Password@123',
      age: 72,
      gender: 'Female',
      blood_group: 'AB+',
      emergency_contact: '+1 (555) 890-1234',
      consent: true,
      avatar: 'https://images.unsplash.com/photo-1581579438747-1dc8d17bbce4?auto=format&fit=crop&w=300&q=80',
      assessments: [
        { age: 72, gender: 'Female', hypertension: 1, heart_disease: 1, ever_married: 'Yes', work_type: 'Self-employed', Residence_type: 'Urban', avg_glucose_level: 228.6, bmi: 34.5, smoking_status: 'smokes', notes: 'High-risk geriatric surveillance. High blood pressure.' },
        { age: 72, gender: 'Female', hypertension: 1, heart_disease: 1, ever_married: 'Yes', work_type: 'Self-employed', Residence_type: 'Urban', avg_glucose_level: 210.0, bmi: 33.8, smoking_status: 'formerly smoked', notes: 'Follow-up with home health nurse.' }
      ]
    },
    {
      code: 'NG-P-000005',
      name: 'Aisha Patel',
      email: 'demo.patient5@neuroguard.com',
      password: 'Password@123',
      age: 33,
      gender: 'Female',
      blood_group: 'O-',
      emergency_contact: '+1 (555) 901-2345',
      consent: true,
      avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=300&q=80',
      assessments: [
        { age: 33, gender: 'Female', hypertension: 0, heart_disease: 0, ever_married: 'No', work_type: 'Private', Residence_type: 'Urban', avg_glucose_level: 89.1, bmi: 21.4, smoking_status: 'never smoked', notes: 'Baseline wellness screen.' }
      ]
    },
    {
      code: 'NG-P-000006',
      name: 'James Walker',
      email: 'demo.patient6@neuroguard.com',
      password: 'Password@123',
      age: 61,
      gender: 'Male',
      blood_group: 'A-',
      emergency_contact: '+1 (555) 012-3456',
      consent: false, // EXPLICITLY REVOKED CONSENT FOR ACCESS-TESTING
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80',
      assessments: [
        { age: 61, gender: 'Male', hypertension: 1, heart_disease: 0, ever_married: 'Yes', work_type: 'Private', Residence_type: 'Rural', avg_glucose_level: 168.0, bmi: 29.5, smoking_status: 'smokes', notes: 'Self-administered screening. Patient opted out of provider data sharing.' }
      ]
    }
  ];

  const patients = [];
  for (const pat of patientDefs) {
    const user = await userRepository.create({
      code: pat.code,
      name: pat.name,
      email: pat.email,
      password: pat.password,
      role: 'patient',
      avatar: pat.avatar
    });

    const patProfile = await patientRepository.create({
      user_id: user.id,
      patient_code: pat.code,
      age: pat.age,
      gender: pat.gender,
      blood_group: pat.blood_group,
      emergency_contact: pat.emergency_contact,
      data_sharing_consent: pat.consent
    });

    patients.push({ user, profile: patProfile, def: pat });

    // Submit historical assessments
    for (const assess of pat.assessments) {
      try {
        await assessmentService.submitAssessment(user.id, assess);
      } catch (err) {
        console.warn(`[WARN] Assessment submission error for ${pat.code}:`, err.message);
      }
    }

    console.log(`[OK] Patient Seeded: ${pat.code} — ${pat.name} (${pat.email}) | Consent: ${pat.consent}`);
  }

  // 6. Seed Physician Notes & Audit Logs
  console.log('\n--- Seeding Doctor Notes & Audit Access Logs ---');
  const doc1 = doctors[0]; // Dr. Sarah Jensen
  const doc2 = doctors[1]; // Dr. Marcus Vance
  const pat1 = patients[0]; // Robert Chen
  const pat2 = patients[1]; // Elena Rostova
  const pat4 = patients[3]; // Maria Santos

  // Dr. Sarah Jensen notes on Robert Chen
  await doctorNoteRepository.create({
    doctor_id: doc1.profile.id,
    doctor_code: doc1.profile.doctor_code,
    doctor_name: doc1.user.name,
    patient_id: pat1.profile.id,
    patient_code: pat1.profile.patient_code,
    clinical_impression: 'Uncontrolled essential hypertension with secondary elevated blood glucose. High stroke screening risk index.',
    note: 'Prescribed Lisinopril 20mg daily and Metformin 500mg BID. Strongly advised continuous BP log and daily brisk walking for 30 minutes. Schedule carotid Doppler ultrasound if systolic exceeds 160 mmHg.',
    follow_up_date: '2026-11-15'
  });

  // Dr. Marcus Vance notes on Elena Rostova
  await doctorNoteRepository.create({
    doctor_id: doc2.profile.id,
    doctor_code: doc2.profile.doctor_code,
    doctor_name: doc2.user.name,
    patient_id: pat2.profile.id,
    patient_code: pat2.profile.patient_code,
    clinical_impression: 'Post-stent cardioembolic risk review. Moderate composite stroke screening probability.',
    note: 'Platelet aggregation therapy (Clopidogrel 75mg) well tolerated. Echocardiogram displays stable ejection fraction (52%). Continue routine exercise regimen and Mediterranean dietary protocol.',
    follow_up_date: '2026-11-20'
  });

  // Audit Logs: Doctor accesses
  await accessLogRepository.logAccess({
    doctor_id: doc1.profile.id,
    doctor_code: doc1.profile.doctor_code,
    doctor_name: doc1.user.name,
    specialization: doc1.profile.specialization,
    patient_id: pat1.profile.id,
    patient_code: pat1.profile.patient_code,
    action: 'Comprehensive Stroke Risk Assessment & Longitudinal Review'
  });

  await accessLogRepository.logAccess({
    doctor_id: doc2.profile.id,
    doctor_code: doc2.profile.doctor_code,
    doctor_name: doc2.user.name,
    specialization: doc2.profile.specialization,
    patient_id: pat2.profile.id,
    patient_code: pat2.profile.patient_code,
    action: 'Cardiovascular Risk Stratification & Stent Follow-up'
  });

  await accessLogRepository.logAccess({
    doctor_id: doc1.profile.id,
    doctor_code: doc1.profile.doctor_code,
    doctor_name: doc1.user.name,
    specialization: doc1.profile.specialization,
    patient_id: pat4.profile.id,
    patient_code: pat4.profile.patient_code,
    action: 'Emergency Geriatric Tele-consultation Referral'
  });

  console.log('[OK] Seeded 2 Physician Notes and 3 Access Audit Logs');

  // 7. Seed Appointments (Pending, Confirmed, Completed, Cancelled, and Shared Report with Revoked Consent)
  console.log('\n--- Seeding Telemedicine Appointments ---');
  const pat3 = patients[2]; // David Kim
  const pat6 = patients[5]; // James Walker (revoked consent)
  const doc3 = doctors[2];  // Dr. Priya Sharma

  const pat1Assessments = await assessmentRepository.findByUserId(pat1.user.id);
  const pat2Assessments = await assessmentRepository.findByUserId(pat2.user.id);
  const pat6Assessments = await assessmentRepository.findByUserId(pat6.user.id);

  const getOffsetDate = (days) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    const yr = d.getFullYear();
    const mo = String(d.getMonth() + 1).padStart(2, '0');
    const dy = String(d.getDate()).padStart(2, '0');
    return `${yr}-${mo}-${dy}`;
  };

  // 7.1 Upcoming Pending (Robert Chen + Dr. Sarah Jensen) with shared assessment
  const appt1 = await appointmentRepository.create({
    patient_id: pat1.profile.id,
    patient_code: pat1.profile.patient_code,
    patient_name: pat1.user.name,
    doctor_id: doc1.profile.id,
    doctor_code: doc1.profile.doctor_code,
    doctor_name: doc1.user.name,
    doctor_specialization: doc1.profile.specialization,
    date: getOffsetDate(3),
    start_time: '10:00',
    mode: 'video',
    reason: 'Follow-up on blood pressure titration and SHAP risk factor analysis.',
    shared_assessment_id: pat1Assessments[0] ? pat1Assessments[0].id : '',
    doctor_availability: doc1.profile.availability,
    doctor_slot_minutes: 30
  });

  // 7.2 Upcoming Confirmed (Elena Rostova + Dr. Marcus Vance) with shared assessment
  const appt2 = await appointmentRepository.create({
    patient_id: pat2.profile.id,
    patient_code: pat2.profile.patient_code,
    patient_name: pat2.user.name,
    doctor_id: doc2.profile.id,
    doctor_code: doc2.profile.doctor_code,
    doctor_name: doc2.user.name,
    doctor_specialization: doc2.profile.specialization,
    date: getOffsetDate(4),
    start_time: '11:00',
    mode: 'video',
    reason: 'Bi-annual cardio-cerebrovascular health checkup.',
    shared_assessment_id: pat2Assessments[0] ? pat2Assessments[0].id : '',
    doctor_availability: doc2.profile.availability,
    doctor_slot_minutes: 30
  });
  await appointmentRepository.updateStatus(appt2.id, 'confirmed', {
    remarks: 'Pre-consultation clinical records reviewed. Stent history noted.',
    actingRole: 'doctor',
    actingUserId: doc2.user.id
  });

  // 7.3 Completed Appointment (David Kim + Dr. Sarah Jensen)
  const appt3 = await appointmentRepository.create({
    patient_id: pat3.profile.id,
    patient_code: pat3.profile.patient_code,
    patient_name: pat3.user.name,
    doctor_id: doc1.profile.id,
    doctor_code: doc1.profile.doctor_code,
    doctor_name: doc1.user.name,
    doctor_specialization: doc1.profile.specialization,
    date: getOffsetDate(-3),
    start_time: '14:00',
    mode: 'in-person',
    reason: 'Quarterly stroke preventive assessment.',
    doctor_availability: doc1.profile.availability,
    doctor_slot_minutes: 30,
    allowPastDate: true
  });
  await appointmentRepository.updateStatus(appt3.id, 'confirmed', { actingRole: 'doctor', actingUserId: doc1.user.id });
  await appointmentRepository.updateStatus(appt3.id, 'completed', {
    remarks: 'Vascular doppler normal. Continues regular exercise regimen.',
    actingRole: 'doctor',
    actingUserId: doc1.user.id
  });

  // 7.4 Cancelled Appointment (Maria Santos + Dr. Priya Sharma)
  const appt4 = await appointmentRepository.create({
    patient_id: pat4.profile.id,
    patient_code: pat4.profile.patient_code,
    patient_name: pat4.user.name,
    doctor_id: doc3.profile.id,
    doctor_code: doc3.profile.doctor_code,
    doctor_name: doc3.user.name,
    doctor_specialization: doc3.profile.specialization,
    date: getOffsetDate(-1),
    start_time: '15:00',
    mode: 'chat',
    reason: 'Initial lifestyle neuro-protection consultation.',
    doctor_availability: doc3.profile.availability,
    doctor_slot_minutes: 30,
    allowPastDate: true
  });
  await appointmentRepository.updateStatus(appt4.id, 'cancelled', {
    remarks: 'Patient requested rescheduling due to personal travel.',
    actingRole: 'patient',
    actingUserId: pat4.user.id
  });

  // 7.5 Shared Assessment with Revoked-Consent Patient (James Walker + Dr. Sarah Jensen)
  const appt5 = await appointmentRepository.create({
    patient_id: pat6.profile.id,
    patient_code: pat6.profile.patient_code,
    patient_name: pat6.user.name,
    doctor_id: doc1.profile.id,
    doctor_code: doc1.profile.doctor_code,
    doctor_name: doc1.user.name,
    doctor_specialization: doc1.profile.specialization,
    date: getOffsetDate(5),
    start_time: '11:00',
    mode: 'video',
    reason: 'Specialist consultation for high-risk stroke surveillance with specific report attached.',
    shared_assessment_id: pat6Assessments[0] ? pat6Assessments[0].id : '',
    doctor_availability: doc1.profile.availability,
    doctor_slot_minutes: 30
  });

  // 7.6 Live Confirmed Video Consultation (Open RIGHT NOW for instant testing)
  const nowDate = new Date();
  const yStr = nowDate.getFullYear();
  const mStr = String(nowDate.getMonth() + 1).padStart(2, '0');
  const dStr = String(nowDate.getDate()).padStart(2, '0');
  const todayStr = `${yStr}-${mStr}-${dStr}`;

  const currentTotalMins = nowDate.getHours() * 60 + nowDate.getMinutes();
  const liveStartTotal = Math.max(0, currentTotalMins - 5); // started 5 mins ago
  const liveEndTotal = liveStartTotal + 60; // 60-min appointment
  const liveStartH = String(Math.floor(liveStartTotal / 60)).padStart(2, '0');
  const liveStartM = String(liveStartTotal % 60).padStart(2, '0');
  const liveEndH = String(Math.floor(liveEndTotal / 60) % 24).padStart(2, '0');
  const liveEndM = String(liveEndTotal % 60).padStart(2, '0');
  const liveStartTime = `${liveStartH}:${liveStartM}`;
  const liveEndTime = `${liveEndH}:${liveEndM}`;

  const liveAppt = {
    id: 'appt-live-consult-001',
    patient_id: pat1.profile.id,
    patient_code: pat1.profile.patient_code,
    patient_name: pat1.user.name,
    doctor_id: doc1.profile.id,
    doctor_code: doc1.profile.doctor_code,
    doctor_name: doc1.user.name,
    doctor_specialization: doc1.profile.specialization,
    date: todayStr,
    start_time: liveStartTime,
    end_time: liveEndTime,
    time_slot: `${liveStartTime} - ${liveEndTime}`,
    mode: 'video',
    type: 'video',
    reason: 'Live Real-time Telemedicine Consultation & Risk Protocol Review.',
    shared_assessment_id: pat1Assessments[0] ? pat1Assessments[0].id : '',
    assessment_id: pat1Assessments[0] ? pat1Assessments[0].id : '',
    status: 'confirmed',
    doctor_remarks: 'Pre-consultation clinical records reviewed. Ready for video consultation.',
    meeting_room_id: 'ng-meet-live-consult-001',
    call_duration: '0 mins',
    created_at: new Date(Date.now() - 3600000).toISOString(),
    updated_at: new Date().toISOString()
  };
  await excelStorage.insert('appointments', liveAppt);

  console.log(`[OK] Seeded Live Appointment: ${liveAppt.id} (${liveAppt.date} ${liveStartTime} - ${liveEndTime}, Status: confirmed)`);

  // 7.7 Seed Sample Chat Messages for Confirmed/Completed Appointments
  console.log('\n--- Seeding Sample Chat Messages ---');
  await messageRepository.create({
    appointment_id: liveAppt.id,
    sender_id: pat1.user.id,
    sender_name: pat1.user.name,
    sender_role: 'patient',
    receiver_id: doc1.user.id,
    receiver_name: doc1.user.name,
    text: 'Good morning Dr. Jensen. I uploaded my morning blood pressure readings.'
  });

  await messageRepository.create({
    appointment_id: liveAppt.id,
    sender_id: doc1.user.id,
    sender_name: doc1.user.name,
    sender_role: 'doctor',
    receiver_id: pat1.user.id,
    receiver_name: pat1.user.name,
    text: 'Hello Robert. I see the logs — systolic is responding nicely to Lisinopril. I am initiating the video call now.'
  });

  // Messages for confirmed appointment appt2 (Elena Rostova + Dr. Marcus Vance)
  await messageRepository.create({
    appointment_id: appt2.id,
    sender_id: pat2.user.id,
    sender_name: pat2.user.name,
    sender_role: 'patient',
    receiver_id: doc2.user.id,
    receiver_name: doc2.user.name,
    text: 'Dr. Vance, should I take the Clopidogrel with breakfast or before sleep?'
  });

  await messageRepository.create({
    appointment_id: appt2.id,
    sender_id: doc2.user.id,
    sender_name: doc2.user.name,
    sender_role: 'doctor',
    receiver_id: pat2.user.id,
    receiver_name: pat2.user.name,
    text: 'Take it with your morning breakfast to prevent gastric irritation. We will review during our call.'
  });

  // Messages for completed appointment appt3 (David Kim + Dr. Sarah Jensen)
  await messageRepository.create({
    appointment_id: appt3.id,
    sender_id: pat3.user.id,
    sender_name: pat3.user.name,
    sender_role: 'patient',
    receiver_id: doc1.user.id,
    receiver_name: doc1.user.name,
    text: 'Thank you for explaining the neuro-vascular preventive report today!'
  });

  await messageRepository.create({
    appointment_id: appt3.id,
    sender_id: doc1.user.id,
    sender_name: doc1.user.name,
    sender_role: 'doctor',
    receiver_id: pat3.user.id,
    receiver_name: pat3.user.name,
    text: 'You are welcome David. Maintain your daily aerobic exercise routine.'
  });

  console.log('[OK] Seeded sample chat messages across confirmed and completed appointments');


  // 8. Seed Live Notifications
  console.log('\n--- Seeding Live User Notifications ---');
  await notificationRepository.create({
    user_id: pat1.user.id,
    type: 'access',
    title: 'Medical Record Access',
    body: 'Dr. Sarah Jensen, MD (NG-D-000001) viewed your reports',
    link: '/patient/privacy'
  });

  await notificationRepository.create({
    user_id: pat1.user.id,
    type: 'appointment',
    title: 'Appointment Confirmed',
    body: 'Telemedicine consultation with Dr. Sarah Jensen scheduled for Oct 22, 10:00 AM.',
    link: '/patient/dashboard'
  });

  await notificationRepository.create({
    user_id: pat2.user.id,
    type: 'access',
    title: 'Medical Record Access',
    body: 'Dr. Marcus Vance, MD, FACC (NG-D-000002) viewed your reports',
    link: '/patient/privacy'
  });

  await notificationRepository.create({
    user_id: doc1.user.id,
    type: 'appointment',
    title: 'New Patient Consultation',
    body: 'Robert Chen (NG-P-000001) confirmed a vascular health follow-up.',
    link: '/doctor/dashboard'
  });

  console.log('[OK] Seeded 4 Live Notifications across patients and doctors');

  console.log('\n======================================================');
  console.log('✅ [NeuroGuard Seeder] Database seeded successfully!');
  console.log('======================================================');
  console.log('Demo Credentials:');
  console.log('Doctors (Password: Password@123):');
  console.log('  - Dr. Sarah Jensen:  NG-D-000001 or demo.doc1@neuroguard.com');
  console.log('  - Dr. Marcus Vance:  NG-D-000002 or demo.doc2@neuroguard.com');
  console.log('  - Dr. Priya Sharma:  NG-D-000003 or demo.doc3@neuroguard.com');
  console.log('Patients (Password: Password@123):');
  console.log('  - Robert Chen (Consented):  NG-P-000001 or demo.patient1@neuroguard.com');
  console.log('  - Elena Rostova (Consented): NG-P-000002 or demo.patient2@neuroguard.com');
  console.log('  - David Kim (Consented):     NG-P-000003 or demo.patient3@neuroguard.com');
  console.log('  - Maria Santos (Consented):  NG-P-000004 or demo.patient4@neuroguard.com');
  console.log('  - Aisha Patel (Consented):   NG-P-000005 or demo.patient5@neuroguard.com');
  console.log('  - James Walker (REVOKED):   NG-P-000006 or demo.patient6@neuroguard.com');
  console.log('======================================================\n');
}

if (require.main === module) {
  seedDatabase()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Fatal error during seeding:', err);
      process.exit(1);
    });
}

module.exports = { seedDatabase };
