/** Always UTC, so the server and the browser render the same text. */
const format = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "UTC",
});
const formatShort = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

export const formatDate = (iso: string) => format.format(new Date(iso));
export const formatDay = (iso: string) => formatShort.format(new Date(iso));
