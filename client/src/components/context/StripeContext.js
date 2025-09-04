import React, { createContext, useContext, useState } from 'react';
import axios from 'axios';

const StripeContext = createContext();

export const useStripe = () => {
  const context = useContext(StripeContext);
  if (!context) {
    throw new Error('useStripe must be used within a StripeProvider');
  }
  return context;
};

export const StripeProvider = ({ children }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const createPaymentIntent = async (amount, currency = 'usd') => {
    try {
      setLoading(true);
      setError(null);
      const response = await axios.post('/api/create-payment-intent', {
        amount,
        currency
      });
      return response.data;
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create payment intent');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const createCheckoutSession = async (items, successUrl, cancelUrl) => {
    try {
      setLoading(true);
      setError(null);
      const response = await axios.post('/api/create-checkout-session', {
        items,
        success_url: successUrl,
        cancel_url: cancelUrl
      });
      return response.data;
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create checkout session');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const getPaymentIntent = async (paymentIntentId) => {
    try {
      setLoading(true);
      setError(null);
      const response = await axios.get(`/api/payment-intent/${paymentIntentId}`);
      return response.data;
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to retrieve payment intent');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const value = {
    loading,
    error,
    createPaymentIntent,
    createCheckoutSession,
    getPaymentIntent,
    clearError: () => setError(null)
  };

  return (
    <StripeContext.Provider value={value}>
      {children}
    </StripeContext.Provider>
  );
};