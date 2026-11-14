const {
  Consultation,
  LOOKING_FOR_OPTIONS,
  CONSULTATION_METHODS,
  BUDGET_OPTIONS,
  STATUS_OPTIONS
} = require('../models/Consultation');

// Email regex
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Mobile regex: supports 10-digit Indian numbers, optional +91, and international digits
const PHONE_REGEX = /^(\+?\d{1,4}[-\s]?)?(\d{10}|\d{3}[-\s]?\d{3}[-\s]?\d{4})$/;

/**
 * Basic input sanitization helper
 */
const sanitizeString = (str) => {
  if (typeof str !== 'string') return '';
  return str.replace(/[<>]/g, '').trim();
};

/**
 * @desc    Submit a new "Meet Our Expert" consultation request
 * @route   POST /api/consultations
 * @access  Public
 */
const createConsultation = async (req, res, next) => {
  try {
    const {
      fullName,
      mobileNumber,
      email,
      city,
      lookingFor,
      consultationMethod,
      preferredDate,
      preferredTimeSlot,
      approximateBudget,
      additionalRequirements,
      consentAgreed
    } = req.body;

    // 1. Required field checks
    if (!fullName || !mobileNumber || !email || !city) {
      return res.status(400).json({
        success: false,
        message: 'Personal details (Full Name, Mobile Number, Email Address, and City) are required.'
      });
    }

    if (!lookingFor || !consultationMethod || !preferredDate || !preferredTimeSlot || !approximateBudget) {
      return res.status(400).json({
        success: false,
        message: 'All consultation preferences (Category, Method, Date, Time Slot, and Budget) are required.'
      });
    }

    if (consentAgreed !== true && consentAgreed !== 'true') {
      return res.status(400).json({
        success: false,
        message: 'Consent is required to submit a consultation request.'
      });
    }

    // 2. Validate email and phone formats
    const cleanEmail = String(email).trim().toLowerCase();
    if (!EMAIL_REGEX.test(cleanEmail)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address.'
      });
    }

    const cleanPhone = String(mobileNumber).trim().replace(/[\s-]/g, '');
    const rawPhoneDigits = cleanPhone.replace(/\D/g, '');
    if (rawPhoneDigits.length < 10 || rawPhoneDigits.length > 15) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid 10-digit mobile number.'
      });
    }

    // 3. Validate Enum Options
    if (!LOOKING_FOR_OPTIONS.includes(lookingFor)) {
      return res.status(400).json({
        success: false,
        message: `Invalid jewellery category selected. Options: ${LOOKING_FOR_OPTIONS.join(', ')}`
      });
    }

    if (!CONSULTATION_METHODS.includes(consultationMethod)) {
      return res.status(400).json({
        success: false,
        message: `Invalid consultation method. Options: ${CONSULTATION_METHODS.join(', ')}`
      });
    }

    if (!BUDGET_OPTIONS.includes(approximateBudget)) {
      return res.status(400).json({
        success: false,
        message: `Invalid budget range. Options: ${BUDGET_OPTIONS.join(', ')}`
      });
    }

    // 4. Sanitize strings
    const sanitizedData = {
      fullName: sanitizeString(fullName),
      mobileNumber: sanitizeString(mobileNumber),
      email: cleanEmail,
      city: sanitizeString(city),
      lookingFor,
      consultationMethod,
      preferredDate: sanitizeString(preferredDate),
      preferredTimeSlot: sanitizeString(preferredTimeSlot),
      approximateBudget,
      additionalRequirements: sanitizeString(additionalRequirements || ''),
      consentAgreed: true,
      status: 'Pending',
      user: req.user ? req.user._id : null,
      ipAddress: req.ip || req.headers['x-forwarded-for'] || null,
      userAgent: req.headers['user-agent'] || null
    };

    // 5. Save to MongoDB
    const consultation = await Consultation.create(sanitizedData);

    return res.status(201).json({
      success: true,
      message: 'Thank you for choosing Rishi Lal Jewellers! Our team will contact you shortly to assist with your consultation.',
      consultation: {
        id: consultation._id,
        consultationNumber: consultation.consultationNumber,
        fullName: consultation.fullName,
        email: consultation.email,
        mobileNumber: consultation.mobileNumber,
        city: consultation.city,
        lookingFor: consultation.lookingFor,
        consultationMethod: consultation.consultationMethod,
        preferredDate: consultation.preferredDate,
        preferredTimeSlot: consultation.preferredTimeSlot,
        approximateBudget: consultation.approximateBudget,
        status: consultation.status,
        createdAt: consultation.createdAt
      }
    });
  } catch (error) {
    console.error('[ConsultationController] createConsultation error:', error);
    return next(error);
  }
};

/**
 * @desc    Get all consultation requests with filtering, search & pagination
 * @route   GET /api/consultations
 * @access  Private/Admin
 */
const getAllConsultations = async (req, res, next) => {
  try {
    const {
      status,
      search,
      page = 1,
      limit = 20,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    const query = {};

    // Filter by status if provided and not 'all'
    if (status && status !== 'all' && STATUS_OPTIONS.includes(status)) {
      query.status = status;
    }

    // Text or regex search
    if (search && search.trim()) {
      const searchRegex = new RegExp(search.trim(), 'i');
      query.$or = [
        { fullName: searchRegex },
        { mobileNumber: searchRegex },
        { email: searchRegex },
        { city: searchRegex },
        { consultationNumber: searchRegex },
        { lookingFor: searchRegex }
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const skip = (pageNum - 1) * limitNum;

    const sort = { [sortBy]: sortOrder === 'asc' ? 1 : -1 };

    const [consultations, totalCount, statusCounts] = await Promise.all([
      Consultation.find(query)
        .sort(sort)
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Consultation.countDocuments(query),
      Consultation.aggregate([
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 }
          }
        }
      ])
    ]);

    // Build stats breakdown
    const stats = {
      total: 0,
      pending: 0,
      contacted: 0,
      confirmed: 0,
      completed: 0,
      cancelled: 0
    };

    statusCounts.forEach((item) => {
      const key = String(item._id).toLowerCase();
      if (stats.hasOwnProperty(key)) {
        stats[key] = item.count;
      }
      stats.total += item.count;
    });

    return res.status(200).json({
      success: true,
      count: consultations.length,
      totalCount,
      totalPages: Math.ceil(totalCount / limitNum) || 1,
      currentPage: pageNum,
      stats,
      consultations
    });
  } catch (error) {
    console.error('[ConsultationController] getAllConsultations error:', error);
    return next(error);
  }
};

/**
 * @desc    Get a single consultation by ID
 * @route   GET /api/consultations/:id
 * @access  Private/Admin
 */
const getConsultationById = async (req, res, next) => {
  try {
    const consultation = await Consultation.findById(req.params.id)
      .populate('user', 'name email phone role')
      .lean();

    if (!consultation) {
      return res.status(404).json({
        success: false,
        message: 'Consultation request not found.'
      });
    }

    return res.status(200).json({
      success: true,
      consultation
    });
  } catch (error) {
    console.error('[ConsultationController] getConsultationById error:', error);
    return next(error);
  }
};

/**
 * @desc    Update consultation status and admin notes
 * @route   PATCH /api/consultations/:id/status
 * @access  Private/Admin
 */
const updateConsultationStatus = async (req, res, next) => {
  try {
    const { status, adminNotes } = req.body;

    if (status && !STATUS_OPTIONS.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Permitted values: ${STATUS_OPTIONS.join(', ')}`
      });
    }

    const updateFields = {};
    if (status) updateFields.status = status;
    if (adminNotes !== undefined) updateFields.adminNotes = sanitizeString(adminNotes);

    const consultation = await Consultation.findByIdAndUpdate(
      req.params.id,
      { $set: updateFields },
      { new: true, runValidators: true }
    );

    if (!consultation) {
      return res.status(404).json({
        success: false,
        message: 'Consultation request not found.'
      });
    }

    return res.status(200).json({
      success: true,
      message: `Consultation marked as ${consultation.status} successfully.`,
      consultation
    });
  } catch (error) {
    console.error('[ConsultationController] updateConsultationStatus error:', error);
    return next(error);
  }
};

/**
 * @desc    Delete a consultation (Admin only)
 * @route   DELETE /api/consultations/:id
 * @access  Private/Admin
 */
const deleteConsultation = async (req, res, next) => {
  try {
    const consultation = await Consultation.findByIdAndDelete(req.params.id);
    if (!consultation) {
      return res.status(404).json({
        success: false,
        message: 'Consultation request not found.'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Consultation request removed.'
    });
  } catch (error) {
    console.error('[ConsultationController] deleteConsultation error:', error);
    return next(error);
  }
};

module.exports = {
  createConsultation,
  getAllConsultations,
  getConsultationById,
  updateConsultationStatus,
  deleteConsultation
};
