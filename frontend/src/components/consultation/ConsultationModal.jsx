'use client';

import React, { useEffect } from 'react';
import { X, Sparkles } from 'lucide-react';
import ConsultationForm from './ConsultationForm';

export default function ConsultationModal({ isOpen, onClose }) {
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      const handleKeyDown = (e) => {
        if (e.key === 'Escape') onClose();
      };
      window.addEventListener('keydown', handleKeyDown);
      return () => {
        document.body.style.overflow = 'unset';
        window.removeEventListener('keydown', handleKeyDown);
      };
    }
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 md:p-6 animate-fade-in font-sans">
      {/* Dark backdrop with blur */}
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-xs transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal Dialog Card */}
      <div className="relative w-full max-w-3xl max-h-[92vh] overflow-y-auto bg-white rounded-sm shadow-2xl z-10 border border-[#C2AA6A]/60 flex flex-col">
        {/* Floating Close Button */}
        <button
          onClick={onClose}
          className="absolute top-3.5 right-3.5 sm:top-4 sm:right-4 z-20 p-2 text-[#4A0B13] hover:text-[#8B1E2D] bg-[#F8F5EF] hover:bg-white rounded-full border border-[#E6DFD3] transition-colors shadow-xs"
          aria-label="Close Consultation Form"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Body */}
        <ConsultationForm isModal={true} onCancel={onClose} />
      </div>
    </div>
  );
}
