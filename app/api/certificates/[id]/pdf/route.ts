import {jsPDF} from "jspdf";
import QRCode from "qrcode";
import {certificate} from "@/lib/certificates";
import {failure,ProviderError} from "@/lib/provider";

export async function GET(req:Request,ctx:{params:Promise<{id:string}>}) {
  try {
    const item=await certificate((await ctx.params).id);
    if(item.status!=="verified") throw new ProviderError("This certificate is no longer active.",410);
    const url=new URL("/verify",process.env.NEXT_PUBLIC_APP_URL || req.url);
    url.searchParams.set("id",item.id);
    const qr=await QRCode.toDataURL(url.href,{width:240,margin:2});
    const doc=new jsPDF();
    doc.setFillColor("#0a2d21");doc.rect(0,0,210,62,"F");
    doc.setTextColor("#e6f5cd");doc.setFontSize(14);doc.text("STUBBLESWAP",20,23);
    doc.setTextColor("#ffffff");doc.setFontSize(27);doc.text("Clean Field Certificate",20,43);
    doc.setTextColor("#132b20");doc.setFontSize(12);
    doc.text("Certificate ID: "+item.id,20,83);
    doc.text("Issued: "+item.issued_at.slice(0,10)+"   |   Expires: "+item.expires_at.slice(0,10),20,95);
    doc.text("Verification authority: StubbleSwap administrator",20,107);
    doc.text(doc.splitTextToSize(item.public_summary,170),20,128);
    doc.addImage(qr,"PNG",18,164,44,44);
    doc.text("Scan to check the current status.",20,219);
    return new Response(doc.output("arraybuffer"),{headers:{"Content-Type":"application/pdf","Content-Disposition":'attachment; filename="StubbleSwap-'+item.id+'.pdf"'}});
  } catch(error) {return failure(error);}
}
