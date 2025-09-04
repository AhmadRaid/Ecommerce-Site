import Address from "@/components/shopping-view/address";
import img from "../../assets/account.jpg";
import { useDispatch, useSelector } from "react-redux";
import UserCartItemsContent from "@/components/shopping-view/cart-items-content";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { createNewOrder } from "@/store/shop/order-slice";
import { useToast } from "@/components/ui/use-toast";
import { loadStripe } from "@stripe/stripe-js";
import {
  Elements,
  CardElement,
  useStripe,
  useElements,
} from "@stripe/react-stripe-js";
import { CreditCard, Lock, Shield } from "lucide-react";

// استخدام مفتاح Stripe مباشرة (للتجربة) أو من البيئة
const STRIPE_PUB_KEY = "pk_test_51PIBjo02lPNb1kC0LcJX3K3ZCmQapn6y1vrQN4NlR5JvJvVk0vW7qXqKjY7Z2XrQ2lPNb1kC0LcJX3K3ZCmQ";

// تحميل Stripe بمفتاحك العام
const stripePromise = loadStripe(STRIPE_PUB_KEY);

// مكون بطاقة فيزا واقعية
const VisaCard = ({ billingDetails }) => {
  return (
    <div className="relative w-full max-w-sm h-56 bg-gradient-to-br from-indigo-800 to-purple-900 rounded-3xl p-6 shadow-2xl overflow-hidden transform transition-all duration-500 hover:scale-105 hover:shadow-3xl">
      
      {/* Background patterns and glare effect */}
      <div className="absolute inset-0 z-0 opacity-10">
        <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
          <defs>
            <radialGradient id="grad1" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.2"/>
              <stop offset="100%" stopColor="#000000" stopOpacity="0"/>
            </radialGradient>
          </defs>
          <rect width="100" height="100" fill="url(#grad1)" />
        </svg>
      </div>

      {/* Main content layer */}
      <div className="relative z-10 flex flex-col h-full justify-between">
        
        {/* Top section: Chip and Brand logo */}
        <div className="flex justify-between items-center mb-4">
          <div className="w-12 h-10 bg-gradient-to-br from-yellow-300 to-yellow-500 rounded-lg shadow-inner"></div>
          <div className="w-16 flex justify-end items-end">
            <span className="text-white text-3xl font-bold italic drop-shadow-lg">VISA</span>
          </div>
        </div>

        {/* Card Number */}
        <div className="mb-4">
          <div className="text-white text-2xl font-mono tracking-widest drop-shadow-md">
            •••• •••• •••• 4679
          </div>
        </div>

        {/* Cardholder name and Expiration date */}
        <div className="flex justify-between items-center text-white text-sm">
          <div className="flex flex-col">
            <span className="text-xs opacity-60">Card Holder</span>
            <span className="font-semibold uppercase tracking-wide">
              {billingDetails.name || "YOUR NAME"}
            </span>
          </div>
          <div className="flex flex-col text-right">
            <span className="text-xs opacity-60">Expires</span>
            <span className="font-semibold">09/28</span>
          </div>
        </div>

      </div>

      {/* Security and Contactless icons - bottom right */}
      <div className="absolute bottom-6 right-6 flex items-center gap-2 z-10">
          <svg className="h-6 w-6 text-yellow-300 transform -rotate-90 opacity-80" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M11 12.5a2.5 2.5 0 1 1 5 0"></path>
            <path d="M12.5 10a2.5 2.5 0 1 1 5 0"></path>
            <path d="M14 7.5a2.5 2.5 0 1 1 5 0"></path>
          </svg>
      </div>
    </div>
  );
};

// مكون الدفع المضمن مع جميع الحقول
const StripePaymentForm = ({ amount, onSuccess, onError, disabled, user }) => {
  const stripe = useStripe();
  const elements = useElements();
  const [processing, setProcessing] = useState(false);
  const [billingDetails, setBillingDetails] = useState({
    name: user?.name || "",
    email: user?.email || "",
    phone: user?.phone || "",
    address: {
      line1: "",
      city: "",
      state: "",
      postal_code: "",
      country: "US",
    }
  });

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    if (name.includes('.')) {
      const [parent, child] = name.split('.');
      setBillingDetails(prev => ({
        ...prev,
        [parent]: {
          ...prev[parent],
          [child]: value
        }
      }));
    } else {
      setBillingDetails(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    
    if (!stripe || !elements) {
      return;
    }

    setProcessing(true);

    try {
      // إنشاء نية الدفع
      const response = await fetch("/api/create-payment-intent", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ amount, currency: "usd" }),
      });

      const { clientSecret } = await response.json();

      // تأكيد الدفع مع تفاصيل الفوترة
      const result = await stripe.confirmCardPayment(clientSecret, {
        payment_method: {
          card: elements.getElement(CardElement),
          billing_details: billingDetails,
        },
      });

      if (result.error) {
        onError(result.error.message);
      } else {
        onSuccess(result.paymentIntent);
      }
    } catch (err) {
      onError(err.message);
    } finally {
      setProcessing(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="mt-4 space-y-6 p-6 border rounded-lg bg-white shadow-sm">
      {/* عنوان قسم الدفع */}
      <div className="flex items-center gap-3 pb-4 border-b">
        <CreditCard className="h-6 w-6 text-blue-600" />
        <h3 className="text-xl font-semibold">Payment Information</h3>
      </div>

      {/* بطاقة فيزا واقعية */}
      <div className="flex justify-center">
        <VisaCard billingDetails={billingDetails} />
      </div>

      <div className="space-y-4">
        <h4 className="font-medium text-gray-700">Contact Information</h4>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Full Name</label>
            <input
              type="text"
              name="name"
              value={billingDetails.name}
              onChange={handleInputChange}
              placeholder="John Doe"
              className="w-full p-3 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            />
          </div>
          
          <div className="space-y-2">
            <label className="text-sm font-medium">Email</label>
            <input
              type="email"
              name="email"
              value={billingDetails.email}
              onChange={handleInputChange}
              placeholder="john@example.com"
              className="w-full p-3 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            />
          </div>
        </div>
        
        <div className="space-y-2">
          <label className="text-sm font-medium">Phone</label>
          <input
            type="tel"
            name="phone"
            value={billingDetails.phone}
            onChange={handleInputChange}
            placeholder="+1 234 567 8900"
            className="w-full p-3 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      </div>

      <div className="space-y-4">
        <h4 className="font-medium text-gray-700">Billing Address</h4>
        
        <div className="space-y-2">
          <label className="text-sm font-medium">Address Line 1</label>
          <input
            type="text"
            name="address.line1"
            value={billingDetails.address.line1}
            onChange={handleInputChange}
            placeholder="123 Main St"
            className="w-full p-3 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            required
          />
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">City</label>
            <input
              type="text"
              name="address.city"
              value={billingDetails.address.city}
              onChange={handleInputChange}
              placeholder="New York"
              className="w-full p-3 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            />
          </div>
          
          <div className="space-y-2">
            <label className="text-sm font-medium">State</label>
            <input
              type="text"
              name="address.state"
              value={billingDetails.address.state}
              onChange={handleInputChange}
              placeholder="NY"
              className="w-full p-3 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            />
          </div>
          
          <div className="space-y-2">
            <label className="text-sm font-medium">ZIP Code</label>
            <input
              type="text"
              name="address.postal_code"
              value={billingDetails.address.postal_code}
              onChange={handleInputChange}
              placeholder="10001"
              className="w-full p-3 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            />
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <CreditCard className="h-5 w-5 text-blue-600" />
          <h4 className="font-medium text-gray-700">Card Details</h4>
        </div>
        
        <div className="border rounded-md p-4 bg-gray-50">
          <CardElement
            options={{
              style: {
                base: {
                  fontSize: "16px",
                  color: "#424770",
                  "::placeholder": {
                    color: "#aab7c4",
                  },
                  padding: "10px",
                },
              },
              hidePostalCode: true,
            }}
          />
        </div>
      </div>

      {/* معلومات الأمان */}
      <div className="flex items-center gap-2 text-sm text-green-600 bg-green-50 p-3 rounded-md">
        <Shield className="h-4 w-4" />
        <span>Your payment details are secure and encrypted</span>
      </div>
      
      <Button 
        type="submit" 
        disabled={!stripe || processing || disabled}
        className="w-full bg-blue-600 hover:bg-blue-700 py-3 text-lg flex items-center justify-center gap-2"
      >
        {processing ? (
          <>
            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
            Processing...
          </>
        ) : (
          <>
            <Lock className="h-5 w-5" />
            Pay ${amount.toFixed(2)}
          </>
        )}
      </Button>
    </form>
  );
};

function ShoppingCheckout() {
  const { cartItems } = useSelector((state) => state.shopCart);
  const { user } = useSelector((state) => state.auth);
  const [currentSelectedAddress, setCurrentSelectedAddress] = useState(null);
  const [isPaymentStart, setIsPaymemntStart] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("stripe_redirect");
  const dispatch = useDispatch();
  const { toast } = useToast();

  const totalCartAmount =
    cartItems && cartItems.items && cartItems.items.length > 0
      ? cartItems.items.reduce(
          (sum, currentItem) =>
            sum +
            (currentItem?.salePrice > 0 ? currentItem?.salePrice : currentItem?.price) *
              currentItem?.quantity,
          0
        )
      : 0;

  // إنشاء جلسة دفع Stripe
  const createStripeCheckoutSession = async (orderId) => {
    try {
      const response = await fetch("/api/create-checkout-session", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          items: cartItems.items.map(item => ({
            name: item.title,
            price: item.salePrice > 0 ? item.salePrice : item.price,
            quantity: item.quantity,
            image: item.image,
            description: item.description || item.title,
          })),
          orderId,
          customer_email: user?.email,
          success_url: `${window.location.origin}/shop/payment-success?session_id={CHECKOUT_SESSION_ID}&order_id=${orderId}`,
          cancel_url: `${window.location.origin}/shop/checkout?order_id=${orderId}`,
        }),
      });

      const { id, url } = await response.json();
      
      // تخزين معرف الجلسة محلياً
      localStorage.setItem("stripe_session_id", id);
      localStorage.setItem("current_order_id", orderId);
      
      // التوجيه إلى صفحة الدفع Stripe
      window.location.href = url;
    } catch (error) {
      console.error("Error creating checkout session:", error);
      throw new Error("Failed to create checkout session");
    }
  };

  // معالجة الدفع باستخدام Stripe
  async function handleStripePayment() {
    if (!cartItems || !cartItems.items || cartItems.items.length === 0) {
      toast({ title: "Your cart is empty. Please add items to proceed", variant: "destructive" });
      return;
    }
    if (currentSelectedAddress === null) {
      toast({ title: "Please select one address to proceed.", variant: "destructive" });
      return;
    }

    try {
      setIsPaymemntStart(true);

      // 1) إنشاء الطلب
      const orderData = {
        userId: user?._id,
        cartId: cartItems?._id || null,
        cartItems: cartItems.items.map((it) => ({
          productId: it?.productId,
          title: it?.title,
          image: it?.image,
          price: it?.salePrice > 0 ? it?.salePrice : it?.price,
          quantity: it?.quantity,
        })),
        addressInfo: {
          addressId: currentSelectedAddress?._id,
          address: currentSelectedAddress?.address,
          city: currentSelectedAddress?.city,
          pincode: currentSelectedAddress?.pincode,
          phone: currentSelectedAddress?.phone,
          notes: currentSelectedAddress?.notes,
        },
        orderStatus: "pending",
        paymentMethod: paymentMethod === "stripe_redirect" ? "stripe_redirect" : "stripe_embedded",
        paymentStatus: "pending",
        totalAmount: totalCartAmount,
        orderDate: new Date(),
        orderUpdateDate: new Date(),
      };

      const res = await dispatch(createNewOrder(orderData));
      const payload = res?.payload || {};
      if (!payload?.success || !payload?.orderId) {
        throw new Error(payload?.message || "Order create failed");
      }
      const orderId = payload.orderId;

      // 2) اختيار طريقة الدفع
      if (paymentMethod === "stripe_redirect") {
        // الدفع عبر إعادة التوجيه إلى Stripe
        await createStripeCheckoutSession(orderId);
      } else if (paymentMethod === "stripe_embedded") {
        // الدفع المضمن - سيتم التعامل معه في مكون StripePaymentForm
        toast({ title: "Please complete the payment form below", variant: "default" });
        // حفظ معرف الطلب للاستخدام لاحقاً
        localStorage.setItem("current_order_id", orderId);
      }
    } catch (e) {
      console.error(e);
      toast({ title: e.message || "Payment error", variant: "destructive" });
      setIsPaymemntStart(false);
    }
  }

  // معالجة نجاح الدفع المضمن
  const handleEmbeddedPaymentSuccess = async (paymentIntent) => {
    try {
      const orderId = localStorage.getItem("current_order_id");
      
      // تحديث حالة الطلب بعد نجاح الدفع
      const response = await fetch("/api/confirm-payment", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          paymentIntentId: paymentIntent.id,
          orderId: orderId,
        }),
      });

      const data = await response.json();
      
      if (data.success) {
        // تنظيف التخزين المحلي
        localStorage.removeItem("current_order_id");
        window.location.href = `/shop/payment-success?order_id=${orderId}`;
      } else {
        throw new Error(data.message || "Payment confirmation failed");
      }
    } catch (error) {
      console.error("Error confirming payment:", error);
      toast({ title: "Payment confirmation error", variant: "destructive" });
    }
  };

  const handleEmbeddedPaymentError = (errorMessage) => {
    toast({ title: errorMessage, variant: "destructive" });
    setIsPaymemntStart(false);
  };

  return (
    <div className="flex flex-col">
      <div className="relative h-[300px] w-full overflow-hidden">
        <img src={img} className="h-full w-full object-cover object-center" alt="Checkout" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mt-5 p-5">
        <div className="lg:col-span-2">
          <Address
            selectedId={currentSelectedAddress}
            setCurrentSelectedAddress={setCurrentSelectedAddress}
          />
        </div>

        <div className="flex flex-col gap-4">
          <h2 className="text-xl font-bold">Order Summary</h2>
          
          {cartItems && cartItems.items && cartItems.items.length > 0
            ? cartItems.items.map((item) => (
                <UserCartItemsContent key={item?.productId} cartItem={item} />
              ))
            : null}

          <div className="mt-8 space-y-4 border-t pt-4">
            <div className="flex justify-between">
              <span className="font-bold">Total</span>
              <span className="font-bold">${totalCartAmount.toFixed(2)}</span>
            </div>
          </div>

          {/* خيارات طريقة الدفع */}
          <div className="mt-4 space-y-4 border-t pt-4">
            <h3 className="font-semibold text-lg">Payment Method</h3>
            
            <div className="flex flex-col gap-3">
              <label className="flex items-center gap-2 p-3 border rounded-md hover:bg-gray-50 cursor-pointer">
                <input
                  type="radio"
                  name="paymentMethod"
                  value="stripe_redirect"
                  checked={paymentMethod === "stripe_redirect"}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="h-4 w-4 text-blue-600"
                />
                <span>Redirect to Secure Payment Page</span>
              </label>
              
              <label className="flex items-center gap-2 p-3 border rounded-md hover:bg-gray-50 cursor-pointer">
                <input
                  type="radio"
                  name="paymentMethod"
                  value="stripe_embedded"
                  checked={paymentMethod === "stripe_embedded"}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="h-4 w-4 text-blue-600"
                />
                <span>Pay with Credit/Debit Card</span>
              </label>
            </div>
          </div>

          {/* زر الدفع الرئيسي */}
          <div className="mt-4 w-full">
            <Button 
              onClick={handleStripePayment} 
              disabled={isPaymentStart}
              className="w-full bg-blue-600 hover:bg-blue-700 py-3 text-lg"
              size="lg"
            >
              {isPaymentStart ? "Processing..." : "Proceed to Payment"}
            </Button>
          </div>

          {/* نموذج الدفع المضمن */}
          {paymentMethod === "stripe_embedded" && (
            <div className="border-t pt-4">
              <Elements stripe={stripePromise}>
                <StripePaymentForm
                  amount={totalCartAmount}
                  onSuccess={handleEmbeddedPaymentSuccess}
                  onError={handleEmbeddedPaymentError}
                  disabled={isPaymentStart}
                  user={user}
                />
              </Elements>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default ShoppingCheckout;