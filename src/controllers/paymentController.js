import crypto from 'crypto';
import { prisma } from '../lib/prisma.js';
import {
  initializePaystackTransaction,
  verifyPaystackTransaction
} from '../services/paystackService.js';

const payableBookingStatuses = ['PENDING', 'CONFIRMED'];
const successfulPaystackEvents = ['charge.success', 'transaction.success'];

const generateReference = (bookingId) =>
  `atisan-${bookingId.replace(/-/g, '').slice(0, 12)}-${Date.now()}`;

const toKobo = (amount) => Math.round(Number(amount) * 100);

const userCanAccessBooking = (booking, user) => {
  if (user.role === 'ADMIN') return true;
  return booking.customer.userId === user.id || booking.artisan.userId === user.id;
};

const mapPaystackStatus = (status) => {
  if (status === 'success') return 'SUCCESS';
  if (status === 'failed') return 'FAILED';
  if (status === 'abandoned') return 'ABANDONED';
  return 'PENDING';
};

const markPaymentFromPaystack = async (reference, paystackData) => {
  const paymentStatus = mapPaystackStatus(paystackData.status);
  const paidAt = paymentStatus === 'SUCCESS'
    ? new Date(paystackData.paid_at || paystackData.paidAt || Date.now())
    : null;

  return prisma.$transaction(async (tx) => {
    const payment = await tx.payment.update({
      where: { reference },
      data: {
        status: paymentStatus,
        providerResponse: paystackData,
        paidAt
      },
      include: {
        booking: true
      }
    });

    if (paymentStatus === 'SUCCESS' && payment.booking.status === 'PENDING') {
      await tx.booking.update({
        where: { id: payment.bookingId },
        data: { status: 'CONFIRMED' }
      });
    }

    return payment;
  });
};

export const initializeBookingPayment = async (req, res) => {
  try {
    const { bookingId } = req.params;

    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        customer: {
          include: {
            user: {
              select: {
                id: true,
                email: true
              }
            }
          }
        },
        artisan: true,
        service: true,
        payments: {
          where: { status: 'SUCCESS' },
          take: 1
        }
      }
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    if (booking.customer.userId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Only the booking customer can initialize payment'
      });
    }

    if (!payableBookingStatuses.includes(booking.status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot pay for a booking with ${booking.status} status`
      });
    }

    if (booking.payments.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'This booking has already been paid'
      });
    }

    const amount = toKobo(booking.totalPrice);
    const reference = generateReference(booking.id);
    const callbackUrl = process.env.PAYSTACK_CALLBACK_URL || process.env.FRONTEND_PAYMENT_CALLBACK_URL;

    const paystackResponse = await initializePaystackTransaction({
      email: booking.customer.user.email,
      amount,
      reference,
      callbackUrl,
      metadata: {
        bookingId: booking.id,
        customerId: booking.customerId,
        artisanId: booking.artisanId,
        serviceId: booking.serviceId
      }
    });

    const payment = await prisma.payment.create({
      data: {
        bookingId: booking.id,
        reference,
        amount,
        currency: 'NGN',
        authorizationUrl: paystackResponse.data.authorization_url,
        accessCode: paystackResponse.data.access_code,
        providerResponse: paystackResponse
      }
    });

    res.status(201).json({
      success: true,
      message: 'Payment initialized successfully',
      data: {
        payment,
        authorizationUrl: paystackResponse.data.authorization_url,
        accessCode: paystackResponse.data.access_code,
        reference: paystackResponse.data.reference
      }
    });
  } catch (error) {
    console.error('Initialize payment error:', error);
    res.status(500).json({
      success: false,
      message: 'Error initializing payment',
      error: error.message
    });
  }
};

export const verifyBookingPayment = async (req, res) => {
  try {
    const { reference } = req.params;

    const payment = await prisma.payment.findUnique({
      where: { reference },
      include: {
        booking: {
          include: {
            customer: true,
            artisan: true
          }
        }
      }
    });

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Payment not found'
      });
    }

    if (!userCanAccessBooking(payment.booking, req.user)) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to verify this payment'
      });
    }

    const paystackResponse = await verifyPaystackTransaction(reference);
    const updatedPayment = await markPaymentFromPaystack(reference, paystackResponse.data);

    res.json({
      success: true,
      message: 'Payment verification completed',
      data: updatedPayment
    });
  } catch (error) {
    console.error('Verify payment error:', error);
    res.status(500).json({
      success: false,
      message: 'Error verifying payment',
      error: error.message
    });
  }
};

export const getBookingPayments = async (req, res) => {
  try {
    const { bookingId } = req.params;

    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        customer: true,
        artisan: true,
        payments: {
          orderBy: { createdAt: 'desc' }
        }
      }
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    if (!userCanAccessBooking(booking, req.user)) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to view these payments'
      });
    }

    res.json({
      success: true,
      count: booking.payments.length,
      data: booking.payments
    });
  } catch (error) {
    console.error('Get booking payments error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching payments',
      error: error.message
    });
  }
};

export const handlePaystackWebhook = async (req, res) => {
  try {
    const secretKey = process.env.PAYSTACK_SECRET_KEY;
    if (!secretKey) {
      return res.sendStatus(500);
    }

    const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.from(JSON.stringify(req.body));
    const signature = req.headers['x-paystack-signature'];
    const expectedSignature = crypto
      .createHmac('sha512', secretKey)
      .update(rawBody)
      .digest('hex');

    if (signature !== expectedSignature) {
      return res.sendStatus(401);
    }

    const event = JSON.parse(rawBody.toString('utf8'));

    if (successfulPaystackEvents.includes(event.event) && event.data?.reference) {
      const payment = await prisma.payment.findUnique({
        where: { reference: event.data.reference }
      });

      if (payment) {
        await markPaymentFromPaystack(event.data.reference, event.data);
      }
    }

    return res.sendStatus(200);
  } catch (error) {
    console.error('Paystack webhook error:', error);
    return res.sendStatus(200);
  }
};
