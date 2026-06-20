const PAYSTACK_BASE_URL = 'https://api.paystack.co';

const getSecretKey = () => {
  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  if (!secretKey) {
    throw new Error('PAYSTACK_SECRET_KEY is not configured');
  }

  return secretKey;
};

const requestPaystack = async (path, options = {}) => {
  const response = await fetch(`${PAYSTACK_BASE_URL}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${getSecretKey()}`,
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok || !payload?.status) {
    throw new Error(payload?.message || 'Paystack request failed');
  }

  return payload;
};

export const initializePaystackTransaction = async ({
  email,
  amount,
  reference,
  callbackUrl,
  metadata
}) => {
  const body = {
    email,
    amount: String(amount),
    reference,
    currency: 'NGN',
    metadata: JSON.stringify(metadata || {})
  };

  if (callbackUrl) body.callback_url = callbackUrl;

  return requestPaystack('/transaction/initialize', {
    method: 'POST',
    body: JSON.stringify(body)
  });
};

export const verifyPaystackTransaction = async (reference) => {
  const encodedReference = encodeURIComponent(reference);
  return requestPaystack(`/transaction/verify/${encodedReference}`, {
    method: 'GET'
  });
};
