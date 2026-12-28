export const dynamic = "force-dynamic";

import NextAuth from "next-auth";
import { NextRequest } from "next/server";
import { getAuthOptions } from "@/lib/auth";

type RouteContext = { params: { nextauth: string[] } };

async function handler(request: NextRequest, context: RouteContext) {
  return NextAuth(await getAuthOptions())(request, context);
}

export { handler as GET, handler as POST };
