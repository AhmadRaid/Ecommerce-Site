const express = require("express");
const {
  createOrder,
  confirmVisaPayment,
  getAllOrdersByUser,
  getOrderDetails,
} = require("../../controllers/shop/order-controller");

const router = express.Router();

router.post("/create", createOrder);
router.post("/confirm-visa", confirmVisaPayment);
router.get("/user/:userId", getAllOrdersByUser);
router.get("/:id", getOrderDetails);

module.exports = router;
