const express = require("express");
const { z } = require("zod");
const { processPayment } = require("../../helpers/visa");

const router = express.Router();

const Body = z.object({
  amount: z.string().regex(/^\d+(\.\d{1,2})?$/),
  currency: z.string().length(3),
  token: z.string(),
  orderId: z.string().optional(),
  idempotencyKey: z.string().optional()
});

router.get("/health", (req, res) => res.json({ ok: true }));

router.post("/visa-payment", async (req, res, next) => {
  try {
    const data = Body.parse(req.body);
    const out = await processPayment(data);
    res.status(200).json(out);
  } catch (e) {
    next(e);
  }
});

module.exports = router;
