const CATS=['All Drops','Sneakers','Streetwear','Jackets','Festive Fits'];
const AREAS=['Bodakdev','Sindhu Bhavan','Navrangpura','Vastrapur','Prahlad Nagar','Satellite','GIFT City'];
const FEE=79;
const U=id=>`https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=800&q=80`;
// Titles describe what each photo actually shows. Items without a photo get an illustrated cover.
const SEED=[
 {id:1,title:'Air Jordan 1 Retro (Red/Black/White)',cat:'Sneakers',size:'UK 9',area:'Navrangpura',owner:'@kabir.kicks',cond:'9.5/10 VNDS',rent:450,dep:2500,buy:12500,today:true,img:U('1552346154-21d32810aba3'),art:'sneaker'},
 {id:2,title:'Black Faux-Leather Biker Jacket',cat:'Jackets',size:'L',area:'Bodakdev',owner:'@diyashah',cond:'10/10 MINT',rent:350,dep:1500,buy:4200,today:true,img:U('1551028719-00167b16eac5'),art:'jacket'},
 {id:3,title:'Nike Air Max 1 (Orange/White)',cat:'Sneakers',size:'UK 8',area:'Sindhu Bhavan',owner:'@dev.drip',cond:'9/10 CLEAN',rent:280,dep:1500,buy:6800,today:true,img:U('1600185365926-3a2ce3cdb9eb'),art:'sneaker'},
 {id:4,title:'Rust Satin Bomber Jacket',cat:'Jackets',size:'M',area:'Vastrapur',owner:'@rohanj',cond:'9.5/10 VNDS',rent:390,dep:1400,buy:4900,today:false,img:U('1591047139829-d91aecb6caea'),art:'jacket'},
 {id:5,title:'Mustard Cropped Hoodie + Jogger Co-ord',cat:'Streetwear',size:'S',area:'Prahlad Nagar',owner:'@ananya.d',cond:'9.5/10 CLEAN',rent:320,dep:1000,buy:3600,today:true,img:U('1515886657613-9f3515b0c78f'),art:'tee'},
 {id:6,title:'Nike Volt Training Runner',cat:'Sneakers',size:'UK 10',area:'Bodakdev',owner:'@aarav.fits',cond:'9.5/10 MINT',rent:260,dep:1200,buy:7900,today:true,img:U('1606107557195-0e29a4b5b4aa'),art:'sneaker'},
 {id:7,title:'Mirror-Work Bandhgala Kurta Set',cat:'Festive Fits',size:'M',area:'Sindhu Bhavan',owner:'@meera.vibe',cond:'10/10 MINT',rent:550,dep:1800,buy:6400,today:true,img:'',art:'kurta',c:['#7A1F3D','#F2C14E','#B8860B','#FFF4D6']},
 {id:8,title:'Powder-Blue Longline Coat',cat:'Jackets',size:'M',area:'Navrangpura',owner:'@kavya.n',cond:'9.5/10 VNDS',rent:380,dep:1300,buy:4500,today:true,img:U('1539109136881-3be0616acf4b'),art:'jacket'},
 {id:9,title:'Lavender Chikankari Kurta Co-ord',cat:'Festive Fits',size:'L',area:'GIFT City',owner:'@lucknowi.loops',cond:'9.5/10 VNDS',rent:480,dep:2000,buy:7200,today:false,img:'',art:'kurta',c:['#2E2A4F','#C9B6E4','#FFFFFF','#FFFFFF']}
];
const PRESETS=[['Sneakers',U('1552346154-21d32810aba3')],['Jacket',U('1551028719-00167b16eac5')],['Streetwear',U('1515886657613-9f3515b0c78f')]];
const ART_OF={Sneakers:'sneaker',Streetwear:'tee',Jackets:'jacket','Festive Fits':'kurta'};
const APIS=[
 ['Supabase','Postgres for listings and bookings, email/Google login, and Storage for outfit photos.'],
 ['Claude API · claude-opus-5-5','Auto-fill a listing from one photo, a "what should I wear to…" stylist, and a handover vs return photo condition check. Called from a server function so the key never reaches the browser.'],
 ['UPI deep link','upi://pay?pa=owner@upi&am=… for rent and deposit between friends. No API, no fees.'],
 ['Razorpay (test mode)','Optional deposit escrow with auto-refund after the return check.'],
 ['WhatsApp click-to-chat','wa.me links to coordinate pickup. No key needed.'],
 ['Resend','"Return due tomorrow" reminders and refund receipts by email.']
];
