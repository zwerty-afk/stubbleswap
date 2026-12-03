type CheckoutConfig={key:string;order_id:string;amount:number;currency:"INR";name:string;description:string;handler:()=>void;modal:{ondismiss:()=>void}};
type CheckoutWindow=Window & {Razorpay?:new(config:CheckoutConfig)=>{open:()=>void}};
let loading:Promise<void>|undefined;
function loadScript() {
  if((window as CheckoutWindow).Razorpay) return Promise.resolve();
  if(!loading) loading=new Promise<void>((resolve,reject)=>{
    const el=document.createElement("script");
    el.src="https://checkout.razorpay.com/v1/checkout.js";
    const timer=window.setTimeout(()=>{el.remove();reject(new Error("Razorpay checkout could not be loaded."));},12000);
    el.onload=()=>{clearTimeout(timer);resolve();};
    el.onerror=()=>{clearTimeout(timer);el.remove();reject(new Error("Razorpay checkout could not be loaded."));};
    document.head.append(el);
  }).catch(error=>{loading=undefined;throw error;});
  return loading;
}
export async function openCheckout(order: { key: string; orderId: string; amount: number }, purpose: string, handlers: { submitted: () => void; dismissed: () => void }) {
  await loadScript();
  const Checkout = (window as CheckoutWindow).Razorpay;
  if (!Checkout) throw new Error("Razorpay checkout is unavailable.");
  new Checkout({ key: order.key, order_id: order.orderId, amount: order.amount, currency: "INR", name: "StubbleSwap",
    description: "Test Mode " + purpose, handler: handlers.submitted, modal: { ondismiss: handlers.dismissed },
  }).open();
}
