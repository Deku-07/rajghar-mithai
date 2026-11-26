import crypto from 'node:crypto';

// Server-authoritative catalog pricing (never trust client-sent prices)
const CATALOG_PRICES = {
  'royal-kaju-katli': {
    '250g Jewel Coffret': { name: 'Royal Kaju Katli', price: 1650 },
    '500g Sovereign Box': { name: 'Royal Kaju Katli', price: 3150 },
    '1kg Darbar Chest': { name: 'Royal Kaju Katli', price: 6100 },
  },
  'motichoor-ladoo': {
    '250g Jewel Coffret': { name: 'Pure Desi Ghee Motichoor Ladoo', price: 1450 },
    '500g Sovereign Box': { name: 'Pure Desi Ghee Motichoor Ladoo', price: 2750 },
    '1kg Darbar Chest': { name: 'Pure Desi Ghee Motichoor Ladoo', price: 5300 },
  },
  'saffron-rasmalai': {
    '4 Pieces Porcelain Tin': { name: 'Saffron Rasmalai', price: 1380 },
    '8 Pieces Royal Vessel': { name: 'Saffron Rasmalai', price: 2620 },
  },
  'royal-pista-barfi': {
    '250g Jewel Coffret': { name: 'Royal Pista Barfi', price: 2250 },
    '500g Sovereign Box': { name: 'Royal Pista Barfi', price: 4300 },
    '1kg Darbar Chest': { name: 'Royal Pista Barfi', price: 8200 },
  },
  'traditional-gulab-jamun': {
    '6 Pieces Brass Tin': { name: 'Traditional Gulab Jamun', price: 1290 },
    '12 Pieces Feast Tin': { name: 'Traditional Gulab Jamun', price: 2420 },
  },
  'kesar-peda': {
    '250g Jewel Coffret': { name: 'Kesar Peda', price: 1350 },
    '500g Sovereign Box': { name: 'Kesar Peda', price: 2580 },
  },
  'premium-soan-papdi': {
    '250g Jewel Coffret': { name: 'Premium Soan Papdi', price: 1180 },
    '500g Sovereign Box': { name: 'Premium Soan Papdi', price: 2200 },
  },
  'dry-fruit-mithai': {
    '250g Jewel Coffret': { name: 'Dry Fruit Mithai', price: 2100 },
    '500g Sovereign Box': { name: 'Dry Fruit Mithai', price: 3980 },
    '1kg Darbar Chest': { name: 'Dry Fruit Mithai', price: 7600 },
  },
  'seasonal-specialities': {
    '350g Festive Vault': { name: 'Seasonal Specialities', price: 1890 },
    '700g Maharaja Trunk': { name: 'Seasonal Specialities', price: 3600 },
  },
};

function cleanStr(val, maxLen) {
  if (typeof val !== 'string') return '';
  return val.replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

function encryptPii(plaintext, hexKey) {
  const key = Buffer.from(hexKey, 'hex');
  if (key.length !== 32) {
    throw new Error('ORDER_ENCRYPTION_KEY must be a 64-character hex string (32 bytes).');
  }
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return {
    iv: iv.toString('base64'),
    tag: tag.toString('base64'),
    ciphertext: encrypted.toString('base64'),
  };
}

export default async function handler(req, res) {
  const origin = req.headers?.origin || '';
  const allowedList = (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  if (origin && allowedList.length > 0 && !allowedList.includes(origin)) {
    return res.status(403).json({ error: 'Origin not allowed' });
  }
  if (origin && (allowedList.length === 0 || allowedList.includes(origin))) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  }
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    const rawCust = body.customer || {};
    const rawItems = Array.isArray(body.items) ? body.items : [];

    const fullName = cleanStr(rawCust.fullName, 80);
    const phone = cleanStr(rawCust.phone, 22);
    const email = cleanStr(rawCust.email, 120);
    const address = cleanStr(rawCust.address, 220);
    const city = cleanStr(rawCust.city, 60);
    const pincode = cleanStr(rawCust.pincode, 12);
    const dispatchSlot = cleanStr(rawCust.dispatchSlot, 50);
    const giftNote = cleanStr(rawCust.giftNote, 240);
    const waxSeal = Boolean(rawCust.waxSeal);

    if (!fullName || !phone || !address || rawItems.length === 0 || rawItems.length > 30) {
      return res.status(400).json({ error: 'Invalid order payload' });
    }

    const verifiedItems = [];
    let subtotal = 0;

    for (const item of rawItems) {
      const productId = cleanStr(item?.productId, 60);
      const weightLabel = cleanStr(item?.weightLabel, 60);
      const quantity = Number(item?.quantity);

      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 50) {
        return res.status(400).json({ error: 'Invalid item quantity' });
      }

      const catalogItem = CATALOG_PRICES[productId]?.[weightLabel];
      if (!catalogItem) {
        return res.status(400).json({ error: 'Invalid catalog item' });
      }

      const lineTotal = catalogItem.price * quantity;
      subtotal += lineTotal;
      verifiedItems.push({
        name: catalogItem.name,
        weightLabel,
        quantity,
        lineTotal,
      });
    }

    const orderRef = `RG-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    const createdAt = new Date().toISOString();

    const encKey = process.env.ORDER_ENCRYPTION_KEY;
    const encryptedCustomer = encKey
      ? encryptPii(JSON.stringify({ fullName, phone, email, address, city, pincode }), encKey)
      : null;

    const hmacSecret = process.env.ORDER_HMAC_SECRET;
    const signature = hmacSecret
      ? crypto
          .createHmac('sha256', hmacSecret)
          .update(`${orderRef}:${subtotal}:${createdAt}`)
          .digest('hex')
      : undefined;

    const shopMessage = [
      `NEW RAJGHAR ORDER: ${orderRef}`,
      `Time: ${createdAt}`,
      `Total: INR ${subtotal.toLocaleString('en-IN')}`,
      `Items:`,
      ...verifiedItems.map((i) => `- ${i.name} (${i.weightLabel}) x${i.quantity} = INR ${i.lineTotal}`),
      `Customer: ${fullName} | ${phone} | ${email}`,
      `Address: ${address}, ${city} - ${pincode}`,
      `Slot: ${dispatchSlot} | Wax Seal: ${waxSeal ? 'Yes' : 'No'}`,
      giftNote ? `Gift Note: ${giftNote}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    let delivered = false;

    if (process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID) {
      const tgRes = await fetch(
        `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: process.env.TELEGRAM_CHAT_ID,
            text: shopMessage,
          }),
        }
      );
      if (tgRes.ok) delivered = true;
    }

    if (process.env.RESEND_API_KEY && process.env.SHOPKEEPER_EMAIL) {
      const mailRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: 'Rajghar Atelier <orders@rajgharmithai.com>',
          to: [process.env.SHOPKEEPER_EMAIL],
          subject: `New Royal Order ${orderRef} (INR ${subtotal})`,
          text: shopMessage,
        }),
      });
      if (mailRes.ok) delivered = true;
    }

    if (process.env.SHOPKEEPER_WEBHOOK_URL) {
      const hookRes = await fetch(process.env.SHOPKEEPER_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderRef,
          createdAt,
          subtotal,
          items: verifiedItems,
          dispatchSlot,
          waxSeal,
          giftNote,
          encryptedCustomer,
          customer: encryptedCustomer ? undefined : { fullName, phone, email, address, city, pincode },
          signature,
        }),
      });
      if (hookRes.ok) delivered = true;
    }

    return res.status(200).json({
      orderRef,
      subtotal,
      delivered,
      signature,
    });
  } catch {
    return res.status(500).json({ error: 'Unable to process order securely' });
  }
}
