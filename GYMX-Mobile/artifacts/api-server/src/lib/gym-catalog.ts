export const publishedClasses = [
  { classId: "strength-1", clubId: "westlands", availableSpots: 6 },
  { classId: "yoga-1", clubId: "kilimani", availableSpots: 12 },
  { classId: "hiit-1", clubId: "westlands", availableSpots: 3 },
  { classId: "reformer-1", clubId: "kilimani", availableSpots: 0 },
  { classId: "clinic-1", clubId: "kilimani", availableSpots: 4 },
] as const;

export function nextBillingLabel(): string {
  const nextBilling = new Date();
  nextBilling.setMonth(nextBilling.getMonth() + 1);
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(nextBilling);
}