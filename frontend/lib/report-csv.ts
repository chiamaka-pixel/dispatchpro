import type { ReportSummary } from "./reports-api";

type Cell = string | number | null;

// A cell that starts with = + - or @ could run as a formula in Excel. A
// leading quote makes it plain text. Cells with commas or quotes are wrapped.
function cell(value: Cell): string {
  let text = value === null ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function row(values: Cell[]): string {
  return values.map(cell).join(",");
}

export function reportToCsv(report: ReportSummary): string {
  const lines: string[] = [
    row(["DispatchPro report"]),
    row(["From", report.date_from]),
    row(["To", report.date_to]),
    "",
    row(["Summary", "Value"]),
    row(["Total jobs", report.total_jobs]),
    row(["Delivery rate (%)", report.delivery_rate]),
    row(["Delivered distance (km)", report.delivered_distance_km]),
    row(["Fees from delivered jobs (NGN)", report.delivered_fees]),
    row(["Delivered jobs without a fee", report.delivered_without_fee]),
    "",
    row(["Status", "Jobs"]),
    ...report.by_status.map((item) => row([item.label, item.count])),
    "",
    row(["Driver", "Jobs", "Delivered", "Failed"]),
    ...report.by_driver.map((item) =>
      row([item.driver_name, item.total, item.delivered, item.failed]),
    ),
    "",
    row(["Failure reason", "Count"]),
    ...report.failure_reasons.map((item) => row([item.label, item.count])),
  ];
  return lines.join("\r\n") + "\r\n";
}

export function downloadCsv(filename: string, csv: string): void {
  // The first character tells Excel the file is UTF-8, so names stay readable.
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}