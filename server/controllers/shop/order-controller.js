const Order = require("../../models/Order");
const Cart = require("../../models/Cart");
const Product = require("../../models/Product");

// إنشاء الطلب (بدون بايبال)
const createOrder = async (req, res) => {
  try {
    console.log("createOrder body:", JSON.stringify(req.body, null, 2));

    const { userId, cartItems, addressInfo, totalAmount, cartId } = req.body;

    // فحوصات واضحة
    if (!userId) return res.status(400).json({ success: false, message: "userId is required" });

    if (!Array.isArray(cartItems) || cartItems.length === 0) {
      return res.status(400).json({ success: false, message: "cartItems must be a non-empty array" });
    }

    if (!addressInfo || !addressInfo.address || !addressInfo.city) {
      return res.status(400).json({ success: false, message: "addressInfo.address and city are required" });
    }

    if (!(Number(totalAmount) > 0)) {
      return res.status(400).json({ success: false, message: "totalAmount must be > 0" });
    }

    const order = new Order({
      userId,
      cartId: cartId || null,
      cartItems,
      addressInfo,
      orderStatus: "pending",
      paymentMethod: "visa",
      paymentStatus: "pending",
      totalAmount,
      orderDate: new Date(),
      orderUpdateDate: new Date(),
    });

    await order.save();

    return res.status(201).json({
      success: true,
      orderId: order._id,
      message: "Order created. Proceed to payment.",
    });
  } catch (e) {
    console.error("createOrder error:", e);
    // لو كان ValidationError من Mongoose رجّع الرسالة
    if (e?.name === "ValidationError") {
      return res.status(400).json({ success: false, message: e.message });
    }
    return res.status(500).json({ success: false, message: e?.message || "Order create failed" });
  }
};


// تأكيد بعد نجاح الدفع من CyberSource
const confirmVisaPayment = async (req, res) => {
  try {
    const { orderId } = req.body;
    if (!orderId) return res.status(400).json({ success: false, message: "orderId is required" });

    const order = await Order.findById(orderId);
    if (!order) return res.status(404).json({ success: false, message: "Order not found" });

    order.paymentStatus = "paid";
    order.orderStatus = "confirmed";
    order.orderUpdateDate = new Date();

    // خصم المخزون
    for (const item of order.cartItems) {
      const product = await Product.findById(item.productId);
      if (!product) {
        return res.status(404).json({ success: false, message: `Product not found` });
      }
      if (typeof product.totalStock === "number") product.totalStock -= item.quantity;
      await product.save();
    }

    // حذف السلة إن وُجدت
    if (order.cartId) await Cart.findByIdAndDelete(order.cartId);

    await order.save();

    return res.status(200).json({ success: true, message: "Order confirmed", data: order });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ success: false, message: "Some error occurred!" });
  }
};

const getAllOrdersByUser = async (req, res) => {
  try {
    const { userId } = req.params;
    const orders = await Order.find({ userId });
    if (!orders.length) return res.status(404).json({ success: false, message: "No orders found!" });
    return res.status(200).json({ success: true, data: orders });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ success: false, message: "Some error occurred!" });
  }
};

const getOrderDetails = async (req, res) => {
  try {
    const { id } = req.params;
    const order = await Order.findById(id);
    if (!order) return res.status(404).json({ success: false, message: "Order not found!" });
    return res.status(200).json({ success: true, data: order });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ success: false, message: "Some error occurred!" });
  }
};

module.exports = {
  createOrder,
  confirmVisaPayment,
  getAllOrdersByUser,
  getOrderDetails,
};
