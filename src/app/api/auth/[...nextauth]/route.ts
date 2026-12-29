export const dynamic = "force-dynamic";

import NextAuth from "next-auth";
import { NextRequest } from "next/server";
import { getAuthOptions } from "@/lib/auth";

type RouteContext = { params: Promise<{ nextauth: string[] }> };

async function handler(request: NextRequest, context: RouteContext) {
  const params = await context.params;
  return NextAuth(await getAuthOptions())(request, { params });
}

export { handler as GET, handler as POST };
