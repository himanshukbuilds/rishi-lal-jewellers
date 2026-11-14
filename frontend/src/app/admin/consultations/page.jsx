'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  CalendarCheck,
  Search,
  CheckCircle2,
  Clock,
  Phone,
  Mail,
  MapPin,
  Eye,
  X,
  Check,
  ChevronDown,
  Sparkles,
  MessageCircle,
  PhoneCall,
  Video,
  Store,
  RefreshCw,
  AlertCircle,
  Filter,
  FileText,
  User,
  Crown
} from 'lucide-react';
import { api } from '@/services/api';

const STATUS_BADGES = {
  Pending: { bg: 'bg-amber-100', text: 'text-amber-800', border: 'border-amber-300' },
  Contacted: { bg: 'bg-blue-100', text: 'text-blue-800', border: 'border-blue-300' },
  Confirmed: { bg: 'bg-emerald-100', text: 'text-emerald-800', border: 'border-emerald-300' },
  Completed: { bg: 'bg-purple-100', text: 'text-purple-800', border: 'border-purple-300' },
  Cancelled: { bg: 'bg-rose-100', text: 'text-rose-800', border: 'border-rose-300' },
};

const METHOD_ICONS = {
  'Visit Our Store': Store,
  'Phone Call': PhoneCall,
  'WhatsApp': MessageCircle,
  'Video Consultation': Video,
};

export default function AdminConsultationsPage() {
  const queryClient = useQueryClient();

  const [statusFilter, setStatusFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [selectedConsultation, setSelectedConsultation] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);
  const [modalStatus, setModalStatus] = useState('');
  const [modalNotes, setModalNotes] = useState('');

  // Fetch Consultations from Backend API
  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ['admin-consultations', statusFilter, searchTerm, page],
    queryFn: () =>
      api.getAdminConsultations({
        status: statusFilter !== 'all' ? statusFilter : undefined,
        search: searchTerm.trim() || undefined,
        page,
        limit: 15,
      }),
  });

  const consultations = data?.consultations || [];
  const stats = data?.stats || { total: 0, pending: 0, contacted: 0, confirmed: 0, completed: 0, cancelled: 0 };
  const totalPages = data?.totalPages || 1;
  const totalCount = data?.totalCount || 0;

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Update Status Mutation
  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status, adminNotes }) =>
      api.updateAdminConsultationStatus(id, { status, adminNotes }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['admin-consultations'] });
      if (selectedConsultation && selectedConsultation._id === res.consultation._id) {
        setSelectedConsultation(res.consultation);
      }
      showToast(res.message || 'Consultation request updated successfully!');
    },
    onError: (err) => {
      alert(`Error updating consultation: ${err.message}`);
    },
  });

  const handleOpenDetail = (consultation) => {
    setSelectedConsultation(consultation);
    setModalStatus(consultation.status);
    setModalNotes(consultation.adminNotes || '');
  };

  const handleQuickStatusChange = (id, newStatus) => {
    updateStatusMutation.mutate({ id, status: newStatus });
  };

  const handleSaveModalUpdates = (e) => {
    e.preventDefault();
    if (!selectedConsultation) return;
    updateStatusMutation.mutate({
      id: selectedConsultation._id,
      status: modalStatus,
      adminNotes: modalNotes,
    });
  };

  return (
    <div className="space-y-6 font-sans">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-6 right-6 z-50 p-4 bg-emerald-950 text-gold-300 border border-gold-400 rounded-sm shadow-xl text-xs flex items-center gap-2 animate-fade-in font-sans">
          <Check className="w-4 h-4 text-gold-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-sans text-gold-700 uppercase tracking-widest font-semibold block">
            Advisory &amp; Appointments
          </span>
          <h1 className="font-serif text-3xl font-normal text-emerald-950">
            Consultation Requests
          </h1>
          <p className="text-xs text-charcoal-600 mt-0.5">
            Manage customer appointments, bridal trousseau bookings, and custom atelier requests.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => refetch()}
            disabled={isFetching}
            className="px-3 py-2 bg-white hover:bg-ivory-50 border border-gold-300/80 rounded-sm text-xs font-medium text-emerald-950 flex items-center gap-1.5 transition-colors shadow-2xs"
            title="Refresh Inquiries"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-gold-700 ${isFetching ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Stat Cards Breakdown */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div
          onClick={() => { setStatusFilter('all'); setPage(1); }}
          className={`p-3.5 rounded-sm border cursor-pointer transition-all ${
            statusFilter === 'all'
              ? 'bg-emerald-950 text-ivory-50 border-gold-400 shadow-sm'
              : 'bg-white text-emerald-950 border-gold-300/50 hover:border-gold-400'
          }`}
        >
          <span className="text-[10px] uppercase tracking-wider font-semibold opacity-75 block">Total Requests</span>
          <span className="text-2xl font-serif font-bold block mt-1">{stats.total}</span>
        </div>

        <div
          onClick={() => { setStatusFilter('Pending'); setPage(1); }}
          className={`p-3.5 rounded-sm border cursor-pointer transition-all ${
            statusFilter === 'Pending'
              ? 'bg-amber-800 text-white border-amber-500 shadow-sm'
              : 'bg-white text-emerald-950 border-amber-300/60 hover:border-amber-400'
          }`}
        >
          <span className="text-[10px] uppercase tracking-wider font-semibold text-amber-700 block">Pending</span>
          <span className="text-2xl font-serif font-bold text-amber-800 block mt-1">{stats.pending}</span>
        </div>

        <div
          onClick={() => { setStatusFilter('Contacted'); setPage(1); }}
          className={`p-3.5 rounded-sm border cursor-pointer transition-all ${
            statusFilter === 'Contacted'
              ? 'bg-blue-800 text-white border-blue-500 shadow-sm'
              : 'bg-white text-emerald-950 border-blue-300/60 hover:border-blue-400'
          }`}
        >
          <span className="text-[10px] uppercase tracking-wider font-semibold text-blue-700 block">Contacted</span>
          <span className="text-2xl font-serif font-bold text-blue-800 block mt-1">{stats.contacted}</span>
        </div>

        <div
          onClick={() => { setStatusFilter('Confirmed'); setPage(1); }}
          className={`p-3.5 rounded-sm border cursor-pointer transition-all ${
            statusFilter === 'Confirmed'
              ? 'bg-emerald-800 text-white border-emerald-500 shadow-sm'
              : 'bg-white text-emerald-950 border-emerald-300/60 hover:border-emerald-400'
          }`}
        >
          <span className="text-[10px] uppercase tracking-wider font-semibold text-emerald-700 block">Confirmed</span>
          <span className="text-2xl font-serif font-bold text-emerald-800 block mt-1">{stats.confirmed}</span>
        </div>

        <div
          onClick={() => { setStatusFilter('Completed'); setPage(1); }}
          className={`p-3.5 rounded-sm border cursor-pointer transition-all ${
            statusFilter === 'Completed'
              ? 'bg-purple-800 text-white border-purple-500 shadow-sm'
              : 'bg-white text-emerald-950 border-purple-300/60 hover:border-purple-400'
          }`}
        >
          <span className="text-[10px] uppercase tracking-wider font-semibold text-purple-700 block">Completed</span>
          <span className="text-2xl font-serif font-bold text-purple-800 block mt-1">{stats.completed}</span>
        </div>

        <div
          onClick={() => { setStatusFilter('Cancelled'); setPage(1); }}
          className={`p-3.5 rounded-sm border cursor-pointer transition-all ${
            statusFilter === 'Cancelled'
              ? 'bg-rose-800 text-white border-rose-500 shadow-sm'
              : 'bg-white text-emerald-950 border-rose-300/60 hover:border-rose-400'
          }`}
        >
          <span className="text-[10px] uppercase tracking-wider font-semibold text-rose-700 block">Cancelled</span>
          <span className="text-2xl font-serif font-bold text-rose-800 block mt-1">{stats.cancelled}</span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-sm border border-gold-300/50 shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
        {/* Search */}
        <div className="relative w-full md:w-96">
          <input
            type="text"
            placeholder="Search by patron name, phone, city, or ID..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setPage(1);
            }}
            className="w-full pl-9 pr-3 py-2 text-xs border border-gold-300 rounded-sm focus:outline-none focus:border-gold-600 text-emerald-950 font-sans"
          />
          <Search className="w-4 h-4 text-gold-700 absolute left-3 top-2.5" />
        </div>

        {/* Status Filter Dropdown */}
        <div className="flex items-center gap-2 w-full md:w-auto">
          <Filter className="w-3.5 h-3.5 text-gold-700" />
          <span className="text-xs text-charcoal-600 font-medium whitespace-nowrap">Filter by Status:</span>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-1.5 text-xs bg-ivory-50 border border-gold-300 rounded-sm text-emerald-950 focus:outline-none focus:border-gold-600 font-medium"
          >
            <option value="all">All Statuses ({stats.total})</option>
            <option value="Pending">Pending ({stats.pending})</option>
            <option value="Contacted">Contacted ({stats.contacted})</option>
            <option value="Confirmed">Confirmed ({stats.confirmed})</option>
            <option value="Completed">Completed ({stats.completed})</option>
            <option value="Cancelled">Cancelled ({stats.cancelled})</option>
          </select>
        </div>
      </div>

      {/* Consultations Table */}
      <div className="bg-white rounded-sm border border-gold-300/50 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-sans">
            <thead className="bg-ivory-100 text-charcoal-600 uppercase tracking-wider text-[10px] border-b border-gold-200">
              <tr>
                <th className="py-3 px-4">Ref &amp; Date</th>
                <th className="py-3 px-4">Patron Details</th>
                <th className="py-3 px-4">Consultation Focus</th>
                <th className="py-3 px-4">Preferred Slot</th>
                <th className="py-3 px-4">Budget Range</th>
                <th className="py-3 px-4">Current Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ivory-200">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-charcoal-500">
                    <div className="w-6 h-6 border-2 border-gold-400 border-t-emerald-950 rounded-full animate-spin mx-auto mb-2" />
                    <span>Loading consultation requests...</span>
                  </td>
                </tr>
              ) : consultations.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-charcoal-500 italic">
                    No consultation requests found matching your query.
                  </td>
                </tr>
              ) : (
                consultations.map((c) => {
                  const badge = STATUS_BADGES[c.status] || STATUS_BADGES.Pending;
                  const MethodIcon = METHOD_ICONS[c.consultationMethod] || PhoneCall;
                  const formattedSubmittedDate = new Date(c.createdAt).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  });

                  return (
                    <tr key={c._id} className="hover:bg-ivory-50/70 transition-colors">
                      {/* Ref ID & Submission Date */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="font-mono font-bold text-emerald-950 block">
                          {c.consultationNumber || 'RLJ-EXP-N/A'}
                        </span>
                        <span className="text-[10px] text-charcoal-500 block mt-0.5">
                          {formattedSubmittedDate}
                        </span>
                      </td>

                      {/* Customer Info */}
                      <td className="py-3 px-4">
                        <span className="font-semibold text-emerald-950 text-sm block">
                          {c.fullName}
                        </span>
                        <div className="flex items-center gap-2 mt-0.5 text-[11px] text-charcoal-600">
                          <span className="font-mono">{c.mobileNumber}</span>
                          <span className="text-charcoal-300">&middot;</span>
                          <span>{c.city}</span>
                        </div>
                        <span className="text-[10px] text-charcoal-500 block truncate max-w-[200px]">
                          {c.email}
                        </span>
                      </td>

                      {/* Consultation Focus & Method */}
                      <td className="py-3 px-4">
                        <span className="font-medium text-emerald-950 block">
                          {c.lookingFor}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[10px] text-gold-800 font-medium mt-0.5">
                          <MethodIcon className="w-3 h-3 text-gold-700" />
                          <span>{c.consultationMethod}</span>
                        </span>
                      </td>

                      {/* Preferred Schedule */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="font-medium text-emerald-950 block">
                          {c.preferredDate}
                        </span>
                        <span className="text-[10px] text-charcoal-500 block mt-0.5">
                          {c.preferredTimeSlot}
                        </span>
                      </td>

                      {/* Budget */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-ivory-100 text-emerald-950 border border-gold-200">
                          {c.approximateBudget}
                        </span>
                      </td>

                      {/* Status Dropdown */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <select
                          value={c.status}
                          onChange={(e) => handleQuickStatusChange(c._id, e.target.value)}
                          className={`px-2.5 py-1 rounded text-[10px] font-bold uppercase tracking-wider border cursor-pointer focus:outline-none ${badge.bg} ${badge.text} ${badge.border}`}
                        >
                          <option value="Pending">Pending</option>
                          <option value="Contacted">Contacted</option>
                          <option value="Confirmed">Confirmed</option>
                          <option value="Completed">Completed</option>
                          <option value="Cancelled">Cancelled</option>
                        </select>
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          onClick={() => handleOpenDetail(c)}
                          className="px-3 py-1.5 bg-gold-50 hover:bg-gold-100 text-gold-900 border border-gold-300 rounded-sm font-semibold text-[11px] inline-flex items-center gap-1 transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5 text-gold-700" />
                          <span>View Details</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        {totalPages > 1 && (
          <div className="p-3 bg-ivory-50 border-t border-gold-200 flex items-center justify-between text-xs text-charcoal-600">
            <span>
              Showing Page <strong className="text-emerald-950">{page}</strong> of{' '}
              <strong className="text-emerald-950">{totalPages}</strong> ({totalCount} total inquiries)
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="px-3 py-1 bg-white border border-gold-300 rounded-sm disabled:opacity-50 hover:bg-ivory-100 font-medium"
              >
                Previous
              </button>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="px-3 py-1 bg-white border border-gold-300 rounded-sm disabled:opacity-50 hover:bg-ivory-100 font-medium"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* DETAIL DRAWER / MODAL */}
      {selectedConsultation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in font-sans">
          <div className="bg-white rounded-sm border border-gold-400 w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl flex flex-col">
            {/* Modal Header */}
            <div className="p-5 bg-emerald-950 text-ivory-50 flex items-center justify-between border-b border-gold-400/30">
              <div>
                <span className="text-[10px] text-gold-400 uppercase tracking-widest font-semibold block">
                  Consultation Request Dossier
                </span>
                <h2 className="font-serif text-xl sm:text-2xl font-normal text-ivory-50">
                  {selectedConsultation.fullName} &middot; {selectedConsultation.consultationNumber}
                </h2>
              </div>
              <button
                onClick={() => setSelectedConsultation(null)}
                className="p-1.5 text-gold-300 hover:text-white rounded-full hover:bg-emerald-900 transition-colors"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-5 sm:p-6 space-y-6 text-xs text-charcoal-700">
              {/* Quick Contact Action Bar */}
              <div className="flex flex-wrap items-center gap-2 p-3 bg-ivory-50 border border-gold-200 rounded-sm">
                <a
                  href={`https://wa.me/91${selectedConsultation.mobileNumber.replace(/\D/g, '')}?text=Hello%20${encodeURIComponent(selectedConsultation.fullName)},%20greetings%20from%20Rishi%20Lal%20Jewellers!%20We%20received%20your%20consultation%20request%20(${selectedConsultation.consultationNumber})%20for%20${encodeURIComponent(selectedConsultation.lookingFor)}.`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded font-medium flex items-center gap-1.5 transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>WhatsApp Patron</span>
                </a>

                <a
                  href={`tel:${selectedConsultation.mobileNumber.replace(/\D/g, '')}`}
                  className="px-3 py-1.5 bg-emerald-950 hover:bg-emerald-900 text-gold-300 rounded font-medium flex items-center gap-1.5 transition-colors"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>Call {selectedConsultation.mobileNumber}</span>
                </a>

                <a
                  href={`mailto:${selectedConsultation.email}?subject=Rishi%20Lal%20Jewellers%20Consultation%20(${selectedConsultation.consultationNumber})&body=Dear%20${encodeURIComponent(selectedConsultation.fullName)},`}
                  className="px-3 py-1.5 bg-white hover:bg-ivory-100 text-charcoal-700 border border-gold-300 rounded font-medium flex items-center gap-1.5 transition-colors"
                >
                  <Mail className="w-3.5 h-3.5 text-gold-700" />
                  <span>Send Email</span>
                </a>
              </div>

              {/* Grid: Patron & Consultation Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Personal Information */}
                <div className="p-4 bg-white border border-gold-200 rounded-sm space-y-2.5">
                  <h3 className="font-serif text-sm font-semibold text-emerald-950 pb-1 border-b border-ivory-200 flex items-center gap-1.5">
                    <User className="w-4 h-4 text-gold-700" />
                    <span>Patron Information</span>
                  </h3>
                  <div>
                    <span className="text-[10px] text-charcoal-500 uppercase tracking-wider block">Full Name</span>
                    <span className="font-semibold text-emerald-950 text-sm">{selectedConsultation.fullName}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-charcoal-500 uppercase tracking-wider block">Mobile Number</span>
                    <span className="font-mono font-medium text-emerald-950">{selectedConsultation.mobileNumber}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-charcoal-500 uppercase tracking-wider block">Email Address</span>
                    <span className="text-emerald-950">{selectedConsultation.email}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-charcoal-500 uppercase tracking-wider block">City / Residence</span>
                    <span className="text-emerald-950 font-medium">{selectedConsultation.city}</span>
                  </div>
                </div>

                {/* Consultation Details */}
                <div className="p-4 bg-white border border-gold-200 rounded-sm space-y-2.5">
                  <h3 className="font-serif text-sm font-semibold text-emerald-950 pb-1 border-b border-ivory-200 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-gold-700" />
                    <span>Appointment Preferences</span>
                  </h3>
                  <div>
                    <span className="text-[10px] text-charcoal-500 uppercase tracking-wider block">Looking For</span>
                    <span className="font-semibold text-emerald-950">{selectedConsultation.lookingFor}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-charcoal-500 uppercase tracking-wider block">Method</span>
                    <span className="text-emerald-950 font-medium">{selectedConsultation.consultationMethod}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-charcoal-500 uppercase tracking-wider block">Preferred Schedule</span>
                    <span className="font-medium text-emerald-950">
                      {selectedConsultation.preferredDate} &middot; {selectedConsultation.preferredTimeSlot}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-charcoal-500 uppercase tracking-wider block">Budget Range</span>
                    <span className="font-semibold text-gold-800">{selectedConsultation.approximateBudget}</span>
                  </div>
                </div>
              </div>

              {/* Additional Requirements */}
              <div className="p-4 bg-ivory-50 border border-gold-200 rounded-sm">
                <span className="text-[10px] text-charcoal-500 uppercase tracking-wider block font-semibold mb-1">
                  Additional Requirements / Patron Notes
                </span>
                <p className="text-xs text-charcoal-800 leading-relaxed whitespace-pre-wrap">
                  {selectedConsultation.additionalRequirements || 'No special requirements noted.'}
                </p>
              </div>

              {/* Status Update & Admin Notes Form */}
              <form onSubmit={handleSaveModalUpdates} className="p-4 bg-gold-50/50 border border-gold-300 rounded-sm space-y-4">
                <h3 className="font-serif text-sm font-semibold text-emerald-950 flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-gold-700" />
                  <span>Atelier Status &amp; Internal Notes</span>
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-semibold text-emerald-950 mb-1">
                      Update Consultation Status
                    </label>
                    <select
                      value={modalStatus}
                      onChange={(e) => setModalStatus(e.target.value)}
                      className="w-full p-2 text-xs border border-gold-300 rounded-sm bg-white focus:outline-none focus:border-gold-600 font-medium"
                    >
                      <option value="Pending">Pending (New Request)</option>
                      <option value="Contacted">Contacted (Message / Call Initiated)</option>
                      <option value="Confirmed">Confirmed (Appointment Scheduled)</option>
                      <option value="Completed">Completed (Consultation Finished)</option>
                      <option value="Cancelled">Cancelled</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-emerald-950 mb-1">
                      Submission Timestamp
                    </label>
                    <span className="block p-2 text-xs bg-ivory-100 border border-ivory-300 rounded-sm text-charcoal-600">
                      {new Date(selectedConsultation.createdAt).toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-emerald-950 mb-1">
                    Internal Curator Notes (Visible to Administrators only)
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Enter notes on customer preferences, assigned jewellery expert, appointment outcome, or follow-up dates..."
                    value={modalNotes}
                    onChange={(e) => setModalNotes(e.target.value)}
                    className="w-full p-2.5 text-xs bg-white border border-gold-300 rounded-sm focus:outline-none focus:border-gold-600"
                  />
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setSelectedConsultation(null)}
                    className="px-4 py-2 text-xs font-semibold text-charcoal-600 hover:text-charcoal-900"
                  >
                    Close
                  </button>
                  <button
                    type="submit"
                    disabled={updateStatusMutation.isPending}
                    className="px-5 py-2 bg-emerald-950 hover:bg-emerald-900 text-gold-300 text-xs uppercase tracking-wider font-semibold rounded-sm transition-colors shadow-sm disabled:opacity-70 flex items-center gap-1.5"
                  >
                    {updateStatusMutation.isPending ? (
                      <span>Saving...</span>
                    ) : (
                      <>
                        <Check className="w-3.5 h-3.5 text-gold-400" />
                        <span>Save Status &amp; Notes</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
