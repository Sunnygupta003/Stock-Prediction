/**
 * NeuroGuard — User & Profile Controller
 */

const bcrypt = require('bcryptjs');
const userRepository = require('../storage/userRepository');
const profileRepository = require('../storage/profileRepository');
const assessmentRepository = require('../storage/assessmentRepository');

class UserController {
  /**
   * Get authenticated user details and profile
   */
  async getProfile(req, res, next) {
    try {
      const user = await userRepository.findById(req.user.id);
      let profile = await profileRepository.findByUserId(req.user.id);

      if (!profile) {
        profile = await profileRepository.create({ user_id: req.user.id });
      }

      res.status(200).json({
        success: true,
        data: {
          user: {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role || 'user',
            avatar: user.avatar || '',
            last_login: user.last_login,
            created_at: user.created_at
          },
          profile: {
            id: profile.id,
            gender: profile.gender,
            age: profile.age
          }
        }
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Update authenticated user name, avatar, and profile demographics
   */
  async updateProfile(req, res, next) {
    try {
      const { name, avatar, gender, age } = req.body;

      const userUpdates = {};
      if (name) userUpdates.name = name;
      if (avatar !== undefined) userUpdates.avatar = avatar;

      let updatedUser = req.user;
      if (Object.keys(userUpdates).length > 0) {
        updatedUser = await userRepository.update(req.user.id, userUpdates);
      }

      const updatedProfile = await profileRepository.update(req.user.id, {
        gender,
        age
      });

      res.status(200).json({
        success: true,
        data: {
          message: 'Profile updated successfully',
          user: {
            id: updatedUser.id,
            name: updatedUser.name,
            email: updatedUser.email,
            role: updatedUser.role || 'user',
            avatar: updatedUser.avatar || '',
            last_login: updatedUser.last_login
          },
          profile: {
            id: updatedProfile.id,
            gender: updatedProfile.gender,
            age: updatedProfile.age
          }
        }
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Change user password
   */
  async changePassword(req, res, next) {
    try {
      const { currentPassword, newPassword } = req.body;

      // Find user with password hash
      const user = await userRepository.findById(req.user.id, true);
      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      // Check current password
      const isMatch = await bcrypt.compare(currentPassword, user.password_hash);
      if (!isMatch) {
        return res.status(400).json({
          success: false,
          message: 'Current password does not match'
        });
      }

      // Update to new password
      await userRepository.updatePassword(req.user.id, newPassword);

      res.status(200).json({
        success: true,
        message: 'Password changed successfully'
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Delete user account and all associated assessments, predictions, and profile
   */
  async deleteAccount(req, res, next) {
    try {
      const userId = req.user.id;

      // 1. Delete all assessments & linked predictions
      await assessmentRepository.deleteByUserId(userId);

      // 2. Delete user profile
      await profileRepository.deleteByUserId(userId);

      // 3. Delete user account
      await userRepository.delete(userId);

      res.status(200).json({
        success: true,
        message: 'Your account and all associated health records have been permanently deleted.'
      });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new UserController();
