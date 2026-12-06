// FITCHECK settings. Edit these two lines to turn on real (test) payments.
//
// RAZORPAY_KEY_ID: free test key from https://dashboard.razorpay.com
//   → switch to "Test Mode" → Account & Settings → API Keys → Generate Test Key.
//   Paste ONLY the Key ID (rzp_test_...). Never put the Key Secret in this file.
// UPI_ID: used when no Razorpay key is set (pay straight to a friend's UPI).
const CONFIG={
  RAZORPAY_KEY_ID:'',
  UPI_ID:'yourname@okaxis',
  MERCHANT_NAME:'FitCheck'
};
