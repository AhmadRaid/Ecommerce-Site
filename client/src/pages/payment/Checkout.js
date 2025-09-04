import Address from "@/components/shopping-view/address";
import img from "../../assets/account.jpg";
import { useDispatch, useSelector } from "react-redux";
import UserCartItemsContent from "@/components/shopping-view/cart-items-content";
import { Button } from "@/components/ui/button";
import { useState, useEffect } from "react";
import { createNewOrder } from "@/store/shop/order-slice";
import { useToast } from "@/components/ui/use-toast";
import { loadStripe } from "@stripe/stripe-js";
import {
  Elements,
  CardElement,
  useStripe,
  useElements,
} from "@stripe/react-stripe-js";

// استخدام مفتاح Stripe مباشرة (للتجربة) أو من البيئة
const STRIPE_PUB_KEY = "pk_test_51PIBjo02lPNb1kC0LcJX3K3ZCmQapn6y1vrQN4NlR5JvJvVk0vW7qXqKjY7Z2XrQ2lPNb1kC0LcJX3K3ZCmQ"; // استبدل بمفتاحك الفعلي

// تحميل Stripe بمفتاحك العام
const stripePromise = loadStripe(STRIPE_PUB_KEY);

// مكون الدفع المضمن
const StripePaymentForm = ({ amount, onSuccess, onError, disabled }) => {
  const stripe = useStripe();
  const elements = useElements();
  const [processing, setProcessing] = useState(false);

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

      // تأكيد الدفع
      const result = await stripe.confirmCardPayment(clientSecret, {
        payment_method: {
          card: elements.getElement(CardElement),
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
    <form onSubmit={handleSubmit} className="mt-4 space-y-4">
      <div className="border rounded-md p-3">
        <CardElement
          options={{
            style: {
              base: {
                fontSize: "16px",
                color: "#424770",
                "::placeholder": {
                  color: "#aab7c4",
                },
              },
            },
          }}
        />
      </div>
      
      <Button 
        type="submit" 
        disabled={!stripe || processing || disabled}
        className="w-full"
      >
        {processing ? "Processing..." : `Pay $${amount.toFixed(2)}`}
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
          success_url: `${window.location.origin}/shop/payment-success?session_id={CHECKOUT_SESSION_ID}`,
          cancel_url: `${window.location.origin}/shop/checkout`,
        }),
      });

      const { id, url } = await response.json();
      
      // تخزين معرف الجلسة محلياً
      localStorage.setItem("stripe_session_id", id);
      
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
        paymentMethod: "stripe",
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
      // تحديث حالة الطلب بعد نجاح الدفع
      const response = await fetch("/api/confirm-payment", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          paymentIntentId: paymentIntent.id,
          orderId: localStorage.getItem("current_order_id"),
        }),
      });

      const data = await response.json();
      
      if (data.success) {
        window.location.href = `/shop/payment-success`;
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

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mt-5 p-5">
        <Address
          selectedId={currentSelectedAddress}
          setCurrentSelectedAddress={setCurrentSelectedAddress}
        />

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
                <span>Redirect to Stripe Checkout (Recommended)</span>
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
                <span>Embedded Card Payment</span>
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
              <h3 className="font-semibold mb-3">Enter Card Details</h3>
              <Elements stripe={stripePromise}>
                <StripePaymentForm
                  amount={totalCartAmount}
                  onSuccess={handleEmbeddedPaymentSuccess}
                  onError={handleEmbeddedPaymentError}
                  disabled={isPaymentStart}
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