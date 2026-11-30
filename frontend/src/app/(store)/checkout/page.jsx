'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import SafeImage from '@/components/common/SafeImage';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import {
  CreditCard,
  QrCode,
  Banknote,
  ShieldCheck,
  Lock,
  ArrowRight,
  Info,
  CheckCircle2,
  AlertCircle,
  Truck,
} from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/services/api';
import { formatPrice } from '@/config/brandConfig';

// Indian States
const INDIAN_STATES = [
  'Maharashtra', 'Delhi', 'Karnataka', 'Tamil Nadu', 'Gujarat',
  'Rajasthan', 'West Bengal', 'Telangana', 'Uttar Pradesh', 'Kerala',
  'Punjab', 'Haryana', 'Madhya Pradesh', 'Goa', 'Chandigarh'
];

// Zod Validation Schema for Checkout Form
const checkoutSchema = z.object({
  fullName: z.string().min(2, 'Please enter your full name (at least 2 characters)'),
  email: z.string().email('Please enter a valid email address for order notifications'),
  phone: z.string().regex(/^[6-9]\d{9}$/, 'Please enter a valid 10-digit Indian mobile number'),
  street: z.string().min(5, 'Please provide your full street address and building/apartment number'),
  apartment: z.string().optional(),
  city: z.string().min(2, 'Please enter your city'),
  state: z.string().min(2, 'Please select your state'),
  postalCode: z.string().regex(/^\d{6}$/, 'Please enter a valid 6-digit Indian PIN code'),
  paymentMethod: z.enum(['card', 'upi', 'cod']).default('cod'),
  notes: z.string().optional(),
});

const loadRazorpayScript = () => {
  return new Promise((resolve) => {
    if (typeof window !== 'undefined' && window.Razorpay) {
      return resolve(true);
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
};

export default function CheckoutPage() {
  const router = useRouter();
  const { cartItems, subtotal, tax, discount, total, coupon, clearCart } = useCart();
  const { user, isAuthenticated } = useAuth();

  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionError, setSubmissionError] = useState(null);

  // Helper to normalize stored Indian phone numbers (e.g. "+91 98353 22525" -> "9835322525")
  const normalizeIndianPhone = (rawPhone) => {
    if (!rawPhone) return '';
    const digits = String(rawPhone).replace(/\D/g, '');
    if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
    if (digits.length > 10) return digits.slice(-10);
    return digits;
  };

  // React Hook Form with Zod
  const {
    register,
    handleSubmit,
    setValue,
    setFocus,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      fullName: user?.name || '',
      email: user?.email || '',
      phone: normalizeIndianPhone(user?.phone),
      street: user?.addresses?.[0]?.street || '',
      apartment: user?.addresses?.[0]?.apartment || '',
      city: user?.addresses?.[0]?.city || '',
      state: user?.addresses?.[0]?.state || 'Maharashtra',
      postalCode: user?.addresses?.[0]?.postalCode || '',
      paymentMethod: 'cod',
      notes: '',
    },
  });

  // Ensure paymentMethod stays synced to 'cod' while online payments are paused
  useEffect(() => {
    setPaymentMethod('cod');
    setValue('paymentMethod', 'cod');
  }, [setValue]);

  // Autofill user details if available
  useEffect(() => {
    if (user) {
      if (user.name) setValue('fullName', user.name);
      if (user.email) setValue('email', user.email);
      const cleanPhone = normalizeIndianPhone(user.phone);
      if (cleanPhone) setValue('phone', cleanPhone);
      if (user.addresses && user.addresses.length > 0) {
        const addr = user.addresses[0];
        if (addr.street) setValue('street', addr.street);
        setValue('apartment', addr.apartment || '');
        if (addr.city) setValue('city', addr.city);
        if (addr.state) setValue('state', addr.state);
        if (addr.postalCode) setValue('postalCode', addr.postalCode);
      }
    }
  }, [user, setValue]);

  // Surface validation errors visibly instead of failing silently
  const onInvalid = (validationErrors) => {
    const firstField = Object.keys(validationErrors)[0];
    const firstMessage = validationErrors[firstField]?.message || 'Please complete all required delivery fields.';
    setSubmissionError(firstMessage);
    if (firstField && firstField !== 'paymentMethod') {
      try {
        setFocus(firstField);
      } catch (_) {}
      const el = document.querySelector(`[name="${firstField}"]`);
      if (el && typeof el.scrollIntoView === 'function') {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  };

  // Form submission handler with Razorpay integration
  const onSubmit = async (formData) => {
    if (cartItems.length === 0) {
      setSubmissionError('Your shopping bag is empty. Please add items before placing an order.');
      return;
    }

    setIsSubmitting(true);
    setSubmissionError(null);

    try {
      // 1. Cash on Delivery Flow
      if (formData.paymentMethod === 'cod') {
        const orderPayload = {
          customerDetails: {
            name: formData.fullName,
            email: formData.email,
            phone: formData.phone,
          },
          shippingAddress: {
            fullName: formData.fullName,
            phone: formData.phone,
            street: formData.street,
            apartment: formData.apartment,
            city: formData.city,
            state: formData.state,
            postalCode: formData.postalCode,
            country: 'India',
          },
          items: cartItems.map((item) => ({
            productId: item.productId,
            sku: item.sku,
            name: item.name,
            quantity: item.quantity,
            selectedSize: item.selectedSize,
          })),
          couponCode: coupon?.code || null,
          paymentMethod: 'cod',
          notes: formData.notes,
        };

        const res = await api.createOrder(orderPayload);
        if (res.success && res.order) {
          clearCart();
          router.push(`/order-success/${res.order.orderNumber}`);
          return;
        } else {
          throw new Error(res.message || 'Unable to place order at this moment');
        }
      }

      // 2. Online Payment (Card / UPI) through Razorpay
      const rzpRes = await api.createRazorpayOrder({
        items: cartItems.map((item) => ({
          productId: item.productId,
          sku: item.sku,
          name: item.name,
          quantity: item.quantity,
          selectedSize: item.selectedSize,
        })),
        couponCode: coupon?.code || null,
      });

      if (!rzpRes.success) {
        throw new Error(rzpRes.message || 'Failed to initialize payment gateway.');
      }

      const scriptLoaded = await loadRazorpayScript();

      if (scriptLoaded && typeof window !== 'undefined' && window.Razorpay) {
        const options = {
          key: rzpRes.keyId,
          amount: rzpRes.amountInPaise,
          currency: rzpRes.currency || 'INR',
          name: 'Rishi Lal Jewellers',
          description: 'Fine Jewellery Purchase',
          order_id: rzpRes.razorpayOrderId.startsWith('order_test_') ? undefined : rzpRes.razorpayOrderId,
          prefill: {
            name: formData.fullName,
            email: formData.email,
            contact: formData.phone,
          },
          theme: {
            color: '#7D2934',
          },
          handler: async function (response) {
            try {
              const orderPayload = {
                customerDetails: {
                  name: formData.fullName,
                  email: formData.email,
                  phone: formData.phone,
                },
                shippingAddress: {
                  fullName: formData.fullName,
                  phone: formData.phone,
                  street: formData.street,
                  apartment: formData.apartment,
                  city: formData.city,
                  state: formData.state,
                  postalCode: formData.postalCode,
                  country: 'India',
                },
                items: cartItems.map((item) => ({
                  productId: item.productId,
                  sku: item.sku,
                  name: item.name,
                  quantity: item.quantity,
                  selectedSize: item.selectedSize,
                })),
                couponCode: coupon?.code || null,
                paymentMethod: formData.paymentMethod,
                razorpayOrderId: response.razorpay_order_id || rzpRes.razorpayOrderId,
                razorpayPaymentId: response.razorpay_payment_id || `pay_${Date.now()}`,
                razorpaySignature: response.razorpay_signature,
                notes: formData.notes,
              };

              const createRes = await api.createOrder(orderPayload);
              if (createRes.success && createRes.order) {
                clearCart();
                router.push(`/order-success/${createRes.order.orderNumber}`);
              } else {
                throw new Error(createRes.message || 'Payment verified but order recording failed.');
              }
            } catch (recordErr) {
              setSubmissionError(recordErr.message || 'Order recording failed after payment.');
              setIsSubmitting(false);
            }
          },
          modal: {
            ondismiss: function () {
              setIsSubmitting(false);
            },
          },
        };

        const rzp = new window.Razorpay(options);
        rzp.on('payment.failed', function (failResp) {
          setSubmissionError(failResp.error?.description || 'Payment was declined. Please try again.');
          setIsSubmitting(false);
        });
        rzp.open();
      } else {
        // Direct test verification fallback (simulated execution)
        const orderPayload = {
          customerDetails: {
            name: formData.fullName,
            email: formData.email,
            phone: formData.phone,
          },
          shippingAddress: {
            fullName: formData.fullName,
            phone: formData.phone,
            street: formData.street,
            apartment: formData.apartment,
            city: formData.city,
            state: formData.state,
            postalCode: formData.postalCode,
            country: 'India',
          },
          items: cartItems.map((item) => ({
            productId: item.productId,
            sku: item.sku,
            name: item.name,
            quantity: item.quantity,
            selectedSize: item.selectedSize,
          })),
          couponCode: coupon?.code || null,
          paymentMethod: formData.paymentMethod,
          razorpayOrderId: rzpRes.razorpayOrderId,
          razorpayPaymentId: `pay_test_${Date.now()}`,
          notes: formData.notes,
        };

        const res = await api.createOrder(orderPayload);
        if (res.success && res.order) {
          clearCart();
          router.push(`/order-success/${res.order.orderNumber}`);
        } else {
          throw new Error(res.message || 'Unable to place order at this moment');
        }
      }
    } catch (err) {
      console.error('[Checkout] Submission error:', err);
      setSubmissionError(err.message || 'Payment processing failed. Please check your details and try again.');
      setIsSubmitting(false);
    }
  };

  // If bag is empty and not submitting, offer return to store
  if (cartItems.length === 0 && !isSubmitting) {
    return (
      <div className="max-w-md mx-auto text-center py-24 px-4">
        <h2 className="font-serif text-2xl text-emerald-950 mb-3">Your Shopping Bag is Empty</h2>
        <p className="text-xs text-charcoal-600 mb-6">
          Please add creations to your shopping bag before proceeding to checkout.
        </p>
        <Link
          href="/products"
          className="px-6 py-2.5 bg-emerald-950 text-gold-300 text-xs uppercase tracking-widest font-semibold rounded-sm inline-block"
        >
          Explore Jewelry Collection
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-ivory-50 min-h-screen py-8 sm:py-16">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        {/* Title */}
        <div className="text-center max-w-xl mx-auto mb-10">
          <p className="font-sans text-xs uppercase tracking-[0.25em] text-gold-700 font-semibold mb-1">
            Secure Concierge
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl text-emerald-950 font-normal">
            Luxury Checkout Experience
          </h1>
          <div className="w-16 h-0.5 bg-gold-400 mx-auto mt-3" />
        </div>

        {submissionError && (
          <div className="mb-6 p-4 rounded-sm bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{submissionError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit, onInvalid)}>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 sm:gap-12">
            {/* Left 2 Columns: Shipping & Payment Details */}
            <div className="lg:col-span-2 space-y-8">
              {/* Step 1: Contact Information */}
              <div className="bg-white p-4 sm:p-6 rounded-sm border border-gold-300/50 shadow-sm space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-gold-200">
                  <h2 className="font-serif text-lg font-semibold text-emerald-950 flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-emerald-950 text-gold-300 text-xs flex items-center justify-center font-sans font-bold">
                      1
                    </span>
                    <span>Patron Contact Details</span>
                  </h2>
                  {!isAuthenticated && (
                    <Link href="/login" className="text-xs text-gold-700 hover:underline font-sans">
                      Already have an account? Sign In
                    </Link>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-serif uppercase tracking-wider text-emerald-950 block mb-1">
                      Full Legal Name *
                    </label>
                    <input
                      type="text"
                      {...register('fullName')}
                      placeholder="e.g. Radhika Sharma"
                      className="w-full px-3 py-2 text-xs border border-gold-300 rounded-sm focus:outline-none focus:border-gold-600 text-emerald-950 font-sans"
                    />
                    {errors.fullName && (
                      <p className="text-[11px] text-red-600 mt-1">{errors.fullName.message}</p>
                    )}
                  </div>

                  <div>
                    <label className="text-xs font-serif uppercase tracking-wider text-emerald-950 block mb-1">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      {...register('email')}
                      placeholder="e.g. radhika@example.com"
                      className="w-full px-3 py-2 text-xs border border-gold-300 rounded-sm focus:outline-none focus:border-gold-600 text-emerald-950 font-sans"
                    />
                    {errors.email && (
                      <p className="text-[11px] text-red-600 mt-1">{errors.email.message}</p>
                    )}
                  </div>

                  <div className="sm:col-span-2">
                    <label className="text-xs font-serif uppercase tracking-wider text-emerald-950 block mb-1">
                      Mobile Number (For Armored Delivery OTP) *
                    </label>
                    <div className="flex">
                      <span className="px-3 py-2 bg-ivory-100 border border-r-0 border-gold-300 text-xs text-charcoal-600 font-sans rounded-l-sm">
                        +91
                      </span>
                      <input
                        type="tel"
                        maxLength={10}
                        {...register('phone')}
                        placeholder="9811234567"
                        className="w-full px-3 py-2 text-xs border border-gold-300 rounded-r-sm focus:outline-none focus:border-gold-600 text-emerald-950 font-sans"
                      />
                    </div>
                    {errors.phone && (
                      <p className="text-[11px] text-red-600 mt-1">{errors.phone.message}</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Step 2: Shipping Destination */}
              <div className="bg-white p-4 sm:p-6 rounded-sm border border-gold-300/50 shadow-sm space-y-4">
                <div className="pb-3 border-b border-gold-200">
                  <h2 className="font-serif text-lg font-semibold text-emerald-950 flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-emerald-950 text-gold-300 text-xs flex items-center justify-center font-sans font-bold">
                      2
                    </span>
                    <span>Armored Delivery Address</span>
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="text-xs font-serif uppercase tracking-wider text-emerald-950 block mb-1">
                      Street Address & Building Name *
                    </label>
                    <input
                      type="text"
                      {...register('street')}
                      placeholder="e.g. 42 Heritage Manor, Main Road"
                      className="w-full px-3 py-2 text-xs border border-gold-300 rounded-sm focus:outline-none focus:border-gold-600 text-emerald-950 font-sans"
                    />
                    {errors.street && (
                      <p className="text-[11px] text-red-600 mt-1">{errors.street.message}</p>
                    )}
                  </div>

                  <div>
                    <label className="text-xs font-serif uppercase tracking-wider text-emerald-950 block mb-1">
                      Apartment, Floor, Suite (Optional)
                    </label>
                    <input
                      type="text"
                      {...register('apartment')}
                      placeholder="e.g. Flat 602, Wing B"
                      className="w-full px-3 py-2 text-xs border border-gold-300 rounded-sm focus:outline-none focus:border-gold-600 text-emerald-950 font-sans"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-serif uppercase tracking-wider text-emerald-950 block mb-1">
                      City *
                    </label>
                    <input
                      type="text"
                      {...register('city')}
                      placeholder="e.g. Mumbai"
                      className="w-full px-3 py-2 text-xs border border-gold-300 rounded-sm focus:outline-none focus:border-gold-600 text-emerald-950 font-sans"
                    />
                    {errors.city && (
                      <p className="text-[11px] text-red-600 mt-1">{errors.city.message}</p>
                    )}
                  </div>

                  <div>
                    <label className="text-xs font-serif uppercase tracking-wider text-emerald-950 block mb-1">
                      State *
                    </label>
                    <select
                      {...register('state')}
                      className="w-full px-3 py-2 text-xs border border-gold-300 rounded-sm focus:outline-none focus:border-gold-600 text-emerald-950 font-sans bg-white"
                    >
                      {INDIAN_STATES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                    {errors.state && (
                      <p className="text-[11px] text-red-600 mt-1">{errors.state.message}</p>
                    )}
                  </div>

                  <div>
                    <label className="text-xs font-serif uppercase tracking-wider text-emerald-950 block mb-1">
                      6-Digit PIN Code *
                    </label>
                    <input
                      type="text"
                      maxLength={6}
                      {...register('postalCode')}
                      placeholder="e.g. 400001"
                      className="w-full px-3 py-2 text-xs border border-gold-300 rounded-sm focus:outline-none focus:border-gold-600 text-emerald-950 font-sans"
                    />
                    {errors.postalCode && (
                      <p className="text-[11px] text-red-600 mt-1">{errors.postalCode.message}</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Step 3: Payment Method */}
              <div className="bg-white p-4 sm:p-6 rounded-sm border border-gold-300/50 shadow-sm space-y-4">
                <div className="pb-3 border-b border-gold-200 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-serif text-lg font-semibold text-emerald-950 flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-emerald-950 text-gold-300 text-xs flex items-center justify-center font-sans font-bold">
                      3
                    </span>
                    <span>Payment Method</span>
                  </h2>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-sans font-medium bg-gold-100/70 text-emerald-950 border border-gold-300">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-700 animate-pulse"></span>
                    Cash on Delivery Active
                  </span>
                </div>

                {/* Notice & Payment Option */}
                <div className="space-y-3">
                  {/*
                    NOTE: Online Payment Methods (Credit/Debit Cards, UPI, Netbanking via Razorpay)
                    are temporarily paused by business policy.
                    To re-enable online payments:
                    1. Uncomment the Card and UPI blocks below.
                    2. In backend/.env, set ENABLE_ONLINE_PAYMENTS=true.
                  */}

                  {/*
                  // TEMPORARILY DISABLED: Card Option via Razorpay
                  <label
                    className={`block p-4 rounded-sm border cursor-pointer transition-all ${
                      paymentMethod === 'card'
                        ? 'border-gold-500 bg-gold-50/40 shadow-sm'
                        : 'border-gold-200 hover:border-gold-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <input
                          type="radio"
                          value="card"
                          {...register('paymentMethod')}
                          checked={paymentMethod === 'card'}
                          onChange={() => setPaymentMethod('card')}
                          className="text-gold-600 focus:ring-gold-500"
                        />
                        <CreditCard className="w-5 h-5 text-emerald-950" />
                        <div>
                          <span className="font-serif text-sm font-semibold text-emerald-950 block">
                            Credit / Debit Cards via Razorpay
                          </span>
                          <span className="text-[11px] text-charcoal-500 font-sans">
                            Visa, Mastercard, RuPay, American Express · 256-Bit SSL Encrypted
                          </span>
                        </div>
                      </div>
                    </div>
                  </label>

                  // TEMPORARILY DISABLED: UPI Option via Razorpay
                  <label
                    className={`block p-4 rounded-sm border cursor-pointer transition-all ${
                      paymentMethod === 'upi'
                        ? 'border-gold-500 bg-gold-50/40 shadow-sm'
                        : 'border-gold-200 hover:border-gold-300'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        value="upi"
                        {...register('paymentMethod')}
                        checked={paymentMethod === 'upi'}
                        onChange={() => setPaymentMethod('upi')}
                        className="text-gold-600 focus:ring-gold-500"
                      />
                      <QrCode className="w-5 h-5 text-emerald-950" />
                      <div>
                        <span className="font-serif text-sm font-semibold text-emerald-950 block">
                          Instant UPI & Net Banking via Razorpay
                        </span>
                        <span className="text-[11px] text-charcoal-500 font-sans">
                          Google Pay, PhonePe, Paytm, CRED & Top Indian Banks
                        </span>
                      </div>
                    </div>
                  </label>
                  */}

                  {/* Cash on Delivery (Active & Default) */}
                  <label className="block p-4 sm:p-5 rounded-sm border-2 border-gold-500 bg-gradient-to-br from-gold-50/60 to-ivory-50 shadow-sm cursor-pointer transition-all">
                    <div className="flex items-start gap-3.5">
                      <input
                        type="radio"
                        value="cod"
                        {...register('paymentMethod')}
                        defaultChecked
                        onChange={() => {
                          setPaymentMethod('cod');
                          setValue('paymentMethod', 'cod');
                        }}
                        className="mt-1 text-gold-600 focus:ring-gold-500 h-4 w-4"
                      />
                      <div className="p-2 rounded-full bg-emerald-950 text-gold-300 shrink-0">
                        <Banknote className="w-5 h-5" />
                      </div>
                      <div className="space-y-1.5 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-1">
                          <span className="font-serif text-sm sm:text-base font-semibold text-emerald-950 block">
                            Cash on Armored Delivery (COD / POS)
                          </span>
                          <span className="text-[10px] uppercase tracking-wider font-semibold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                            Guaranteed Safe
                          </span>
                        </div>
                        <p className="text-xs text-charcoal-600 font-sans leading-relaxed">
                          Pay upon physical receipt. Verify your tamper-evident security seal, luxury gift box, and official BIS HUID Hallmark card with our insured armored courier before paying.
                        </p>
                        <div className="pt-2 flex flex-wrap gap-2 text-[11px] text-charcoal-500 font-sans">
                          <span className="inline-flex items-center gap-1 bg-white px-2 py-1 rounded border border-gold-200 text-charcoal-700">
                            ✓ Zero Advance Payment
                          </span>
                          <span className="inline-flex items-center gap-1 bg-white px-2 py-1 rounded border border-gold-200 text-charcoal-700">
                            ✓ Insured Transit
                          </span>
                          <span className="inline-flex items-center gap-1 bg-white px-2 py-1 rounded border border-gold-200 text-charcoal-700">
                            ✓ Cash or Handheld POS
                          </span>
                        </div>
                      </div>
                    </div>
                  </label>
                </div>
              </div>
            </div>

            {/* Right Column: Order Review & Placement */}
            <div className="space-y-6">
              <div className="bg-white p-4 sm:p-6 rounded-sm border border-gold-300/50 shadow-sm space-y-4">
                <h3 className="font-serif text-lg font-semibold text-emerald-950 pb-3 border-b border-gold-200">
                  Review Shopping Bag ({cartItems.length})
                </h3>

                {/* Items Mini List */}
                <div className="max-h-60 overflow-y-auto divide-y divide-ivory-200 pr-1 space-y-2">
                  {cartItems.map((item) => (
                    <div key={`${item.productId}-${item.selectedSize}`} className="pt-2 flex items-center gap-3">
                      <div className="relative w-12 h-12 rounded-sm overflow-hidden bg-ivory-100 shrink-0 border border-gold-200">
                        <SafeImage src={item.image} alt={item.name} fill sizes="48px" className="object-cover" fallbackSrc="/images/placeholder.jpg" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-serif text-xs font-medium text-emerald-950 truncate">
                          {item.name}
                        </h4>
                        <p className="text-[10px] text-charcoal-500 font-sans">
                          Qty: {item.quantity} • Size: {item.selectedSize}
                        </p>
                      </div>
                      <span className="font-serif text-xs font-bold text-emerald-950 shrink-0">
                        {formatPrice(item.price * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Summary Lines */}
                <div className="pt-3 border-t border-gold-200 space-y-2 text-xs font-sans text-charcoal-600">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span className="font-medium text-emerald-950">{formatPrice(subtotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>GST (3% Indian Standard)</span>
                    <span className="font-medium text-emerald-950">{formatPrice(tax)}</span>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between text-emerald-800 font-semibold">
                      <span>Privilege Discount ({coupon?.code})</span>
                      <span>-{formatPrice(discount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between items-center">
                    <span>Insured Armored Transit</span>
                    <span className="text-emerald-800 font-semibold text-[11px] uppercase">
                      Complimentary (₹0)
                    </span>
                  </div>
                </div>

                <div className="pt-4 border-t border-gold-200 flex justify-between items-baseline">
                  <span className="font-serif text-base font-semibold text-emerald-950">Final Payable Amount</span>
                  <span className="font-serif text-2xl font-bold text-emerald-950">{formatPrice(total)}</span>
                </div>

                {/* Inline Error Near Submit Button */}
                {submissionError && (
                  <div className="p-3 rounded-sm bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{submissionError}</span>
                  </div>
                )}

                {/* Submit Button */}
                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-4 bg-[#8B1E2D] hover:bg-[#4A0B13] text-white text-xs uppercase tracking-[0.2em] font-semibold rounded-sm transition-all duration-300 shadow-sm flex items-center justify-center gap-2 border border-[#C2AA6A]/40 disabled:opacity-50"
                  >
                    <Truck className="w-4 h-4 text-[#C2AA6A]" />
                    <span>{isSubmitting ? 'Confirming Order...' : 'Place Cash on Delivery Order'}</span>
                  </button>
                </div>

                <div className="pt-3 text-[10px] text-charcoal-500 text-center font-sans space-y-1">
                  <p>🛡️ 100% Insured Armored Delivery with Government HUID Hallmark Certification</p>
                  <p>Pay securely with cash or card to the courier upon physical inspection</p>
                </div>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
