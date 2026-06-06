export function getTodayString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export function getSelectedDate(date: string | undefined, today: string) {
  return date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : today;
}

export function getMonthDates(date: string) {
  const [year, month] = date.split("-").map(Number);
  const first = new Date(year, month - 1, 1);
  const start = new Date(first);
  start.setDate(first.getDate() - first.getDay());

  return Array.from({ length: 42 }, (_, index) => {
    const current = new Date(start);
    current.setDate(start.getDate() + index);
    const value = `${current.getFullYear()}-${String(current.getMonth() + 1).padStart(2, "0")}-${String(current.getDate()).padStart(2, "0")}`;

    return {
      value,
      day: current.getDate(),
      inMonth: current.getMonth() === month - 1
    };
  });
}
