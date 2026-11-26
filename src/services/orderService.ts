import { CartItem } from '../components/CartDrawer';
import { generateOrderReference, saveEncryptedReceipt } from '../utils/crypto';

export interface CustomerOrderDetails {
  fullName: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  pincode: string;
  dispatchSlot: 'Dawn Batch (8 AM - 12 PM)' | 'Evening Salon (4 PM - 8 PM)';
  waxSeal: boolean;
  giftNote: string;
}

export interface OrderSubmissionResult {
  orderRef: string;
  deliveredViaServer: boolean;
  signature?: string;
  subtotal: number;
  whatsappUrl: string;
  mailtoUrl: string;
  summaryText: string;
}

function sanitizeText(value: string, maxLen: number): string {
  return value
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export function buildOrderSummaryText(
  orderRef: string,
  customer: CustomerOrderDetails,
  items: CartItem[],
  subtotal: number
): string {
  const lines = [
    `RAJGHAR — NEW ROYAL ORDER (${orderRef})`,
    `----------------------------------------`,
    ...items.map(
      (i) =>
        `• ${i.product.name} (${i.weight.label}) × ${i.quantity} = ₹${(
          i.weight.price * i.quantity
        ).toLocaleString('en-IN')}`
    ),
    `----------------------------------------`,
    `Total: ₹${subtotal.toLocaleString('en-IN')}`,
    `Customer: ${customer.fullName}`,
    `Phone: ${customer.phone}`,
    `Email: ${customer.email}`,
    `Address: ${customer.address}, ${customer.city} - ${customer.pincode}`,
    `Slot: ${customer.dispatchSlot}`,
    `Gold Wax Seal: ${customer.waxSeal ? 'Yes' : 'No'}`,
  ];

  if (customer.giftNote) {
    lines.push(`Gift Note: "${customer.giftNote}"`);
  }
  return lines.join('\n');
}

export async function submitCustomerOrder(
  rawCustomer: CustomerOrderDetails,
  items: CartItem[]
): Promise<OrderSubmissionResult> {
  const customer: CustomerOrderDetails = {
    fullName: sanitizeText(rawCustomer.fullName, 80),
    phone: sanitizeText(rawCustomer.phone, 22),
    email: sanitizeText(rawCustomer.email, 120),
    address: sanitizeText(rawCustomer.address, 220),
    city: sanitizeText(rawCustomer.city, 60),
    pincode: sanitizeText(rawCustomer.pincode, 12),
    dispatchSlot: rawCustomer.dispatchSlot,
    waxSeal: Boolean(rawCustomer.waxSeal),
    giftNote: sanitizeText(rawCustomer.giftNote, 240),
  };

  const subtotal = items.reduce(
    (sum, item) => sum + item.weight.price * item.quantity,
    0
  );

  // Send ONLY item identifiers + quantities; the server recalculates prices authoritatively
  const requestPayload = {
    customer,
    items: items.map((item) => ({
      productId: item.product.id,
      weightLabel: item.weight.label,
      quantity: item.quantity,
    })),
  };

  let orderRef = generateOrderReference();
  let deliveredViaServer = false;
  let signature: string | undefined;

  try {
    const response = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(requestPayload),
    });

    if (response.ok) {
      const data = (await response.json()) as {
        orderRef?: string;
        delivered?: boolean;
        signature?: string;
      };
      if (data.orderRef) orderRef = data.orderRef;
      deliveredViaServer = Boolean(data.delivered);
      signature = data.signature;
    }
  } catch {
    // Graceful fallback when running locally without serverless API or offline
  }

  // Encrypt customer receipt in sessionStorage using ephemeral Web Crypto AES-GCM
  await saveEncryptedReceipt(`rajghar_order_${orderRef}`, {
    orderRef,
    createdAt: new Date().toISOString(),
    subtotal,
    customer,
    items: requestPayload.items,
  });

  const summaryText = buildOrderSummaryText(orderRef, customer, items, subtotal);
  const encodedText = encodeURIComponent(summaryText);

  const rawWa = (import.meta.env.VITE_SHOPKEEPER_WHATSAPP as string | undefined) || '';
  const cleanWa = rawWa.replace(/\D/g, '');
  const whatsappUrl = cleanWa
    ? `https://wa.me/${cleanWa}?text=${encodedText}`
    : `https://wa.me/?text=${encodedText}`;

  const shopEmail =
    (import.meta.env.VITE_SHOPKEEPER_EMAIL as string | undefined) ||
    'concierge@rajgharmithai.com';
  const mailtoUrl = `mailto:${encodeURIComponent(shopEmail)}?subject=${encodeURIComponent(
    `New Rajghar Order ${orderRef}`
  )}&body=${encodedText}`;

  return {
    orderRef,
    deliveredViaServer,
    signature,
    subtotal,
    whatsappUrl,
    mailtoUrl,
    summaryText,
  };
}
