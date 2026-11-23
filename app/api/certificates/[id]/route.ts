import {certificate} from "@/lib/certificates";
import {failure} from "@/lib/provider";
export async function GET(_req:Request,ctx:{params:Promise<{id:string}>}) {
  try {return Response.json(await certificate((await ctx.params).id));}
  catch(error) {return failure(error);}
}
