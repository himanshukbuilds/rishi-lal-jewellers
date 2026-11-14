const express = require('express');
const router = express.Router();
const rateLimit = require('express-rate-limit');
const {
  createConsultation,
  getAllConsultations,
  getConsultationById,
  updateConsultationStatus,
  deleteConsultation
} = require('../controllers/consultationController');
const { protect, requireAdmin, optionalAuth } = require('../middleware/auth');

// Spam protection & rate limiting for public consultation submissions
const consultationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 15, // max 15 submissions per windowMs per IP
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many consultation requests from this connection. Please wait a few moments before trying again or reach us via WhatsApp.'
  }
});

// PUBLIC: Submit consultation request (links user if authenticated)
router.post('/', consultationLimiter, optionalAuth, createConsultation);

// ADMIN ONLY: Manage consultations
router.get('/', protect, requireAdmin, getAllConsultations);
router.get('/:id', protect, requireAdmin, getConsultationById);
router.patch('/:id/status', protect, requireAdmin, updateConsultationStatus);
router.delete('/:id', protect, requireAdmin, deleteConsultation);

module.exports = router;
