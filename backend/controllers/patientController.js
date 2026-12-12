/**
 * NeuroGuard — Patient Controller
 */

const patientRepository = require('../storage/patientRepository');

class PatientController {
  constructor() {
    this.getMe = this.getMe.bind(this);
  }

  /**
   * Get current patient profile
   */
  async getMe(req, res, next) {
    try {
      const patient = await patientRepository.findByUserId(req.user.id);
      res.status(200).json({
        success: true,
        data: patient
      });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new PatientController();
