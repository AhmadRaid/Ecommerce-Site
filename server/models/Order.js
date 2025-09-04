const mongoose = require("mongoose");

const CartItemSchema = new mongoose.Schema({
  productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
  title: { type: String, required: true },
  image: { type: String, default: "" },
  price: { type: Number, required: true },
  quantity: { type: Number, required: true, min: 1 },
});

const AddressInfoSchema = new mongoose.Schema({
  addressId: { type: mongoose.Schema.Types.ObjectId, ref: "Address" },
  address: { type: String, required: true },
  city: { type: String, required: true },
  pincode: { type: String, default: "" },
  phone: { type: String, default: "" },
  notes: { type: String, default: "" },
});

const OrderSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    cartId: { type: mongoose.Schema.Types.ObjectId, ref: "Cart", default: null },
    cartItems: { type: [CartItemSchema], required: true },
    addressInfo: { type: AddressInfoSchema, required: true },
    orderStatus: { type: String, default: "pending" },        // pending | confirmed | canceled
    paymentMethod: { type: String, default: "visa" },         // visa
    paymentStatus: { type: String, default: "pending" },      // pending | paid | failed
    totalAmount: { type: Number, required: true },
    orderDate: { type: Date, default: Date.now },
    orderUpdateDate: { type: Date, default: Date.now },

    // لم نعد نستخدم حقول بايبال. اتركها اختيارية إن كانت موجودةَ بفرونت قديم
    paymentId: { type: String, default: "" },
    payerId: { type: String, default: "" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Order", OrderSchema);
