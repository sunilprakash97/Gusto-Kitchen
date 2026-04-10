import { auth } from "@/auth";
import { isStaffSessionUser } from "@/lib/staff-access";
import { NextRequest, NextResponse } from "next/server";

function gatewayBase(): string {
  return (process.env.API_GATEWAY_BACKEND_URL ?? "http://127.0.0.1:8070").replace(/\/$/, "");
}

function staffIngressSecret(): string | null {
  const s = process.env.STAFF_INGRESS_SECRET?.trim();
  return s && s.length > 0 ? s : null;
}

export const dynamic = "force-dynamic";

async function proxyStaff(req: NextRequest, pathSegments: string[]): Promise<NextResponse> {
  const secret = staffIngressSecret();
  if (!secret) {
    return NextResponse.json(
      { error: "STAFF_INGRESS_SECRET is not set — staff API disabled (set to match GATEWAY_STAFF_INGRESS_SECRET)" },
      { status: 503 }
    );
  }

  const session = await auth();
  const email = session?.user?.email?.trim();
  if (!session?.user || !email || !isStaffSessionUser(session.user)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const relative = pathSegments.length === 0 ? "" : pathSegments.join("/");
  const u = new URL(req.url);
  u.searchParams.delete("email");

  const qs = u.searchParams.toString();
  const target = `${gatewayBase()}/api/staff/${relative}${qs ? `?${qs}` : ""}`;

  const headers = new Headers();
  headers.set("X-Staff-Ingress-Secret", secret);
  headers.set("X-Staff-Acting-Email", email);

  const method = req.method.toUpperCase();
  const init: RequestInit = {
    method,
    headers,
    cache: "no-store",
  };

  if (method !== "GET" && method !== "HEAD") {
    const ct = req.headers.get("content-type");
    if (ct) {
      headers.set("Content-Type", ct);
    }
    const buf = await req.arrayBuffer();
    if (buf.byteLength > 0) {
      init.body = buf;
    }
  }

  const upstream = await fetch(target, init);
  const outHeaders = new Headers();
  const passCt = upstream.headers.get("content-type");
  if (passCt) {
    outHeaders.set("Content-Type", passCt);
  }
  const body = await upstream.text();
  return new NextResponse(body, { status: upstream.status, headers: outHeaders });
}

export async function GET(req: NextRequest, ctx: { params: Promise<{ path?: string[] }> }) {
  const { path = [] } = await ctx.params;
  return proxyStaff(req, path);
}

export async function HEAD(req: NextRequest, ctx: { params: Promise<{ path?: string[] }> }) {
  const { path = [] } = await ctx.params;
  return proxyStaff(req, path);
}

export async function POST(req: NextRequest, ctx: { params: Promise<{ path?: string[] }> }) {
  const { path = [] } = await ctx.params;
  return proxyStaff(req, path);
}

export async function PUT(req: NextRequest, ctx: { params: Promise<{ path?: string[] }> }) {
  const { path = [] } = await ctx.params;
  return proxyStaff(req, path);
}

export async function PATCH(req: NextRequest, ctx: { params: Promise<{ path?: string[] }> }) {
  const { path = [] } = await ctx.params;
  return proxyStaff(req, path);
}

export async function DELETE(req: NextRequest, ctx: { params: Promise<{ path?: string[] }> }) {
  const { path = [] } = await ctx.params;
  return proxyStaff(req, path);
}
