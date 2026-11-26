import { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Lock,
  Mail,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { MithaiProduct, WeightOption } from '../data/mithai';
import {
  CustomerOrderDetails,
  OrderSubmissionResult,
  submitCustomerOrder,
} from '../services/orderService';
import { LuxuryImage } from './LuxuryImage';

export interface CartItem {
  key: string;
  product: MithaiProduct;
  weight: WeightOption;
  quantity: number;
}

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  onClose: () => void;
  onUpdateQty: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onClearCart: () => void;
}

export const CartDrawer = ({
  open,
  items,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
}: CartDrawerProps) => {
  const [step, setStep] = useState<'bag' | 'details' | 'confirmed'>('bag');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [orderResult, setOrderResult] = useState<OrderSubmissionResult | null>(null);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [pincode, setPincode] = useState('');
  const [dispatchSlot, setDispatchSlot] = useState<
    CustomerOrderDetails['dispatchSlot']
  >('Dawn Batch (8 AM - 12 PM)');
  const [waxSeal, setWaxSeal] = useState(true);
  const [giftNote, setGiftNote] = useState('');

  const subtotal = items.reduce(
    (sum, item) => sum + item.weight.price * item.quantity,
    0
  );

  const handleClose = () => {
    if (step === 'confirmed') {
      setStep('bag');
      setOrderResult(null);
    }
    setErrorMsg(null);
    onClose();
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanedPhone = phone.replace(/[^\d+]/g, '');
    if (fullName.trim().length < 2) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (cleanedPhone.length < 10) {
      setErrorMsg('Please enter a valid 10+ digit phone number so the atelier can confirm delivery.');
      return;
    }
    if (!address.trim() || !city.trim() || !pincode.trim()) {
      setErrorMsg('Please complete your delivery address, city, and PIN/postal code.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await submitCustomerOrder(
        {
          fullName,
          phone,
          email,
          address,
          city,
          pincode,
          dispatchSlot,
          waxSeal,
          giftNote,
        },
        items
      );
      setOrderResult(result);
      setStep('confirmed');
      onClearCart();
      setGiftNote('');
    } catch {
      setErrorMsg('Unable to dispatch order right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={handleClose}
        className={`fixed inset-0 z-[88] bg-[#160206]/75 backdrop-blur-sm transition-opacity duration-500 ${
          open ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
        }`}
      />

      {/* Drawer */}
      <aside
        className={`fixed right-0 top-0 bottom-0 z-[90] flex h-[100dvh] w-full max-w-md flex-col border-l border-[#C6A15B]/30 bg-[#2C060D] shadow-[-20px_0_70px_rgba(0,0,0,0.75)] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#C6A15B]/25 px-5 py-4 sm:px-6 sm:py-5">
          <div className="flex items-center gap-3">
            {step === 'details' ? (
              <button
                onClick={() => {
                  setErrorMsg(null);
                  setStep('bag');
                }}
                aria-label="Back to Coffret Bag"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-[#C6A15B]/40 text-[#E5CC91] hover:bg-[#510D19]"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            ) : (
              <ShoppingBag className="h-4 w-4 text-[#E5CC91]" />
            )}
            <div>
              <h2 className="font-display text-base tracking-[0.22em] text-[#E5CC91] uppercase">
                {step === 'details'
                  ? 'Dispatch Details'
                  : step === 'confirmed'
                    ? 'Order Dossier'
                    : 'Royal Coffret'}
              </h2>
              <p className="font-mono text-[10px] tracking-[0.18em] text-[#F5EBDD]/60 uppercase">
                {step === 'details'
                  ? 'Encrypted Atelier Checkout'
                  : 'Temperature-Controlled Courier'}
              </p>
            </div>
          </div>

          <button
            onClick={handleClose}
            aria-label="Close Royal Coffret"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[#C6A15B]/35 text-[#E5CC91] transition-colors hover:border-[#E5CC91] hover:bg-[#510D19]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-6 sm:px-6">
          {step === 'confirmed' && orderResult ? (
            <div className="flex flex-col items-center py-4 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full border border-[#E5CC91] bg-[#510D19] text-[#E5CC91]">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <p className="mt-5 font-mono text-[10px] tracking-[0.28em] text-[#D88A32] uppercase">
                Reference · {orderResult.orderRef}
              </p>
              <h3 className="mt-2 font-serif text-3xl text-[#F5EBDD]">
                {orderResult.deliveredViaServer
                  ? 'Dispatched to Rajghar Kitchen'
                  : 'Order Dossier Ready to Send'}
              </h3>
              <p className="mt-3 max-w-xs font-sans text-xs leading-relaxed text-[#F5EBDD]/78">
                {orderResult.deliveredViaServer
                  ? 'The shopkeeper has received your encrypted reservation and itemized coffret dossier.'
                  : 'Your order receipt is encrypted locally. Tap below to transmit the itemized order directly to the Rajghar shopkeeper now:'}
              </p>

              {/* Direct Shopkeeper Dispatch Buttons */}
              <div className="mt-6 flex w-full flex-col gap-3">
                <a
                  href={orderResult.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2.5 rounded-full bg-gradient-to-r from-[#C6A15B] via-[#E5CC91] to-[#C6A15B] px-6 py-3.5 font-sans text-xs font-semibold tracking-[0.2em] text-[#23040A] uppercase shadow-[0_8px_28px_rgba(198,161,91,0.3)]"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>Send Order to Shopkeeper (WhatsApp)</span>
                </a>

                <a
                  href={orderResult.mailtoUrl}
                  className="inline-flex w-full items-center justify-center gap-2.5 rounded-full border border-[#C6A15B]/55 bg-[#3A0812]/80 px-6 py-3 font-mono text-[11px] tracking-[0.18em] text-[#E5CC91] uppercase hover:border-[#E5CC91]"
                >
                  <Mail className="h-4 w-4" />
                  <span>Send via Email</span>
                </a>
              </div>

              <div className="mt-6 w-full rounded-2xl border border-[#C6A15B]/25 bg-[#23040A]/85 p-4 text-left">
                <p className="font-mono text-[9px] tracking-[0.22em] text-[#C6A15B] uppercase">
                  Encrypted Receipt Summary · ₹{orderResult.subtotal.toLocaleString('en-IN')}
                </p>
                <pre className="mt-2 whitespace-pre-wrap font-mono text-[11px] leading-relaxed text-[#F5EBDD]/80">
                  {orderResult.summaryText}
                </pre>
              </div>

              <button
                onClick={handleClose}
                className="mt-6 rounded-full border border-[#E5CC91]/60 px-7 py-3 font-mono text-[11px] tracking-[0.22em] text-[#E5CC91] uppercase transition-colors hover:bg-[#E5CC91] hover:text-[#23040A]"
              >
                Return to Gallery
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-16 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full border border-[#C6A15B]/30 bg-[#3B0812]/70 text-[#C6A15B]/70">
                <ShoppingBag className="h-6 w-6" />
              </div>
              <p className="mt-5 font-serif text-2xl text-[#F5EBDD]">
                Your Royal Coffret Awaits
              </p>
              <p className="mt-2 max-w-xs font-sans text-xs leading-relaxed text-[#F5EBDD]/65">
                Explore our handcrafted Kaju Katli, Saffron Rasmalai, and festive jewels to
                compose your bespoke velvet chest.
              </p>
            </div>
          ) : step === 'details' ? (
            <form id="rajghar-order-form" onSubmit={handleSubmitOrder} className="space-y-4">
              <div className="flex items-center gap-2 rounded-xl border border-[#C6A15B]/25 bg-[#23040A]/70 px-3.5 py-2.5">
                <Lock className="h-3.5 w-3.5 shrink-0 text-[#C6A15B]" />
                <span className="font-mono text-[10px] tracking-[0.14em] text-[#F5EBDD]/75">
                  TLS + AES-GCM encrypted order dispatch
                </span>
              </div>

              {errorMsg && (
                <div className="rounded-xl border border-[#D88A32]/65 bg-[#510D19] px-3.5 py-2.5 font-sans text-xs text-[#E5CC91]">
                  {errorMsg}
                </div>
              )}

              <div>
                <label className="block font-mono text-[10px] tracking-[0.2em] text-[#C6A15B] uppercase">
                  Recipient Full Name *
                </label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Maharani Gayatri Devi"
                  className="mt-1.5 w-full rounded-xl border border-[#C6A15B]/30 bg-[#3A0812]/70 px-3.5 py-3 font-sans text-sm text-[#F5EBDD] placeholder:text-[#F5EBDD]/40 focus:border-[#E5CC91] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block font-mono text-[10px] tracking-[0.2em] text-[#C6A15B] uppercase">
                    Phone / WhatsApp *
                  </label>
                  <input
                    type="tel"
                    required
                    maxLength={22}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98XXX XXXXX"
                    className="mt-1.5 w-full rounded-xl border border-[#C6A15B]/30 bg-[#3A0812]/70 px-3.5 py-3 font-sans text-sm text-[#F5EBDD] placeholder:text-[#F5EBDD]/40 focus:border-[#E5CC91] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[10px] tracking-[0.2em] text-[#C6A15B] uppercase">
                    Email *
                  </label>
                  <input
                    type="email"
                    required
                    maxLength={120}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@domain.com"
                    className="mt-1.5 w-full rounded-xl border border-[#C6A15B]/30 bg-[#3A0812]/70 px-3.5 py-3 font-sans text-sm text-[#F5EBDD] placeholder:text-[#F5EBDD]/40 focus:border-[#E5CC91] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-mono text-[10px] tracking-[0.2em] text-[#C6A15B] uppercase">
                  Delivery Address *
                </label>
                <textarea
                  required
                  rows={2}
                  maxLength={220}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="House / Haveli No., Street, Landmark"
                  className="mt-1.5 w-full rounded-xl border border-[#C6A15B]/30 bg-[#3A0812]/70 px-3.5 py-2.5 font-sans text-sm text-[#F5EBDD] placeholder:text-[#F5EBDD]/40 focus:border-[#E5CC91] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-mono text-[10px] tracking-[0.2em] text-[#C6A15B] uppercase">
                    City *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={60}
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Jaipur"
                    className="mt-1.5 w-full rounded-xl border border-[#C6A15B]/30 bg-[#3A0812]/70 px-3.5 py-3 font-sans text-sm text-[#F5EBDD] placeholder:text-[#F5EBDD]/40 focus:border-[#E5CC91] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[10px] tracking-[0.2em] text-[#C6A15B] uppercase">
                    PIN / ZIP *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={12}
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value)}
                    placeholder="302001"
                    className="mt-1.5 w-full rounded-xl border border-[#C6A15B]/30 bg-[#3A0812]/70 px-3.5 py-3 font-sans text-sm text-[#F5EBDD] placeholder:text-[#F5EBDD]/40 focus:border-[#E5CC91] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-mono text-[10px] tracking-[0.2em] text-[#C6A15B] uppercase">
                  Atelier Dispatch Slot
                </label>
                <select
                  value={dispatchSlot}
                  onChange={(e) =>
                    setDispatchSlot(
                      e.target.value as CustomerOrderDetails['dispatchSlot']
                    )
                  }
                  className="mt-1.5 w-full rounded-xl border border-[#C6A15B]/30 bg-[#3A0812]/70 px-3.5 py-3 font-sans text-sm text-[#F5EBDD] focus:border-[#E5CC91] focus:outline-none"
                >
                  <option value="Dawn Batch (8 AM - 12 PM)">
                    Dawn Batch (8 AM - 12 PM)
                  </option>
                  <option value="Evening Salon (4 PM - 8 PM)">
                    Evening Salon (4 PM - 8 PM)
                  </option>
                </select>
              </div>
            </form>
          ) : (
            <div className="space-y-5">
              {items.map((item) => (
                <div
                  key={item.key}
                  className="flex gap-4 rounded-2xl border border-[#C6A15B]/25 bg-[#3A0812]/70 p-3.5"
                >
                  <div className="h-20 w-16 shrink-0 overflow-hidden rounded-xl border border-[#C6A15B]/25">
                    <LuxuryImage
                      src={item.product.image}
                      alt={item.product.name}
                      eager
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="flex flex-1 flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="font-serif text-lg leading-tight text-[#F5EBDD]">
                          {item.product.name}
                        </h4>
                        <p className="mt-0.5 font-mono text-[10px] tracking-[0.14em] text-[#C6A15B] uppercase">
                          {item.weight.label}
                        </p>
                      </div>
                      <button
                        onClick={() => onRemoveItem(item.key)}
                        aria-label={`Remove ${item.product.name}`}
                        className="p-1 text-[#F5EBDD]/45 transition-colors hover:text-[#E5CC91]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      <div className="flex items-center gap-2 rounded-full border border-[#C6A15B]/30 bg-[#25050B] px-2 py-0.5">
                        <button
                          onClick={() => onUpdateQty(item.key, -1)}
                          aria-label="Decrease quantity"
                          className="p-1.5 text-[#E5CC91] hover:opacity-75"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="min-w-4 text-center font-mono text-xs text-[#F5EBDD]">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => onUpdateQty(item.key, 1)}
                          aria-label="Increase quantity"
                          className="p-1.5 text-[#E5CC91] hover:opacity-75"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>

                      <span className="font-serif text-lg text-[#E5CC91]">
                        ₹{(item.weight.price * item.quantity).toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>
                </div>
              ))}

              {/* Royal Gift Note & Wax Seal Option */}
              <div className="mt-6 rounded-2xl border border-[#C6A15B]/25 bg-[#25050B]/70 p-4">
                <label className="flex cursor-pointer items-center justify-between gap-3">
                  <span className="font-mono text-[10px] tracking-[0.2em] text-[#E5CC91] uppercase">
                    Complimentary Gold Wax Seal & Ribbon
                  </span>
                  <input
                    type="checkbox"
                    checked={waxSeal}
                    onChange={(e) => setWaxSeal(e.target.checked)}
                    className="h-4 w-4 accent-[#C6A15B]"
                  />
                </label>

                <textarea
                  value={giftNote}
                  onChange={(e) => setGiftNote(e.target.value)}
                  rows={2}
                  maxLength={240}
                  placeholder="Optional calligraphic note for the velvet card..."
                  className="mt-3 w-full rounded-xl border border-[#C6A15B]/25 bg-[#3A0812]/50 px-3.5 py-2.5 font-serif text-sm text-[#F5EBDD] placeholder:text-[#F5EBDD]/40 focus:border-[#E5CC91] focus:outline-none"
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && step !== 'confirmed' && (
          <div className="border-t border-[#C6A15B]/25 bg-[#25050B] px-5 py-4 sm:px-6 sm:py-5">
            <div className="flex items-baseline justify-between">
              <span className="font-mono text-xs tracking-[0.22em] text-[#C6A15B] uppercase">
                Total Tribute
              </span>
              <span className="font-display text-2xl text-[#E5CC91]">
                ₹{subtotal.toLocaleString('en-IN')}
              </span>
            </div>
            <p className="mt-1 font-sans text-[11px] text-[#F5EBDD]/60">
              Complimentary white-glove chilled dispatch across India & select global cities.
            </p>
            {step === 'bag' ? (
              <button
                onClick={() => setStep('details')}
                className="mt-4 w-full rounded-full bg-gradient-to-r from-[#C6A15B] via-[#E5CC91] to-[#C6A15B] py-4 font-sans text-xs font-semibold tracking-[0.24em] text-[#23040A] uppercase shadow-[0_8px_30px_rgba(198,161,91,0.3)] transition-all hover:shadow-[0_12px_40px_rgba(229,204,145,0.45)]"
              >
                Proceed to Dispatch Details
              </button>
            ) : (
              <button
                type="submit"
                form="rajghar-order-form"
                disabled={submitting}
                className="mt-4 w-full rounded-full bg-gradient-to-r from-[#C6A15B] via-[#E5CC91] to-[#C6A15B] py-4 font-sans text-xs font-semibold tracking-[0.24em] text-[#23040A] uppercase shadow-[0_8px_30px_rgba(198,161,91,0.3)] transition-all hover:shadow-[0_12px_40px_rgba(229,204,145,0.45)] disabled:opacity-60"
              >
                {submitting ? 'Encrypting & Sending Order...' : 'Confirm & Send Order'}
              </button>
            )}
          </div>
        )}
      </aside>
    </>
  );
};
