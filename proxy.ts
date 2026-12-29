import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { timingSafeEqual } from "crypto";

function safeEqual(a: string, b: string) {
  const aBuffer = Buffer.from(a, "utf8");
  const bBuffer = Buffer.from(b, "utf8");
  if (aBuffer.length !== bBuffer.length) return false;
  return timingSafeEqual(aBuffer, bBuffer);
}

export function proxy(request: NextRequest) {
  const expectedPassword = process.env.STAFF_PASSWORD;
  //console.log("Expected Password:", expectedPassword); // Debugging line
  const authHeader = request.headers.get("authorization");

  if (expectedPassword && authHeader?.startsWith("Basic ")) {
    let username = "";
    let password = "";

    try {
      const decoded = Buffer.from(authHeader.slice(6), "base64").toString(
        "utf8"
      );
      const separator = decoded.indexOf(":");
      if (separator !== -1) {
        username = decoded.slice(0, separator);
        password = decoded.slice(separator + 1);
      }
    } catch {
      username = "";
      password = "";
    }

    if (username === "staff" && safeEqual(password, expectedPassword)) {
      return NextResponse.next();
    }
  }

  return new NextResponse("Authentication required", {
    status: 401,
    headers: {
      "WWW-Authenticate": 'Basic realm="Support Desk", charset="UTF-8"',
      "Cache-Control": "no-store",
    },
  });
}

export const config = {
  matcher: ["/((?!_next/|favicon.ico).*)"],
};
