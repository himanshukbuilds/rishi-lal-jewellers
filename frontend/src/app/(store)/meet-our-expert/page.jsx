import React from 'react';
import ConsultationForm from '@/components/consultation/ConsultationForm';
import { BRAND_CONFIG } from '@/config/brandConfig';
import {
  Sparkles,
  Phone,
  Mail,
  MapPin,
  Clock,
  ShieldCheck,
  Crown,
  Gem,
  Award,
  CalendarCheck
} from 'lucide-react';

export const metadata = {
  title: 'Meet Our Expert — Personalised Jewellery Advisory | Rishi Lal Jewellers',
  description:
    'Schedule a private appointment with our master gemologists and bridal trousseau curators. Experience bespoke bridal consultation at Rishi Lal Jewellers.',
  keywords: [
    'Jewellery Consultation',
    'Meet Our Expert',
    'Bridal Jewellery Advisory',
    'Custom Jewellery Design',
    'Rishi Lal Jewellers Consultation',
    'Private Diamond Viewing',
  ],
};

export default function MeetOurExpertPage() {
  return (
    <div className="bg-[#FAF8F5] min-h-screen py-6 sm:py-12 px-3 sm:px-6 lg:px-8 font-sans">
      <div className="max-w-5xl mx-auto">
        {/* Luxury Top Banner */}
        <div className="relative mb-8 sm:mb-12 rounded-sm overflow-hidden bg-gradient-to-r from-[#2A080E] via-[#4A0B13] to-[#2A080E] text-[#F8F5EF] p-6 sm:p-12 border border-[#C2AA6A]/40 shadow-xl text-center">
          {/* Subtle decorative gold border lines */}
          <div className="absolute inset-2 sm:inset-3 border border-[#C2AA6A]/20 pointer-events-none rounded-sm" />

          <div className="relative z-10 max-w-2xl mx-auto">
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#C2AA6A]/15 border border-[#C2AA6A]/40 text-[#C2AA6A] text-[11px] uppercase tracking-widest font-semibold mb-3">
              <CalendarCheck className="w-3.5 h-3.5" />
              <span>Private Jewellery Concierge</span>
            </div>

            <h1 className="font-serif text-3xl sm:text-4xl md:text-5xl font-normal tracking-tight text-white mb-3">
              Meet Our Expert
            </h1>

            <p className="text-xs sm:text-sm text-[#F0EBE1]/90 leading-relaxed font-light">
              From choosing your once-in-a-lifetime bridal choker to selecting certified solitaires and custom family heirlooms, our master gemologists bring 70+ years of purveyor trust to your service.
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-4 text-xs text-[#C2AA6A]">
              <span className="flex items-center gap-1.5">
                <Crown className="w-4 h-4 text-[#C2AA6A]" />
                Bespoke Atelier Design
              </span>
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#C2AA6A]" />
                100% Purity Hallmarking
              </span>
              <span className="flex items-center gap-1.5">
                <Gem className="w-4 h-4 text-[#C2AA6A]" />
                Natural Certified Diamonds
              </span>
            </div>
          </div>
        </div>

        {/* The Consultation Form Component */}
        <div className="mb-12">
          <ConsultationForm />
        </div>

        {/* Bottom Concierge & Atelier Details */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6 text-xs text-[#555]">
          <div className="p-5 bg-white rounded-sm border border-[#E6DFD3] shadow-xs">
            <div className="w-9 h-9 rounded-full bg-[#8B1E2D]/10 text-[#8B1E2D] flex items-center justify-center mb-3">
              <MapPin className="w-4 h-4 text-[#C2AA6A]" />
            </div>
            <h3 className="font-serif text-base text-[#4A0B13] font-semibold mb-1">Flagship Atelier</h3>
            <p className="leading-relaxed text-[#666]">
              {BRAND_CONFIG.flagshipStore.formattedAddress}
            </p>
          </div>

          <div className="p-5 bg-white rounded-sm border border-[#E6DFD3] shadow-xs">
            <div className="w-9 h-9 rounded-full bg-[#8B1E2D]/10 text-[#8B1E2D] flex items-center justify-center mb-3">
              <Phone className="w-4 h-4 text-[#C2AA6A]" />
            </div>
            <h3 className="font-serif text-base text-[#4A0B13] font-semibold mb-1">Immediate Assistance</h3>
            <p className="leading-relaxed text-[#666]">
              Direct Phone: <a href={`tel:${BRAND_CONFIG.contact.phoneRaw}`} className="text-[#8B1E2D] font-bold underline">{BRAND_CONFIG.contact.phone}</a><br />
              WhatsApp: <a href={`https://wa.me/91${BRAND_CONFIG.contact.whatsappRaw}`} target="_blank" rel="noopener noreferrer" className="text-[#8B1E2D] font-bold underline">{BRAND_CONFIG.contact.whatsapp}</a>
            </p>
          </div>

          <div className="p-5 bg-white rounded-sm border border-[#E6DFD3] shadow-xs">
            <div className="w-9 h-9 rounded-full bg-[#8B1E2D]/10 text-[#8B1E2D] flex items-center justify-center mb-3">
              <Clock className="w-4 h-4 text-[#C2AA6A]" />
            </div>
            <h3 className="font-serif text-base text-[#4A0B13] font-semibold mb-1">Consultation Hours</h3>
            <p className="leading-relaxed text-[#666]">
              {BRAND_CONFIG.contact.hours}<br />
              Personalized private viewing suites available.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
