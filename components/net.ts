export async function api<T>(url:string,init?:RequestInit):Promise<T> {
  const response=await fetch(url,init);
  const data=await response.json().catch(()=>null);
  if(!response.ok) throw new Error(data?.error ?? "The service is unavailable. Try again.");
  return data as T;
}
export function post<T>(url:string,payload:unknown) {
  return api<T>(url,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
}
export const rupees = (amount:number) => new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:0}).format(amount);
export const stamp = (value:string) => new Intl.DateTimeFormat("en-IN",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Kolkata"}).format(new Date(value));
export type Place={id:string;label:string;lat:number;lon:number};
