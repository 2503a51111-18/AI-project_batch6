/** Local demonstration only. Real payments require a provider and verified webhooks. */
const express=require('express');
const path=require('path');
const crypto=require('crypto');
const app=express();
const PORT=Number(process.env.PORT)||3000;
app.disable('x-powered-by');
app.use(express.json({limit:'8kb'}));
app.use('/api/pay',(req,res,next)=>{res.set('Cache-Control','no-store');next();});
const orders=new Map(),challenges=new Map(),collects=new Map();
const uid=p=>p+'-'+crypto.randomBytes(12).toString('hex');
const fail=(res,msg,status=400)=>res.status(status).json({error:msg});
function orderFor(req,res){const o=orders.get(req.body.order_id);if(!o){fail(res,'Unknown payment order. Restart checkout.');return null;}if(Date.now()-o.created_at>30*60*1000){fail(res,'Checkout expired. Restart checkout.');return null;}return o;}
function capture(o,method){if(o.payment)return o.payment;return o.payment={status:'captured',demo:true,payment_id:uid('pay'),order_id:o.id,amount:o.amount,currency:o.currency,method,captured_at:new Date().toISOString()};}
app.post('/api/pay/order',(req,res)=>{const {amount,currency='INR',receipt}=req.body;if(!Number.isSafeInteger(amount)||amount<=0||amount>10000000000||currency!=='INR')return fail(res,'Invalid INR amount');const o={id:uid('ord'),amount,currency,receipt:String(receipt||'').slice(0,100),status:'created',created_at:Date.now(),demo:true};orders.set(o.id,o);res.json(o);});
app.post('/api/pay/verify-card',(req,res)=>{const o=orderFor(req,res);if(!o)return;const {card_number,expiry,cvv}=req.body;const n=String(card_number||'').replace(/\s/g,'');if(!/^\d{16}$/.test(n)||!/^\d{3}$/.test(String(cvv)))return fail(res,'Enter valid test card details');const match=/^(0[1-9]|1[0-2])\/(\d{2})$/.exec(String(expiry));if(!match||new Date(2000+Number(match[2]),Number(match[1]),1)<=new Date())return fail(res,'Card expiry is invalid');let sum=0;[...n].reverse().forEach((v,i)=>{let x=+v;if(i%2)x=x*2>9?x*2-9:x*2;sum+=x;});if(sum%10)return fail(res,'Card number is invalid');if(n.endsWith('0002'))return res.json({status:'declined',message:'Demo card declined. Choose another payment method.'});const ref=uid('otp');challenges.set(ref,{order:o.id,expires:Date.now()+120000,attempts:0});res.json({status:'otp_required',otp_ref:ref,network:n.startsWith('4')?'Visa':'Test card',masked:'•••• '+n.slice(-4),demo:true});});
app.post('/api/pay/verify-otp',(req,res)=>{const o=orderFor(req,res);if(!o)return;if(o.payment)return res.json(o.payment);const c=challenges.get(req.body.otp_ref);if(!c||c.order!==o.id||c.expires<Date.now())return fail(res,'Demo verification expired. Restart card payment.');if(++c.attempts>5)return fail(res,'Too many attempts. Choose another payment method.',429);if(req.body.otp!=='123456')return res.json({status:'failed',message:'Incorrect demo code. Use 123456.'});res.json(capture(o,'card'));});
app.post('/api/pay/upi-intent',(req,res)=>{const o=orderFor(req,res);if(!o)return;const vpa=String(req.body.vpa||'');if(!/^[\w.\-+]+@[\w]+$/.test(vpa))return fail(res,'Invalid demo UPI ID');const ref=uid('upi');collects.set(ref,{order:o.id,created:Date.now(),polls:0});res.json({status:'pending',collect_ref:ref,expires_in:300,demo:true});});
app.post('/api/pay/upi-poll',(req,res)=>{const o=orderFor(req,res);if(!o)return;const c=collects.get(req.body.collect_ref);if(!c||c.order!==o.id)return fail(res,'Unknown payment request');if(Date.now()-c.created>300000)return fail(res,'Payment request expired');c.polls++;if(c.polls>=2)return res.json(capture(o,'upi'));res.json({status:'pending',demo:true});});
for(const method of ['wallet','netbanking'])app.post('/api/pay/'+method,(req,res)=>{const o=orderFor(req,res);if(!o)return;if(req.body.amount*100!==o.amount)return fail(res,'Payment amount does not match order');res.json(capture(o,method));});
// Expire demo state, without retaining card numbers, CVVs or verification codes.
setInterval(()=>{const now=Date.now();for(const [k,o]of orders)if(now-o.created_at>3600000)orders.delete(k);for(const [k,c]of challenges)if(c.expires<now)challenges.delete(k);for(const [k,c]of collects)if(now-c.created>300000)collects.delete(k);},60000).unref();
app.use('/api',(req,res)=>fail(res,'API endpoint not found',404));
app.use(express.static(path.join(__dirname,'frontend')));
app.get('*',(req,res)=>res.sendFile(path.join(__dirname,'frontend','index.html')));
app.use((err,req,res,next)=>fail(res,'Invalid request',400));
app.listen(PORT,'127.0.0.1',()=>console.log('Wanderly demo running at http://localhost:'+PORT));
