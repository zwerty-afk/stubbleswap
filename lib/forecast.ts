import {credential,upstream,ProviderError} from './provider';
import type {Point} from './domain';
export async function rainForecast({lat,lon}:Point){
  const url=new URL('https://api.openweathermap.org/data/2.5/forecast');
  url.search=new URLSearchParams({lat:String(lat),lon:String(lon),appid:credential('WEATHER_API_KEY'),cnt:'8'}).toString();
  const data=await (await upstream(url,{next:{revalidate:1800}})).json();
  if(!Array.isArray(data.list)||data.list.length!==8||data.list.some((s:{dt:number})=>!Number.isFinite(s.dt)))throw new ProviderError('Rain forecast unavailable.',502);
  return {mm:data.list.reduce((sum:number,s:{rain?:{'3h'?:number}})=>sum+(s.rain?.['3h']??0),0),source:'OpenWeather',fetchedAt:new Date().toISOString(),from:new Date((data.list[0].dt-10800)*1000).toISOString(),to:new Date(data.list[7].dt*1000).toISOString()};
}
