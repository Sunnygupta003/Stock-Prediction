/**
 * NeuroGuard — Auth Controller
 * 
 * Supports:
 * - Dual role registration (patient & doctor) with sequential IDs (NG-P-000001 / NG-D-000001)
 * - Multi-identifier login (accepts either sequential ID or Email)
 * - Token issuance and role-aware profile retrieval
 */

const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const config = require('../config/config');
const userRepository = require('../storage/userRepository');
const profileRepository = require('../storage/profileRepository');
const patientRepository = require('../storage/patientRepository');
const passwordResetRepository = require('../storage/passwordResetRepository');

class AuthController {
  /**
   * Register a new user account (Patient)
   */
  async register(req, res, next) {
    try {
      const {
        name,
        email,
        password,
        phone,
        avatar,
        age,
        gender,
        blood_group,
        emergency_contact,
        data_sharing_consent = true
      } = req.body;

      // 1. Create main user with sequential patient code
      const user = await userRepository.create({
        name,
        email,
        password,
        role: 'patient',
        phone: phone || '',
        avatar: avatar || ''
      });

      // 2. Create patient record
      const patientProfile = await patientRepository.create({
        user_id: user.id,
        patient_code: user.code,
        age: age ? Number(age) : null,
        gender: gender || 'Other',
        blood_group: blood_group || '',
        emergency_contact: emergency_contact || '',
        data_sharing_consent: data_sharing_consent !== false
      });

      // 3. Create legacy profile row for backward compatibility
      await profileRepository.create({
        user_id: user.id,
        gender: gender || null,
        age: age ? Number(age) : null
      });

      // 4. Issue JWT
      const token = jwt.sign(
        { id: user.id, code: user.code, email: user.email, name: user.name, role: 'patient' },
        config.JWT_SECRET,
        { expiresIn: config.JWT_EXPIRES_IN }
      );

      res.status(201).json({
        success: true,
        data: {
          message: 'Account created successfully.',
          token,
          user: {
            id: user.id,
            code: user.code,
            name: user.name,
            email: user.email,
            role: 'patient',
            avatar: user.avatar || '',
            last_login: null,
            patient: patientProfile
          }
        }
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Register a new Patient
   * POST /api/v1/auth/register/patient
   */
  async registerPatient(req, res, next) {
    try {
      const {
        name,
        email,
        phone,
        password,
        age,
        gender,
        consent
      } = req.body;

      if (consent === undefined || consent === null || typeof consent !== 'boolean') {
        return res.status(400).json({
          success: false,
          message: 'Patient data sharing consent boolean is required (true or false).'
        });
      }

      // 1. Create main user with sequential patient code (NG-P-xxxxxx)
      const user = await userRepository.create({
        name,
        email,
        password,
        role: 'patient',
        phone: phone || '',
        avatar: ''
      });

      // 2. Create patient profile
      const patientProfile = await patientRepository.create({
        user_id: user.id,
        patient_code: user.code,
        age: age ? Number(age) : null,
        gender: gender || 'Other',
        blood_group: req.body.blood_group || '',
        emergency_contact: req.body.emergency_contact || '',
        data_sharing_consent: Boolean(consent)
      });

      // 3. Create legacy profile row
      await profileRepository.create({
        user_id: user.id,
        gender: gender || null,
        age: age ? Number(age) : null
      });

      // 4. Issue JWT
      const token = jwt.sign(
        { id: user.id, userId: user.id, code: user.code, email: user.email, name: user.name, role: user.role },
        config.JWT_SECRET,
        { expiresIn: config.JWT_EXPIRES_IN }
      );

      res.status(201).json({
        success: true,
        data: {
          message: 'Patient account registered successfully.',
          token,
          user: {
            id: user.id,
            code: user.code,
            name: user.name,
            role: user.role,
            email: user.email,
            phone: user.phone || '',
            patient: patientProfile
          }
        }
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Login user by sequential ID (NG-P-000001) or Email
   */
  async login(req, res, next) {
    try {
      const { email, identifier, code, password } = req.body;
      const lookupKey = identifier || code || email;

      if (!lookupKey || !password) {
        return res.status(400).json({
          success: false,
          message: 'Please provide your Patient ID or email along with your password.'
        });
      }

      // Smart lookup by code or email
      const user = await userRepository.findByIdentifier(lookupKey);
      if (!user) {
        return res.status(401).json({
          success: false,
          message: 'Invalid login credentials. Please check your ID/email and password.'
        });
      }

      // Check password
      const isMatch = await bcrypt.compare(password, user.password_hash);
      if (!isMatch) {
        return res.status(401).json({
          success: false,
          message: 'Invalid login credentials. Please check your ID/email and password.'
        });
      }

      // Update last login
      await userRepository.updateLastLogin(user.id);

      // Fetch patient profile
      const patient = await patientRepository.findByUserId(user.id);

      // Generate JWT containing userId, code
      const token = jwt.sign(
        { id: user.id, userId: user.id, code: user.code, email: user.email, name: user.name, role: 'patient' },
        config.JWT_SECRET,
        { expiresIn: config.JWT_EXPIRES_IN }
      );

      res.status(200).json({
        success: true,
        data: {
          token,
          user: {
            id: user.id,
            code: user.code,
            name: user.name,
            role: 'patient',
            email: user.email,
            phone: user.phone || '',
            avatar: user.avatar || '',
            last_login: new Date().toISOString(),
            patient
          }
        }
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Request password reset token
   */
  async forgotPassword(req, res, next) {
    try {
      const { email } = req.body;
      const user = await userRepository.findByEmail(email);

      if (!user) {
        return res.status(200).json({
          success: true,
          message: 'If an account exists with that email, a password reset link has been generated.'
        });
      }

      const resetRecord = await passwordResetRepository.createToken(user.id);
      const resetUrl = `http://localhost:5173/reset-password?token=${resetRecord.token}`;

      console.log('\n========================================');
      console.log('🔑 [NeuroGuard Password Reset Link Generated]');
      console.log(`User: ${user.email} (${user.name})`);
      console.log(`Reset Token: ${resetRecord.token}`);
      console.log(`Reset URL: ${resetUrl}`);
      console.log('========================================\n');

      res.status(200).json({
        success: true,
        message: 'Password reset link generated. Check the server console (development mode).',
        data: {
          token: resetRecord.token,
          resetUrl
        }
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Reset password with valid token
   */
  async resetPassword(req, res, next) {
    try {
      const { token, newPassword } = req.body;

      const resetRecord = await passwordResetRepository.findValidToken(token);
      if (!resetRecord) {
        return res.status(400).json({
          success: false,
          message: 'Password reset token is invalid or has expired.'
        });
      }

      await userRepository.updatePassword(resetRecord.user_id, newPassword);
      await passwordResetRepository.markUsed(resetRecord.id);

      res.status(200).json({
        success: true,
        message: 'Password has been reset successfully. You can now login with your new password.'
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Get current authenticated user profile
   */
  async me(req, res, next) {
    try {
      const user = await userRepository.findById(req.user.id);
      if (!user) {
        return res.status(404).json({ success: false, message: 'User not found' });
      }

      const patient = await patientRepository.findByUserId(user.id);
      const profile = await profileRepository.findByUserId(user.id);

      res.status(200).json({
        success: true,
        data: {
          user: {
            id: user.id,
            code: user.code,
            name: user.name,
            email: user.email,
            role: 'patient',
            avatar: user.avatar || '',
            last_login: user.last_login,
            patient
          },
          profile: profile || null
        }
      });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new AuthController();
