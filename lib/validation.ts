import {z} from "zod";
import {crops} from "./domain";

const text = (max:number,min=2) => z.string().trim().min(min).max(max);
const amount = (max:number) => z.number().positive().max(max);
const percent = z.number().min(0).max(100);
const id = z.uuid();
const point = {place:text(240),lat:z.number().min(6).max(38),lon:z.number().min(67).max(98)};
const date = z.iso.date();
const price = amount(1000000);
export const tableSchemas = {
  fields:z.object({name:text(100,1),crop:z.enum(crops),acres:amount(100000),harvest_date:date,...point}),
  requirements:z.object({name:text(100),crop:z.enum(crops),tonnes:amount(100000),max_moisture:percent,radius_km:amount(2500),price,deadline:date,...point}),
  vehicles:z.object({registration:text(32),capacity:amount(100),service_area:text(240)}),
};
export const workflowSchemas = {
  list:z.object({field_id:id,tonnes:amount(100000),moisture:percent,stored_since:date,storage_cover:z.enum(["open","covered"])}),
  pledge:z.object({field_id:id,tonnes:amount(100000),deadline:date}),
  offer:z.object({listing_id:id,requirement_id:id,price,expires_at:z.iso.datetime({offset:true})}),
  accept:z.object({id}),
  decline:z.object({id}),
  counter:z.object({id,price}),
  assign:z.object({contract_id:id,provider:id,pickup_date:date}),
  collection:z.discriminatedUnion("state",[
    z.object({id,state:z.literal("confirmed"),vehicle_id:id}),
    z.object({id,state:z.enum(["declined","picked_up"])}),
    z.object({id,state:z.literal("delivered"),evidence:text(1000,8)}),
  ]),
  certify:z.object({id,reviewed:z.literal(true),field_review_reference:text(500,8)}),
  revoke:z.object({id}),
};
