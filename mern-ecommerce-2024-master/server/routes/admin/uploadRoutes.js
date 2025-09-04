const express = require("express");
const multer = require("multer");
const cloudinary = require("../../helpers/cloudinary");

const router = express.Router();
const storage = multer.memoryStorage();
const upload = multer({ storage });

router.post("/upload", upload.single("image"), async (req, res) => {
  try {
    const file = `data:${req.file.mimetype};base64,${req.file.buffer.toString("base64")}`;

    const result = await cloudinary.uploader.upload(file, {
      resource_type: "image",
      folder: "features", // اسم المجلد في Cloudinary
    });

    res.status(200).json({
      success: true,
      url: result.secure_url,
    });
  } catch (error) {
    console.error("Upload error:", error);
    res.status(500).json({
      success: false,
      message: "Error occurred while uploading",
    });
  }
});

module.exports = router;
