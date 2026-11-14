'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Sparkles,
  User,
  Phone,
  Mail,
  MapPin,
  Calendar,
  Clock,
  Gem,
  Store,
  PhoneCall,
  Video,
  MessageCircle,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  ShieldCheck,
  Crown
} from 'lucide-react';
import { api } from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { BRAND_CONFIG } from '@/config/brandConfig';

const LOOKING_FOR_OPTIONS = [
  { value: 'Bridal Jewellery', label: 'Bridal Jewellery', desc: 'Chokers, haar, mathapatti & bridal sets' },
  { value: 'Wedding Jewellery', label: 'Wedding Jewellery', desc: 'Trousseau pieces & auspicious wedding gold' },
  { value: 'Gold Jewellery', label: 'Gold Jewellery', desc: '22KT hallmarked chains, bangles & rings' },
  { value: 'Diamond Jewellery', label: 'Diamond Jewellery', desc: 'Certified natural solitaires & diamond polki' },
  { value: 'Silver Jewellery', label: 'Silver Jewellery', desc: 'Hallmarked pure 925 silver artefacts & ornaments' },
  { value: 'Custom Jewellery Design', label: 'Custom Jewellery Design', desc: 'Bespoke atelier creations made for your vision' },
  { value: 'Jewellery Investment', label: 'Jewellery Investment', desc: 'Gold coins, sovereign bullion & high-carat assets' },
  { value: 'Other', label: 'Other', desc: 'Specific family heirlooms, resizing or inquiries' },
];

const CONSULTATION_METHODS = [
  { value: 'Visit Our Store', label: 'Visit Our Store', icon: Store, hint: 'At our Rajlabandh atelier with VIP suite' },
  { value: 'Phone Call', label: 'Phone Call', icon: PhoneCall, hint: 'Direct conversation with a senior gemologist' },
  { value: 'WhatsApp', label: 'WhatsApp', icon: MessageCircle, hint: 'Instant catalog sharing & high-res media' },
  { value: 'Video Consultation', label: 'Video Consultation', icon: Video, hint: 'Live virtual viewing from comfort of your home' },
];

const BUDGET_OPTIONS = [
  'Below ₹25,000',
  '₹25,000–₹50,000',
  '₹50,000–₹1,00,000',
  '₹1,00,000–₹3,00,000',
  '₹3,00,000–₹5,00,000',
  'Above ₹5,00,000',
  'Not Decided Yet',
];

const TIME_SLOTS = [
  'Morning (10:30 AM – 1:00 PM)',
  'Afternoon (1:00 PM – 4:00 PM)',
  'Evening (4:00 PM – 7:30 PM)',
  'Flexible / Any Time',
];

export default function ConsultationForm({ onSuccess, onCancel, isModal = false }) {
  const { user } = useAuth();

  // Get tomorrow's date formatted as YYYY-MM-DD for min date
  const tomorrowStr = React.useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split('T')[0];
  }, []);

  const [formData, setFormData] = useState({
    fullName: user?.name || '',
    mobileNumber: user?.phone || '',
    email: user?.email || '',
    city: '',
    lookingFor: 'Bridal Jewellery',
    consultationMethod: 'Visit Our Store',
    preferredDate: tomorrowStr,
    preferredTimeSlot: 'Morning (10:30 AM – 1:00 PM)',
    approximateBudget: '₹1,00,000–₹3,00,000',
    additionalRequirements: '',
    consentAgreed: false,
  });

  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState(null);
  const [submittedConsultation, setSubmittedConsultation] = useState(null);

  // Auto-fill user information if authenticated patron signs in
  React.useEffect(() => {
    if (user) {
      setFormData((prev) => ({
        ...prev,
        fullName: prev.fullName || user.name || '',
        mobileNumber: prev.mobileNumber || user.phone || '',
        email: prev.email || user.email || '',
      }));
    }
  }, [user]);

  const validate = () => {
    const errs = {};

    if (!formData.fullName.trim()) {
      errs.fullName = 'Full Name is required.';
    } else if (formData.fullName.trim().length < 2) {
      errs.fullName = 'Please enter a valid full name.';
    }

    const cleanPhone = formData.mobileNumber.replace(/[\s-]/g, '');
    const phoneDigits = cleanPhone.replace(/\D/g, '');
    if (!formData.mobileNumber.trim()) {
      errs.mobileNumber = 'Mobile number is required.';
    } else if (phoneDigits.length < 10 || phoneDigits.length > 15) {
      errs.mobileNumber = 'Please enter a valid 10-digit mobile number.';
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!formData.email.trim()) {
      errs.email = 'Email address is required.';
    } else if (!emailRegex.test(formData.email.trim())) {
      errs.email = 'Please enter a valid email address.';
    }

    if (!formData.city.trim()) {
      errs.city = 'City or location is required.';
    }

    if (!formData.preferredDate) {
      errs.preferredDate = 'Please select your preferred date.';
    }

    if (!formData.preferredTimeSlot) {
      errs.preferredTimeSlot = 'Please select a preferred time slot.';
    }

    if (!formData.consentAgreed) {
      errs.consentAgreed = 'You must agree to be contacted regarding your consultation request.';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: null }));
    }
    if (serverError) setServerError(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    if (!validate()) {
      // Scroll to the first error if on desktop/modal
      const firstErrorKey = Object.keys(errors)[0];
      const errorEl = document.querySelector(`[data-field="${firstErrorKey}"]`);
      if (errorEl) {
        errorEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return;
    }

    setSubmitting(true);
    setServerError(null);

    try {
      const response = await api.submitConsultation(formData);
      if (response && response.success) {
        setSubmittedConsultation(response.consultation);
        if (onSuccess) onSuccess(response.consultation);
      } else {
        setServerError(response.message || 'Unable to submit your request. Please try again.');
      }
    } catch (err) {
      console.error('[ConsultationForm] Submission failure:', err);
      setServerError(
        err.message || 'Connection error. Please check your network or contact our boutique directly.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  // SUCCESS CONFIRMATION SCREEN
  if (submittedConsultation) {
    return (
      <div className="bg-white rounded-sm border border-[#C2AA6A]/40 p-6 sm:p-10 text-center shadow-xl animate-fade-in font-sans">
        {/* Crest & Success Icon */}
        <div className="mx-auto w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-[#8B1E2D]/10 border-2 border-[#C2AA6A] flex items-center justify-center mb-5 text-[#8B1E2D] shadow-sm">
          <CheckCircle2 className="w-9 h-9 sm:w-11 sm:h-11 text-[#C2AA6A]" />
        </div>

        <span className="inline-block px-3 py-1 rounded-full text-[10px] sm:text-xs uppercase tracking-widest font-bold bg-[#C2AA6A]/15 text-[#8B1E2D] border border-[#C2AA6A]/40 mb-3">
          Consultation Request Confirmed
        </span>

        <h2 className="font-serif text-2xl sm:text-3xl lg:text-4xl text-[#4A0B13] mb-3 font-normal leading-tight">
          Thank you for choosing Rishi Lal Jewellers!
        </h2>

        <p className="text-sm sm:text-base text-[#555] max-w-xl mx-auto mb-6 leading-relaxed">
          Our team will contact you shortly to assist with your consultation. An expert jewellery curator is reviewing your preferences.
        </p>

        {/* Request Reference Card */}
        <div className="max-w-md mx-auto bg-[#F8F5EF] border border-[#E6DFD3] rounded-sm p-4 sm:p-5 text-left mb-8 shadow-xs">
          <div className="flex items-center justify-between pb-3 border-b border-[#E6DFD3] mb-3">
            <span className="text-[11px] uppercase tracking-wider text-[#8A604F] font-semibold">Reference ID</span>
            <span className="font-mono text-xs font-bold text-[#4A0B13] bg-white px-2 py-0.5 border border-[#C2AA6A]/50 rounded">
              {submittedConsultation.consultationNumber}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5 text-xs text-[#444]">
            <div>
              <span className="block text-[10px] text-[#888] uppercase tracking-wider">Patron</span>
              <span className="font-medium text-[#222]">{submittedConsultation.fullName}</span>
            </div>
            <div>
              <span className="block text-[10px] text-[#888] uppercase tracking-wider">Contact</span>
              <span className="font-medium text-[#222]">{submittedConsultation.mobileNumber}</span>
            </div>
            <div>
              <span className="block text-[10px] text-[#888] uppercase tracking-wider">Focus</span>
              <span className="font-medium text-[#222]">{submittedConsultation.lookingFor}</span>
            </div>
            <div>
              <span className="block text-[10px] text-[#888] uppercase tracking-wider">Method</span>
              <span className="font-medium text-[#222]">{submittedConsultation.consultationMethod}</span>
            </div>
            <div>
              <span className="block text-[10px] text-[#888] uppercase tracking-wider">Preferred Date</span>
              <span className="font-medium text-[#222]">{submittedConsultation.preferredDate}</span>
            </div>
            <div>
              <span className="block text-[10px] text-[#888] uppercase tracking-wider">Time Slot</span>
              <span className="font-medium text-[#222]">{submittedConsultation.preferredTimeSlot}</span>
            </div>
          </div>
        </div>

        {/* Immediate Concierge Assistance */}
        <div className="max-w-md mx-auto text-xs text-[#777] mb-8 space-y-1">
          <p>Need urgent assistance with wedding jewellery or today&apos;s rates?</p>
          <p className="font-medium text-[#4A0B13]">
            Direct Concierge: <a href={`tel:${BRAND_CONFIG.contact.phoneRaw}`} className="underline text-[#8B1E2D] font-bold">{BRAND_CONFIG.contact.phone}</a> &middot; WhatsApp: <a href={`https://wa.me/91${BRAND_CONFIG.contact.whatsappRaw}?text=Hello%20Rishi%20Lal%20Jewellers,%20I%20have%20submitted%20consultation%20request%20${submittedConsultation.consultationNumber}`} target="_blank" rel="noopener noreferrer" className="underline text-[#8B1E2D] font-bold">{BRAND_CONFIG.contact.whatsapp}</a>
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            onClick={() => {
              setSubmittedConsultation(null);
              setFormData((prev) => ({
                ...prev,
                additionalRequirements: '',
                consentAgreed: false,
              }));
            }}
            className="w-full sm:w-auto px-6 py-2.5 bg-transparent border border-[#C2AA6A] text-[#4A0B13] hover:bg-[#F8F5EF] text-xs uppercase tracking-widest font-semibold rounded-sm transition-colors"
          >
            Submit Another Request
          </button>
          <Link
            href="/"
            className="w-full sm:w-auto px-6 py-2.5 bg-[#4A0B13] hover:bg-[#8B1E2D] text-[#F8F5EF] text-xs uppercase tracking-widest font-semibold rounded-sm transition-colors shadow-sm inline-flex items-center justify-center gap-1.5"
          >
            <span>Explore Fine Creations</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className={`bg-white rounded-sm border border-[#E6DFD3] shadow-lg font-sans transition-all ${
        isModal ? 'p-4 sm:p-7' : 'p-5 sm:p-10'
      }`}
    >
      {/* Form Header */}
      <div className="text-center mb-6 sm:mb-8 border-b border-[#E6DFD3] pb-5">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#8B1E2D]/10 text-[#8B1E2D] border border-[#C2AA6A]/30 text-[10.5px] uppercase tracking-widest font-bold mb-2.5">
          <Sparkles className="w-3.5 h-3.5 text-[#C2AA6A]" />
          <span>Haute Joaillerie Advisory</span>
        </div>

        <h1 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-normal text-[#4A0B13] tracking-tight">
          Let&apos;s Find Something Extraordinary
        </h1>

        <p className="mt-2 text-xs sm:text-sm text-[#666] max-w-lg mx-auto leading-relaxed">
          Connect with our jewellery experts for personalised guidance, bridal trousseau curation, and bespoke creations.
        </p>

        {/* Atelier Trust Pills */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-[10px] text-[#555]">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F8F5EF] border border-[#E6DFD3]">
            <ShieldCheck className="w-3 h-3 text-[#C2AA6A]" />
            100% BIS Hallmarked 22KT Gold
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F8F5EF] border border-[#E6DFD3]">
            <Gem className="w-3 h-3 text-[#C2AA6A]" />
            IGI Certified Natural Diamonds
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F8F5EF] border border-[#E6DFD3]">
            <Crown className="w-3 h-3 text-[#C2AA6A]" />
            Dedicated Senior Gemologist
          </span>
        </div>
      </div>

      {/* Global Server Error Banner */}
      {serverError && (
        <div className="mb-6 p-3.5 rounded-sm bg-red-50 border border-red-200 text-red-800 text-xs flex items-start gap-2.5 animate-shake">
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
          <div className="flex-1 leading-relaxed">
            <span className="font-semibold block">Submission Error</span>
            <span>{serverError}</span>
          </div>
        </div>
      )}

      {/* SECTION 1: Personal Details */}
      <div className="mb-8">
        <div className="flex items-center gap-2 mb-4 pb-2 border-b border-[#F0EBE1]">
          <span className="w-5 h-5 rounded-full bg-[#8B1E2D] text-white text-[11px] font-bold flex items-center justify-center">1</span>
          <h2 className="font-serif text-lg text-[#4A0B13] font-normal">Personal Details</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Full Name */}
          <div data-field="fullName">
            <label className="block text-xs font-semibold text-[#333] mb-1.5">
              Full Name <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                type="text"
                placeholder="e.g. Radhika Sharma"
                value={formData.fullName}
                onChange={(e) => handleChange('fullName', e.target.value)}
                className={`w-full pl-9 pr-3 py-2.5 text-xs sm:text-sm bg-[#FBF9F4] border rounded-sm focus:outline-none focus:bg-white text-[#222] transition-colors ${
                  errors.fullName
                    ? 'border-red-400 focus:border-red-500 focus:ring-1 focus:ring-red-400/30'
                    : 'border-[#E6DFD3] focus:border-[#C2AA6A] focus:ring-1 focus:ring-[#C2AA6A]/30'
                }`}
              />
              <User className="w-4 h-4 text-[#C2AA6A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
            {errors.fullName && <p className="mt-1 text-[11px] text-red-600">{errors.fullName}</p>}
          </div>

          {/* Mobile Number */}
          <div data-field="mobileNumber">
            <label className="block text-xs font-semibold text-[#333] mb-1.5">
              Mobile Number <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                type="tel"
                placeholder="e.g. 98353 22525"
                value={formData.mobileNumber}
                onChange={(e) => handleChange('mobileNumber', e.target.value)}
                className={`w-full pl-9 pr-3 py-2.5 text-xs sm:text-sm bg-[#FBF9F4] border rounded-sm focus:outline-none focus:bg-white text-[#222] transition-colors ${
                  errors.mobileNumber
                    ? 'border-red-400 focus:border-red-500 focus:ring-1 focus:ring-red-400/30'
                    : 'border-[#E6DFD3] focus:border-[#C2AA6A] focus:ring-1 focus:ring-[#C2AA6A]/30'
                }`}
              />
              <Phone className="w-4 h-4 text-[#C2AA6A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
            {errors.mobileNumber && <p className="mt-1 text-[11px] text-red-600">{errors.mobileNumber}</p>}
          </div>

          {/* Email Address */}
          <div data-field="email">
            <label className="block text-xs font-semibold text-[#333] mb-1.5">
              Email Address <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                type="email"
                placeholder="e.g. radhika.sharma@gmail.com"
                value={formData.email}
                onChange={(e) => handleChange('email', e.target.value)}
                className={`w-full pl-9 pr-3 py-2.5 text-xs sm:text-sm bg-[#FBF9F4] border rounded-sm focus:outline-none focus:bg-white text-[#222] transition-colors ${
                  errors.email
                    ? 'border-red-400 focus:border-red-500 focus:ring-1 focus:ring-red-400/30'
                    : 'border-[#E6DFD3] focus:border-[#C2AA6A] focus:ring-1 focus:ring-[#C2AA6A]/30'
                }`}
              />
              <Mail className="w-4 h-4 text-[#C2AA6A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
            {errors.email && <p className="mt-1 text-[11px] text-red-600">{errors.email}</p>}
          </div>

          {/* City */}
          <div data-field="city">
            <label className="block text-xs font-semibold text-[#333] mb-1.5">
              City / Location <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                type="text"
                placeholder="e.g. Jamshedpur, Kolkata, Ranchi..."
                value={formData.city}
                onChange={(e) => handleChange('city', e.target.value)}
                className={`w-full pl-9 pr-3 py-2.5 text-xs sm:text-sm bg-[#FBF9F4] border rounded-sm focus:outline-none focus:bg-white text-[#222] transition-colors ${
                  errors.city
                    ? 'border-red-400 focus:border-red-500 focus:ring-1 focus:ring-red-400/30'
                    : 'border-[#E6DFD3] focus:border-[#C2AA6A] focus:ring-1 focus:ring-[#C2AA6A]/30'
                }`}
              />
              <MapPin className="w-4 h-4 text-[#C2AA6A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
            {errors.city && <p className="mt-1 text-[11px] text-red-600">{errors.city}</p>}
          </div>
        </div>
      </div>

      {/* SECTION 2: Consultation Details */}
      <div className="mb-8">
        <div className="flex items-center gap-2 mb-4 pb-2 border-b border-[#F0EBE1]">
          <span className="w-5 h-5 rounded-full bg-[#8B1E2D] text-white text-[11px] font-bold flex items-center justify-center">2</span>
          <h2 className="font-serif text-lg text-[#4A0B13] font-normal">Consultation Preferences</h2>
        </div>

        {/* What are you looking for? */}
        <div className="mb-5" data-field="lookingFor">
          <label className="block text-xs font-semibold text-[#333] mb-2">
            What are you looking for? <span className="text-red-500">*</span>
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-2.5">
            {LOOKING_FOR_OPTIONS.map((item) => {
              const isSelected = formData.lookingFor === item.value;
              return (
                <button
                  type="button"
                  key={item.value}
                  onClick={() => handleChange('lookingFor', item.value)}
                  className={`p-2.5 text-left rounded-sm border transition-all text-xs flex flex-col justify-between ${
                    isSelected
                      ? 'border-[#8B1E2D] bg-[#8B1E2D]/5 text-[#4A0B13] shadow-xs ring-1 ring-[#8B1E2D]'
                      : 'border-[#E6DFD3] bg-[#FBF9F4] text-[#444] hover:border-[#C2AA6A] hover:bg-white'
                  }`}
                >
                  <span className="font-medium text-[11px] sm:text-xs block leading-snug">
                    {item.label}
                  </span>
                  <span className="text-[9px] text-[#777] line-clamp-1 mt-1 font-normal">
                    {item.desc}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Preferred Consultation Method */}
        <div className="mb-5" data-field="consultationMethod">
          <label className="block text-xs font-semibold text-[#333] mb-2">
            Preferred Consultation Method <span className="text-red-500">*</span>
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {CONSULTATION_METHODS.map((method) => {
              const Icon = method.icon;
              const isSelected = formData.consultationMethod === method.value;
              return (
                <button
                  type="button"
                  key={method.value}
                  onClick={() => handleChange('consultationMethod', method.value)}
                  className={`p-3 text-left rounded-sm border transition-all flex items-start gap-2.5 ${
                    isSelected
                      ? 'border-[#8B1E2D] bg-[#8B1E2D]/5 text-[#4A0B13] shadow-xs ring-1 ring-[#8B1E2D]'
                      : 'border-[#E6DFD3] bg-[#FBF9F4] text-[#444] hover:border-[#C2AA6A] hover:bg-white'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${isSelected ? 'text-[#8B1E2D]' : 'text-[#C2AA6A]'}`} />
                  <div>
                    <span className="text-xs font-medium block leading-snug text-[#222]">
                      {method.label}
                    </span>
                    <span className="text-[10px] text-[#777] block mt-0.5 font-normal">
                      {method.hint}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Preferred Date & Time Slot */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5">
          {/* Preferred Date */}
          <div data-field="preferredDate">
            <label className="block text-xs font-semibold text-[#333] mb-1.5">
              Preferred Date <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                type="date"
                min={tomorrowStr}
                value={formData.preferredDate}
                onChange={(e) => handleChange('preferredDate', e.target.value)}
                className={`w-full pl-9 pr-3 py-2.5 text-xs sm:text-sm bg-[#FBF9F4] border rounded-sm focus:outline-none focus:bg-white text-[#222] transition-colors ${
                  errors.preferredDate
                    ? 'border-red-400 focus:border-red-500'
                    : 'border-[#E6DFD3] focus:border-[#C2AA6A]'
                }`}
              />
              <Calendar className="w-4 h-4 text-[#C2AA6A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
            {errors.preferredDate && <p className="mt-1 text-[11px] text-red-600">{errors.preferredDate}</p>}
          </div>

          {/* Preferred Time Slot */}
          <div data-field="preferredTimeSlot">
            <label className="block text-xs font-semibold text-[#333] mb-1.5">
              Preferred Time Slot <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <select
                value={formData.preferredTimeSlot}
                onChange={(e) => handleChange('preferredTimeSlot', e.target.value)}
                className={`w-full pl-9 pr-3 py-2.5 text-xs sm:text-sm bg-[#FBF9F4] border rounded-sm focus:outline-none focus:bg-white text-[#222] transition-colors appearance-none ${
                  errors.preferredTimeSlot
                    ? 'border-red-400 focus:border-red-500'
                    : 'border-[#E6DFD3] focus:border-[#C2AA6A]'
                }`}
              >
                {TIME_SLOTS.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
              <Clock className="w-4 h-4 text-[#C2AA6A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
            {errors.preferredTimeSlot && <p className="mt-1 text-[11px] text-red-600">{errors.preferredTimeSlot}</p>}
          </div>
        </div>

        {/* Approximate Budget */}
        <div className="mb-5" data-field="approximateBudget">
          <label className="block text-xs font-semibold text-[#333] mb-1.5">
            Approximate Budget <span className="text-red-500">*</span>
          </label>
          <div className="flex flex-wrap gap-2">
            {BUDGET_OPTIONS.map((budget) => {
              const isSelected = formData.approximateBudget === budget;
              return (
                <button
                  type="button"
                  key={budget}
                  onClick={() => handleChange('approximateBudget', budget)}
                  className={`px-3 py-1.5 rounded-full text-xs transition-colors border ${
                    isSelected
                      ? 'bg-[#4A0B13] text-[#F8F5EF] border-[#4A0B13] font-medium shadow-xs'
                      : 'bg-[#FBF9F4] text-[#555] border-[#E6DFD3] hover:border-[#C2AA6A] hover:bg-white'
                  }`}
                >
                  {budget}
                </button>
              );
            })}
          </div>
        </div>

        {/* Additional Requirements */}
        <div>
          <label className="block text-xs font-semibold text-[#333] mb-1.5">
            Additional Requirements / Special Request <span className="text-[#888] font-normal">(Optional)</span>
          </label>
          <textarea
            rows={3}
            placeholder="Tell us about your wedding theme, desired karatage, custom design sketches, or any specific family heirloom inspiration..."
            value={formData.additionalRequirements}
            onChange={(e) => handleChange('additionalRequirements', e.target.value)}
            className="w-full p-3 text-xs sm:text-sm bg-[#FBF9F4] border border-[#E6DFD3] rounded-sm focus:outline-none focus:bg-white focus:border-[#C2AA6A] text-[#222] transition-colors resize-y placeholder-[#999]"
          />
        </div>
      </div>

      {/* SECTION 3: Consent Checkbox */}
      <div className="mb-6 p-3 sm:p-4 rounded-sm bg-[#F8F5EF] border border-[#E6DFD3]" data-field="consentAgreed">
        <label className="flex items-start gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={formData.consentAgreed}
            onChange={(e) => handleChange('consentAgreed', e.target.checked)}
            className="mt-0.5 w-4 h-4 rounded text-[#8B1E2D] focus:ring-[#C2AA6A] border-[#D8CFBD]"
          />
          <span className="text-xs text-[#444] leading-relaxed">
            I agree to be contacted by <strong className="text-[#4A0B13]">Rishi Lal Jewellers</strong> regarding my consultation request via Phone, WhatsApp, or Email in accordance with the luxury atelier privacy guidelines. <span className="text-red-500">*</span>
          </span>
        </label>
        {errors.consentAgreed && <p className="mt-2 text-[11px] text-red-600 pl-7">{errors.consentAgreed}</p>}
      </div>

      {/* Submit & Cancel Buttons */}
      <div className="flex flex-col sm:flex-row items-center justify-end gap-3 pt-2">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="w-full sm:w-auto px-5 py-3 text-xs uppercase tracking-widest font-semibold text-[#666] hover:text-[#222] transition-colors order-2 sm:order-1"
          >
            Cancel
          </button>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full sm:w-auto min-w-[240px] px-8 py-3.5 bg-gradient-to-r from-[#4A0B13] via-[#8B1E2D] to-[#4A0B13] hover:from-[#37070D] hover:to-[#731925] text-white text-xs sm:text-sm uppercase tracking-widest font-semibold rounded-sm transition-all shadow-md hover:shadow-lg disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2 border border-[#C2AA6A]/40 order-1 sm:order-2"
        >
          {submitting ? (
            <>
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              <span>Submitting Request...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4 text-[#C2AA6A]" />
              <span>Request a Consultation</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
}
