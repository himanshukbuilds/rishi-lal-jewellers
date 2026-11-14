const mongoose = require('mongoose');

const LOOKING_FOR_OPTIONS = [
  'Bridal Jewellery',
  'Wedding Jewellery',
  'Gold Jewellery',
  'Diamond Jewellery',
  'Silver Jewellery',
  'Custom Jewellery Design',
  'Jewellery Investment',
  'Other'
];

const CONSULTATION_METHODS = [
  'Visit Our Store',
  'Phone Call',
  'WhatsApp',
  'Video Consultation'
];

const BUDGET_OPTIONS = [
  'Below ₹25,000',
  '₹25,000–₹50,000',
  '₹50,000–₹1,00,000',
  '₹1,00,000–₹3,00,000',
  '₹3,00,000–₹5,00,000',
  'Above ₹5,00,000',
  'Not Decided Yet'
];

const STATUS_OPTIONS = [
  'Pending',
  'Contacted',
  'Confirmed',
  'Completed',
  'Cancelled'
];

const consultationSchema = new mongoose.Schema(
  {
    consultationNumber: {
      type: String,
      unique: true,
      index: true
    },
    // Personal Details
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      maxlength: [100, 'Full name cannot exceed 100 characters']
    },
    mobileNumber: {
      type: String,
      required: [true, 'Mobile number is required'],
      trim: true,
      maxlength: [20, 'Mobile number cannot exceed 20 characters']
    },
    email: {
      type: String,
      required: [true, 'Email address is required'],
      trim: true,
      lowercase: true,
      maxlength: [120, 'Email address cannot exceed 120 characters']
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true,
      maxlength: [80, 'City cannot exceed 80 characters']
    },
    // Consultation Details
    lookingFor: {
      type: String,
      required: [true, 'Please select what you are looking for'],
      enum: {
        values: LOOKING_FOR_OPTIONS,
        message: '{VALUE} is not a valid consultation category'
      }
    },
    consultationMethod: {
      type: String,
      required: [true, 'Please select a preferred consultation method'],
      enum: {
        values: CONSULTATION_METHODS,
        message: '{VALUE} is not a valid consultation method'
      }
    },
    preferredDate: {
      type: String,
      required: [true, 'Preferred date is required'],
      trim: true
    },
    preferredTimeSlot: {
      type: String,
      required: [true, 'Preferred time slot is required'],
      trim: true
    },
    approximateBudget: {
      type: String,
      required: [true, 'Please select an approximate budget range'],
      enum: {
        values: BUDGET_OPTIONS,
        message: '{VALUE} is not a valid budget range'
      }
    },
    additionalRequirements: {
      type: String,
      trim: true,
      maxlength: [2000, 'Additional requirements cannot exceed 2000 characters'],
      default: ''
    },
    // Consent
    consentAgreed: {
      type: Boolean,
      required: [true, 'Consent is required to submit consultation request'],
      validate: {
        validator: (v) => v === true,
        message: 'You must agree to be contacted regarding your consultation'
      }
    },
    // Lifecycle Status
    status: {
      type: String,
      enum: STATUS_OPTIONS,
      default: 'Pending',
      index: true
    },
    adminNotes: {
      type: String,
      trim: true,
      maxlength: [3000, 'Admin notes cannot exceed 3000 characters'],
      default: ''
    },
    // Contextual Metadata
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    ipAddress: {
      type: String,
      default: null
    },
    userAgent: {
      type: String,
      default: null
    }
  },
  {
    timestamps: true
  }
);

// Pre-save hook to generate unique consultation number (e.g. RLJ-EXP-2409-4819)
consultationSchema.pre('save', function (next) {
  if (!this.consultationNumber) {
    const randomHex = Math.random().toString(36).substring(2, 7).toUpperCase();
    const timestampPart = Date.now().toString().slice(-4);
    this.consultationNumber = `RLJ-EXP-${timestampPart}-${randomHex}`;
  }
  next();
});

// Text index for search
consultationSchema.index({
  fullName: 'text',
  mobileNumber: 'text',
  email: 'text',
  city: 'text',
  consultationNumber: 'text'
});

const Consultation = mongoose.model('Consultation', consultationSchema);

module.exports = {
  Consultation,
  LOOKING_FOR_OPTIONS,
  CONSULTATION_METHODS,
  BUDGET_OPTIONS,
  STATUS_OPTIONS
};
