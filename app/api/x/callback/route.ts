import {NextRequest,NextResponse} from "next/server";
import {cookies} from "next/headers";
import crypto from "node:crypto";
import {saveConnection} from "@/lib/session";
export const runtime="nodejs";
export async function GET(req:NextRequest){
  const code=req.nextUrl.searchParams.get("code");
  const state=req.nextUrl.searchParams.get("state");
  const err=req.nextUrl.searchParams.get("error");
  const c=await cookies();
  const saved=c.get("x_oauth_state")?.value;
  const verifier=c.get("x_oauth_verifier")?.value;
  const clear=()=>{c.delete("x_oauth_state");c.delete("x_oauth_verifier");};
  const fail=(reason:string)=>{
    console.error("[Nexa X Cleaner] OAuth callback failed:",reason);
    clear();
    const url=new URL("/",req.url);
    url.searchParams.set("auth","failed");
    url.searchParams.set("reason",reason.slice(0,240));
    return NextResponse.redirect(url);
  };
  if(err)return fail("X authorization returned: "+err);
  if(!code||!state||!saved||state!==saved||!verifier)return fail("OAuth state, code, or PKCE verifier is missing or did not match. Start Connect X again in the same browser.");
  try{
    const id=process.env.X_CLIENT_ID;
    const secret=process.env.X_CLIENT_SECRET;
    const redirect=process.env.X_REDIRECT_URI;
    if(!id||!redirect||!process.env.APP_SESSION_SECRET)throw new Error("Missing X_CLIENT_ID, X_REDIRECT_URI, or APP_SESSION_SECRET environment variable.");
    const body=new URLSearchParams({grant_type:"authorization_code",code,redirect_uri:redirect,code_verifier:verifier,client_id:id});
    const basic=secret?"Basic "+Buffer.from(id+":"+secret).toString("base64"):undefined;
    const tr=await fetch("https://api.x.com/2/oauth2/token",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded",...(basic?{Authorization:basic}:{})},body,cache:"no-store"});
    const tokens=await tr.json();
    if(!tr.ok)throw new Error("X token exchange failed ("+tr.status+"): "+(tokens.error_description||tokens.error||"No error details returned."));
    const mr=await fetch("https://api.x.com/2/users/me?user.fields=name,username",{headers:{Authorization:"Bearer "+tokens.access_token},cache:"no-store"});
    const me=await mr.json();
    if(!mr.ok||!me.data?.id)throw new Error("X account lookup failed ("+mr.status+"): "+(me.detail||me.title||"Could not read connected X account."));
    if(!process.env.OWNER_X_USER_ID)throw new Error("OWNER_X_USER_ID is not configured in this Vercel deployment.");
    if(me.data.id!==process.env.OWNER_X_USER_ID)throw new Error("Connected X account ID does not match OWNER_X_USER_ID. Check that you entered the numeric ID for the same X account.");
    await saveConnection({tokens:{...tokens,expires_at:Date.now()+Number(tokens.expires_in||7200)*1000},user:me.data});
    const issued=Date.now().toString();
    const sig=crypto.createHmac("sha256",process.env.APP_SESSION_SECRET).update(issued).digest("hex");
    c.set("nexa_owner",issued+"."+sig,{httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"lax",maxAge:2592000,path:"/"});
    clear();
    return NextResponse.redirect(new URL("/",req.url));
  }catch(e){
    const detail=e&&typeof e==="object"&&"message" in e?String((e as {message:unknown}).message):String(e);\n    console.error("[Nexa X Cleaner] OAuth callback exception:",e);\n    const message=detail&&detail!=="[object Object]"?detail:"Unexpected callback error (non-standard error object).";
    return fail(message);
  }
}