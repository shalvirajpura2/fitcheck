// Payments: Razorpay Checkout (test mode, free) when a key is set in config.js,
// otherwise a UPI deep link that opens GPay / PhonePe / Paytm on a phone.
//
// Note: without a server, a payment can't be verified with Razorpay's signature check
// and deposits can't be auto-refunded. That needs a small backend holding the Key Secret.
const Pay={
  _loading:null,
  loadRazorpay(){
    if(window.Razorpay)return Promise.resolve();
    return this._loading??=new Promise((res,rej)=>{
      const s=document.createElement('script');
      s.src='https://checkout.razorpay.com/v1/checkout.js';
      s.onload=res;
      s.onerror=()=>{this._loading=null;rej(new Error('Could not load Razorpay. Check your internet connection.'))};
      document.head.appendChild(s);
    });
  },

  // amount in rupees. Resolves with {id, method}; rejects with an Error (message is shown to the user).
  start({amount,title,notes}){
    return CONFIG.RAZORPAY_KEY_ID?this.razorpay(amount,title,notes):this.upi(amount,title);
  },

  async razorpay(amount,title,notes){
    await this.loadRazorpay();
    return new Promise((resolve,reject)=>{
      const rzp=new window.Razorpay({
        key:CONFIG.RAZORPAY_KEY_ID,
        amount:Math.round(amount*100), // paise
        currency:'INR',
        name:CONFIG.MERCHANT_NAME,
        description:title.slice(0,250),
        notes,
        theme:{color:'#121212'},
        handler:r=>resolve({id:r.razorpay_payment_id,method:'Razorpay'}),
        modal:{ondismiss:()=>reject(new Error('Payment cancelled.'))}
      });
      rzp.on('payment.failed',r=>reject(new Error(r.error?.description||'Payment failed.')));
      rzp.open();
    });
  },

  upi(amount,title){
    const link=`upi://pay?pa=${encodeURIComponent(CONFIG.UPI_ID)}&pn=${encodeURIComponent(CONFIG.MERCHANT_NAME)}&am=${amount.toFixed(2)}&cu=INR&tn=${encodeURIComponent(('FITCHECK '+title).slice(0,50))}`;
    const m=document.getElementById('upiModal');
    m.querySelector('#upiAmt').textContent=inr(amount);
    m.querySelector('#upiId').textContent=CONFIG.UPI_ID;
    m.querySelector('#upiLink').href=link;
    openOv('#upiModal');
    return new Promise((resolve,reject)=>{
      const done=m.querySelector('#upiDone');
      const cleanup=()=>{done.onclick=null;m.removeEventListener('ovclose',cancel)};
      const cancel=()=>{cleanup();reject(new Error('Payment cancelled.'))};
      done.onclick=()=>{cleanup();closeOv(m);resolve({id:'UPI-'+Date.now().toString(36).toUpperCase(),method:'UPI (confirm with the owner)'})};
      m.addEventListener('ovclose',cancel); // fired by closeOv: ✕, backdrop or Escape
    });
  }
};
