import { createHash, createHmac, randomUUID, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { promisify } from "node:util";
import { cookies, headers } from "next/headers";
import type { Role } from "./workspace";
import { demoNames } from "./demo-personas";
import { ProviderError } from "./provider";

const cookieName="stubbleswap-demo";
const day=86400;
const derive=promisify(scrypt);
let database:DatabaseSync|undefined;

export async function demoEnabled(){
  if(process.env.STUBBLE_DEMO_AUTH!=="1") return false;
  if(process.env.VERCEL)return Boolean(process.env.DEMO_SESSION_SECRET);
  return /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i.test((await headers()).get("host") ?? "");
}

export function demoDataDirectory(){return process.env.STUBBLE_DEMO_DATA_DIR||(process.env.VERCEL?"/tmp/stubbleswap-demo":join(process.cwd(),".demo-auth"));}

function store(){
  if(database)return database;
  const dir=demoDataDirectory();
  mkdirSync(dir,{recursive:true,mode:0o700});
  database=new DatabaseSync(join(dir,"accounts.sqlite"));
  database.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA busy_timeout = 3000;
    CREATE TABLE IF NOT EXISTS accounts (
      email TEXT PRIMARY KEY, name TEXT NOT NULL, role TEXT NOT NULL,
      salt TEXT NOT NULL, password_hash TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY, email TEXT NOT NULL REFERENCES accounts(email),
      expires INTEGER NOT NULL
    );
  `);
  return database;
}

function digest(token:string){return createHash("sha256").update(token).digest("hex");}
async function passwordHash(password:string,salt:string){return (await derive(password,salt,64) as Buffer);}

export async function demoSignIn(input:{email:string;password:string;name?:string;role?:string},register:boolean){
  if(!await demoEnabled())throw new ProviderError("Demo accounts are available in the local preview.",403);
  if(process.env.VERCEL){
    const role=input.role ?? "farmer";
    if(!["farmer","buyer","logistics","admin"].includes(role))throw new ProviderError("Choose a demo role.",400);
    const account=createHmac("sha256",process.env.DEMO_SESSION_SECRET!)
      .update(JSON.stringify([input.email.toLowerCase(),input.password,role])).digest("hex");
    const id=[account.slice(0,8),account.slice(8,12),"4"+account.slice(13,16),"8"+account.slice(17,20),account.slice(20,32)].join("-");
    const payload=Buffer.from(JSON.stringify({id,name:input.name||"Demo visitor",role,expires:Date.now()+day*1000})).toString("base64url");
    const signature=createHmac("sha256",process.env.DEMO_SESSION_SECRET!).update(payload).digest("base64url");
    (await cookies()).set(cookieName,payload+"."+signature,{httpOnly:true,secure:true,sameSite:"strict",path:"/",maxAge:day});
    return {id,name:input.name||"Demo visitor",role:role as Role};
  }
  const email=input.email.toLowerCase();
  const db=store();
  if(register){
    if(!input.name||!input.role)throw new ProviderError("Enter a name and choose an account role.",400);
    const salt=randomBytes(16).toString("hex");
    const hash=await passwordHash(input.password,salt);
    const insert=db.prepare("INSERT INTO accounts VALUES (?, ?, ?, ?, ?) ON CONFLICT(email) DO NOTHING");
    if(!insert.run(email,input.name,input.role,salt,hash.toString("hex")).changes)throw new ProviderError("This demo email already exists. Log in or choose another address.",409);
  } else {
    const account=db.prepare("SELECT salt, password_hash FROM accounts WHERE email = ?").get(email) as {salt:string;password_hash:string}|undefined;
    const hash=await passwordHash(input.password,account?.salt ?? "missing-demo-account");
    if(!account||!timingSafeEqual(hash,Buffer.from(account.password_hash,"hex")))throw new ProviderError("Check your demo email and password.",401);
  }
  const token=randomBytes(32).toString("hex");
  const now=Math.floor(Date.now()/1000);
  db.prepare("DELETE FROM sessions WHERE expires <= ?").run(now);
  db.prepare("INSERT INTO sessions VALUES (?, ?, ?)").run(digest(token),email,now+day);
  (await cookies()).set(cookieName,token,{httpOnly:true,sameSite:"strict",path:"/",maxAge:day});
}

// Each quick demo gets its own temporary identity in the isolated demo database.
export async function startDemo(role:Role){
  return demoSignIn({
    email: `demo-${randomUUID()}@example.invalid`,
    password: randomBytes(32).toString("base64url"),
    name: demoNames[role],
    role,
  },true);
}

export async function demoAccount(){
  if(!await demoEnabled())return null;
  const token=(await cookies()).get(cookieName)?.value;
  if(!token)return null;
  if(process.env.VERCEL){
    try{
      const [payload,signature]=token.split(".");
      const expected=createHmac("sha256",process.env.DEMO_SESSION_SECRET!).update(payload).digest();
      const actual=Buffer.from(signature,"base64url");
      if(actual.length!==expected.length||!timingSafeEqual(actual,expected))return null;
      const value=JSON.parse(Buffer.from(payload,"base64url").toString());
      if(value.expires<Date.now()||!["farmer","buyer","logistics","admin"].includes(value.role))return null;
      return {id:String(value.id),name:String(value.name),role:value.role as Role};
    }catch{return null;}
  }
  const account=store().prepare("SELECT a.email, a.name, a.role FROM sessions s JOIN accounts a ON a.email=s.email WHERE s.token_hash=? AND s.expires>?")
    .get(digest(token),Math.floor(Date.now()/1000));
  if(!account)return null;
  const hash=digest(String(account.email));
  const id=[hash.slice(0,8),hash.slice(8,12),"4"+hash.slice(13,16),"8"+hash.slice(17,20),hash.slice(20,32)].join("-");
  return {id,name:String(account.name),role:String(account.role) as Role};
}

export async function demoSignOut(){
  if(!await demoEnabled())return false;
  const jar=await cookies();
  const token=jar.get(cookieName)?.value;
  if(!token)return false;
  if(!process.env.VERCEL)store().prepare("DELETE FROM sessions WHERE token_hash = ?").run(digest(token));
  jar.delete(cookieName);
  return true;
}
