import { describe, it, expect, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { sniff } from "../src/lib/storage";
describe("dosya türü doğrulama", () => {
  it("içeriğe göre tanır, uzantıya güvenmez", () => {
    expect(sniff(Buffer.from("%PDF-1.7 ..."))?.mime).toBe("application/pdf");
    expect(sniff(Buffer.from([0xff, 0xd8, 0xff, 0xe0]))?.kind).toBe("IMAGE");
    expect(sniff(Buffer.from("<script>alert(1)</script>"))).toBeNull();
    expect(sniff(Buffer.from("MZ\x90\x00 exe")) ).toBeNull();
  });
});
