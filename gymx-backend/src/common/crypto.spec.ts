import { hashPassword, slugify, verifyPassword } from "./crypto";

describe("crypto", () => {
  it("hashes and verifies passwords", () => {
    const stored = hashPassword("passwordhere");
    expect(verifyPassword("passwordhere", stored)).toBe(true);
    expect(verifyPassword("wrong", stored)).toBe(false);
  });

  it("slugifies facility names", () => {
    expect(slugify("GYMX Westlands")).toBe("gymx-westlands");
  });
});
