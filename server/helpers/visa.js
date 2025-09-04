// helpers/visa.js
const CyberSource = require("cybersource-rest-client");

/**
 * يدعم طريقتين:
 * 1) token (transientTokenJwt) من Flex Microform في الواجهة (موصى به)
 * 2) بطاقة خام للاختبار فقط (اختياري) لو أرسلت number/exp/cvc بدلاً من token
 *
 * المدخل:
 * { amount: "10.00", currency: "USD", token?: string, orderId?: string,
 *   card?: { number, expMonth, expYear, securityCode } }
 */
async function processPayment({ amount, currency, token, orderId, card }) {
  const config = new CyberSource.Configuration({
    authenticationType: "http_signature",
    runEnvironment: process.env.CYBS_RUN_ENV,      // apitest.cybersource.com
    merchantID: process.env.CYBS_MERCHANT_ID,      // Organization / Merchant ID
    merchantKeyId: process.env.CYBS_KEY_ID,        // Key
    merchantsecretKey: process.env.CYBS_SECRET,    // Shared secret
  });

  const paymentsApi = new CyberSource.PaymentsApi(config);

  // طلب الدفع
  const request = new CyberSource.CreatePaymentRequest();

  // مرجع
  request.clientReferenceInformation = { code: String(orderId || `order_${Date.now()}`) };

  // capture=true لتنفيذ التحصيل مباشرة
  request.processingInformation = { capture: true };

  // وسيلة الدفع
  if (token) {
    // السيناريو الموصى به: token من Flex Microform (transientTokenJwt)
    request.tokenInformation = { transientTokenJwt: token };
  } else if (card?.number) {
    // بديل للاختبار فقط: بطاقة خام
    request.paymentInformation = {
      card: {
        number: String(card.number),
        expirationMonth: String(card.expMonth).padStart(2, "0"),
        expirationYear: String(card.expYear),
        securityCode: String(card.securityCode || ""),
      },
    };
  } else {
    throw new Error("Missing token or card data");
  }

  // بيانات الطلب
  request.orderInformation = {
    amountDetails: { totalAmount: String(amount), currency: String(currency || "USD") },
    // ضع بيانات الفاتورة الأساسية (مطلوبة في بعض الإعدادات)
    billTo: {
      firstName: "John",
      lastName: "Doe",
      address1: "1 Market St",
      locality: "San Francisco",
      administrativeArea: "CA",
      postalCode: "94105",
      country: "US",
      email: "test@example.com",
    },
  };

  // التنفيذ
  const apiResult = await new Promise((resolve, reject) => {
    paymentsApi.createPayment(request, (error, data, response) => {
      if (error) return reject(error);
      resolve({ data, response });
    });
  });

  // النتائج المهمة
  const result = apiResult.data || {};
  return {
    success: result.status === "AUTHORIZED" || result.status === "PENDING" || result.status === "SETTLED" || result.status === "CAPTURED" || result.status === "AUTHORIZED_PENDING_REVIEW" || result.status === "PENDING_SETTLEMENT",
    status: result.status,
    id: result.id,
    decision: result.processorInformation?.responseCode || result.status,
    raw: result,
  };
}

module.exports = { processPayment };
