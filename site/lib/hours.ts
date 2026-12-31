// Opening hours in the shop's own time zone, wherever the visitor is.
export type DayKey = "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun";
export type WeekHours = Record<DayKey, [string, string][]>;

const ORDER: DayKey[] = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
const toMinutes = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
};

// Making one of these is slow on a phone, so each time zone gets one and keeps it.
const clocks = new Map<string, Intl.DateTimeFormat>();
function clock(timeZone: string) {
  let c = clocks.get(timeZone);
  if (!c) {
    c = new Intl.DateTimeFormat("en-GB", {
      timeZone,
      weekday: "short",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    });
    clocks.set(timeZone, c);
  }
  return c;
}

export function shopNow(timeZone: string, now = new Date()) {
  const parts = Object.fromEntries(
    clock(timeZone)
      .formatToParts(now)
      .map((p) => [p.type, p.value]),
  );
  return {
    day: parts.weekday.toLowerCase().slice(0, 3) as DayKey,
    minutes: Number(parts.hour) * 60 + Number(parts.minute),
    isoDate: `${parts.year}-${parts.month}-${parts.day}`,
  };
}

export type OpenState =
  | { open: true; closesAt: string }
  | { open: false; nextDay: DayKey; opensAt: string; inDays: number }
  | { open: false; nextDay: null };

export function openState(hours: WeekHours, timeZone: string, now = new Date()): OpenState {
  const { day, minutes } = shopNow(timeZone, now);
  const start = ORDER.indexOf(day);
  for (const [from, to] of hours[day]) {
    if (minutes >= toMinutes(from) && minutes < toMinutes(to)) return { open: true, closesAt: to };
  }
  for (let i = 0; i <= 7; i++) {
    const d = ORDER[(start + i) % 7];
    const slot = hours[d].find(([from]) => i > 0 || toMinutes(from) > minutes);
    if (slot) return { open: false, nextDay: d, opensAt: slot[0], inDays: i };
  }
  return { open: false, nextDay: null };
}

// The next days a customer can pick, starting tomorrow. Closed days are skipped.
export function nextOpenDays(hours: WeekHours, timeZone: string, count = 6, now = new Date()) {
  const { isoDate } = shopNow(timeZone, now);
  const out: { isoDate: string; day: DayKey }[] = [];
  const cursor = new Date(`${isoDate}T12:00:00Z`);
  for (let i = 0; i < 30 && out.length < count; i++) {
    cursor.setUTCDate(cursor.getUTCDate() + 1);
    const day = ORDER[(cursor.getUTCDay() + 6) % 7];
    if (hours[day].length) out.push({ isoDate: cursor.toISOString().slice(0, 10), day });
  }
  return out;
}
