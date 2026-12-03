export const money = (cents: number, currency = "USD") =>
  new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: cents % 100 === 0 ? 0 : 2 }).format(cents / 100);

export const toCents = (v: FormDataEntryValue | null) => Math.round(parseFloat(String(v ?? "0") || "0") * 100);

export const fmtDate = (d: Date | null | undefined) =>
  d ? new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "—";

export const fmtDateTime = (d: Date) =>
  new Date(d).toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

export const isoDay = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);

export const PRODUCT_TYPES: Record<string, string> = {
  MEMBERSHIP: "Membership", SESSION_PACK: "Session pack", PACKAGE: "Package", DROP_IN: "Drop-in",
};
export const BILLING: Record<string, string> = { ONE_TIME: "One-time", MONTHLY: "Monthly", ANNUAL: "Annual" };
export const ROLES: Record<string, string> = { OWNER: "Owner", MANAGER: "Manager", TRAINER: "Trainer", FRONT_DESK: "Front desk" };
export const PAY_TYPES: Record<string, string> = { HOURLY: "Hourly", PER_SESSION: "Per session", SALARY: "Salary (yearly)", NONE: "Unpaid / owner" };

export const str = (v: FormDataEntryValue | null) => {
  const s = String(v ?? "").trim();
  return s.length ? s : null;
};
