import { test, expect } from "@playwright/test";
import { checkRequest, estimate, settle, fullDays, type HireBooking } from "../src/lib/hire";
import { categoryOf, memberTierOf, tierAllows } from "../src/lib/categories";

const today = "2026-12-01";
const ok = { start: "2026-12-10", end: "2026-12-12", mode: "collect", name: "Ann", email: "a@b.co", phone: "07700900123", address: "" } as { start: string; end: string; mode: "collect" | "deliver"; name: string; email: string; phone: string; address: string };
const held: HireBooking = { id: "x", name: "", email: "", phone: "", start: "2026-12-10", end: "2026-12-11", mode: "collect", address: "", notes: "", status: "requested", createdAt: "" };

test("hire request rules", () => {
  expect(checkRequest(ok, today, [])).toBeNull();
  expect(checkRequest({ ...ok, start: "2026-12-02", end: "2026-12-02" }, today, [])).toMatch(/notice/);
  expect(checkRequest({ ...ok, end: "2026-12-30" }, today, [])).toMatch(/longest/);
  expect(checkRequest(ok, today, [held])).toMatch(/already booked/);
  expect(checkRequest(ok, today, [{ ...held, status: "declined" }])).toBeNull();
  expect(checkRequest({ ...ok, mode: "deliver" }, today, [])).toMatch(/address/);
  expect(fullDays([held])).toEqual(["2026-12-10", "2026-12-11"]);
});

test("prices never guessed", () => {
  const cfg = { pricePerDay: null, deposit: null, deliveryFee: null, pricePerPint: null };
  expect(estimate(ok, cfg).total).toBeNull();
  expect(settle(ok, 10, cfg).due).toBeNull();
  const full = { pricePerDay: 20, deposit: 50, deliveryFee: 10, pricePerPint: 3 };
  expect(settle({ ...ok, mode: "deliver" }, 40, full).due).toBe(140); // 60 + 10 + 120 - 50
});

test("art, merch and member tags", () => {
  expect(categoryOf("Artwork")).toBe("art");
  expect(categoryOf("Merchandise")).toBe("merch");
  expect(memberTierOf(["members:legend", "members:regular"])).toBe("regular");
  expect(tierAllows("regular", "legend")).toBe(false);
});

import { clean } from "../src/lib/settings-store";
test("saved settings are cleaned: bad prices become unset, only https links kept", () => {
  const s = clean({ hire: { pricePerDay: -5, deposit: "50", pricePerPint: 3.456, deliveryFee: 15 }, sponsors: [{ name: " Club ", url: "http://x.co" }, { name: "" }, { name: "Ok", url: "https://ok.co" }] });
  expect(s.hire).toMatchObject({ pricePerDay: null, deposit: null, pricePerPint: 3.46, deliveryFee: 15 });
  expect(s.sponsors.map((x) => [x.name, x.url])).toEqual([["Club", undefined], ["Ok", "https://ok.co"]]);
});

import { hashPassword } from "../src/lib/auth";
test("password hashes are salted and repeatable for the same salt", () => {
  const a = hashPassword("a long password");
  expect(hashPassword("a long password", a.salt).hash).toBe(a.hash);
  expect(hashPassword("another long one", a.salt).hash).not.toBe(a.hash);
});
