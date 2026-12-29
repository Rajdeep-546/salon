export function buildAppointmentIcs(params: {
  bookingCode: string;
  title: string;
  description: string;
  location: string;
  dateStr: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
}): string {
  const padDate = (d: string, t: string) => {
    // Convert Asia/Kolkata (UTC+5:30) to UTC for universal calendar import
    const [y, m, day] = d.split("-").map(Number);
    const [hh, mm] = t.split(":").map(Number);
    const utcMs = Date.UTC(y, m - 1, day, hh - 5, mm - 30, 0);
    const u = new Date(utcMs);
    const fmt = (n: number) => String(n).padStart(2, "0");
    return `${u.getUTCFullYear()}${fmt(u.getUTCMonth() + 1)}${fmt(u.getUTCDate())}T${fmt(u.getUTCHours())}${fmt(u.getUTCMinutes())}00Z`;
  };

  const dtStart = padDate(params.dateStr, params.startTime);
  const dtEnd = padDate(params.dateStr, params.endTime);
  const dtStamp = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//MAISON STUDIO//Smart Booking PWA//EN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${params.bookingCode}@maisonstudio.in`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `SUMMARY:${params.title.replace(/\n/g, " ")}`,
    `DESCRIPTION:${params.description.replace(/\n/g, "\\n")}`,
    `LOCATION:${params.location.replace(/\n/g, ", ")}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}
