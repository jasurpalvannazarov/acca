import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { config, proxy } from "@/proxy";

describe("proxy", () => {
  it("sends a signed-out visitor to /sign-in", () => {
    const response = proxy(new NextRequest("http://localhost:3000/dashboard"));
    expect(response.headers.get("location")).toBe("http://localhost:3000/sign-in");
  });

  it("lets a request with a session cookie through", () => {
    const request = new NextRequest("http://localhost:3000/dashboard", {
      headers: { cookie: "better-auth.session_token=abc.def" },
    });
    expect(proxy(request).headers.get("location")).toBeNull();
  });

  it("guards every app route", () => {
    expect(config.matcher).toEqual(["/dashboard/:path*", "/courses/:path*", "/mock-exams/:path*"]);
  });
});
