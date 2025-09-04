const express = require("express");
const { z } = require("zod");
const { processPayment } = require("../../helpers/visa");

const router = express.Router();

// app.post('/api/create-payment-intent', async (req, res) => {
//   try {
//     const { amount, currency = 'usd' } = req.body;

//     const paymentIntent = await stripe.paymentIntents.create({
//       amount: Math.round(amount * 100), // Convert to cents
//       currency,
//       automatic_payment_methods: {
//         enabled: true,
//       },
//     });

//     res.status(200).json({
//       clientSecret: paymentIntent.client_secret,
//       paymentIntentId: paymentIntent.id
//     });
//   } catch (error) {
//     console.error('Error creating payment intent:', error);
//     res.status(500).json({ error: error.message });
//   }
// });

// app.post('/api/create-checkout-session', async (req, res) => {
//   try {
//     const { items, success_url, cancel_url } = req.body;

//     const session = await stripe.checkout.sessions.create({
//       payment_method_types: ['card'],
//       line_items: items.map(item => ({
//         price_data: {
//           currency: 'usd',
//           product_data: {
//             name: item.name,
//             images: item.images,
//             description: item.description,
//           },
//           unit_amount: Math.round(item.price * 100),
//         },
//         quantity: item.quantity,
//       })),
//       mode: 'payment',
//       success_url: success_url || `${process.env.CLIENT_URL}/success`,
//       cancel_url: cancel_url || `${process.env.CLIENT_URL}/cancel`,
//     });

//     res.status(200).json({ id: session.id, url: session.url });
//   } catch (error) {
//     console.error('Error creating checkout session:', error);
//     res.status(500).json({ error: error.message });
//   }
// });

// app.get('/api/payment-intent/:id', async (req, res) => {
//   try {
//     const paymentIntent = await stripe.paymentIntents.retrieve(req.params.id);
//     res.status(200).json(paymentIntent);
//   } catch (error) {
//     console.error('Error retrieving payment intent:', error);
//     res.status(500).json({ error: error.message });
//   }
// });

// // Webhook endpoint for Stripe events
// app.post('/api/webhook', express.raw({ type: 'application/json' }), (req, res) => {
//   const sig = req.headers['stripe-signature'];
//   let event;

//   try {
//     event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
//   } catch (err) {
//     console.error('Webhook signature verification failed:', err.message);
//     return res.status(400).send(`Webhook Error: ${err.message}`);
//   }

//   // Handle the event
//   switch (event.type) {
//     case 'payment_intent.succeeded':
//       const paymentIntent = event.data.object;
//       console.log('PaymentIntent was successful:', paymentIntent.id);
//       // Update your database here
//       break;
//     case 'payment_intent.payment_failed':
//       const failedPaymentIntent = event.data.object;
//       console.log('PaymentIntent failed:', failedPaymentIntent.id);
//       break;
//     default:
//       console.log(`Unhandled event type: ${event.type}`);
//   }

//   res.json({ received: true });
// });

module.exports = router;
