import express from 'express';

const router = express.Router();

/**
 * OTP routes
 */
let otpStore = {
  9826000000: { otp: 1234, expiresAt: Date.now() + 5 * 60 * 1000 },
};

router.post('/generate-otp', (req, res) => {
  const { phone } = req.body;

  const otp = Math.floor(1000 + Math.random() * 9000);

  otpStore[phone] = { otp, expiresAt: Date.now() + 5 * 60 * 1000 };


  res.json({ success: true, message: `OTP generated for ${phone}`, code: otp });
});

// Route to verify OTP
router.post('/verify-otp', (req, res) => {
  const { phone, otp } = req.body;

  if (!otpStore[phone]) {
    return res.status(200).json({ success: false, message: 'OTP not generated for this phone number' });
  }

  const { otp: storedOtp, expiresAt } = otpStore[phone];

  if (Date.now() > expiresAt) {
    delete otpStore[phone]; // Delete expired OTP
    return res.status(200).json({ success: false, message: 'OTP has expired' });
  }

  if (parseInt(otp) !== storedOtp) {
    return res.status(200).json({ success: false, message: 'Incorrect OTP' });
  }

  // OTP is correct and not expired
  delete otpStore[phone]; // Delete OTP after successful verification
  res.json({ success: true, message: 'OTP verified successfully' });
});

export default router; 