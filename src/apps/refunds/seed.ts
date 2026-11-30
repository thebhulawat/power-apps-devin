import { db } from "@/platform/db";

const rows: [string, string, number, string][] = [
  ["Maya Patel", "maya.patel@example.test", 200, "Item arrived damaged"],
  ["Liam O'Brien", "liam.obrien@example.test", 900, "Charged twice for the same order"],
  ["Sofia Rossi", "sofia.rossi@example.test", 49.99, "Late delivery"],
  ["Noah Kim", "noah.kim@example.test", 1250, "Service not provided"],
  ["Emma Dubois", "emma.dubois@example.test", 500, "Wrong item shipped"],
  ["Lucas Silva", "lucas.silva@example.test", 500.01, "Subscription cancelled within trial"],
  ["Olivia Chen", "olivia.chen@example.test", 75.5, "Duplicate charge"],
  ["Ethan Müller", "ethan.muller@example.test", 3200, "Fraudulent transaction reported"],
  ["Ava Johnson", "ava.johnson@example.test", 320, "Product not as described"],
  ["Mateo García", "mateo.garcia@example.test", 15, "Shipping fee refund"],
  ["Zoe Nakamura", "zoe.nakamura@example.test", 640, "Order cancelled before dispatch"],
  ["Arjun Mehta", "arjun.mehta@example.test", 129.99, "Item arrived damaged"],
  ["Hannah Schmidt", "hannah.schmidt@example.test", 2100, "Billing error on annual plan"],
  ["Diego Fernández", "diego.fernandez@example.test", 410, "Late delivery"],
  ["Chloe Martin", "chloe.martin@example.test", 780, "Wrong item shipped"],
];

export async function seedRefunds() {
  await db.refund.deleteMany();
  const base = new Date("2026-11-01T12:00:00Z").getTime();
  for (let i = 0; i < rows.length; i++) {
    const [customerName, customerEmail, amount, reason] = rows[i];
    await db.refund.create({
      data: {
        id: `RF-${1001 + i}`,
        customerName,
        customerEmail,
        orderId: `ORD-${58200 + i * 37}`,
        purchaseDate: new Date(base - (i + 3) * 86400000 * 2),
        amountCents: Math.round(amount * 100),
        reason,
        createdAt: new Date(base + (rows.length - i) * 3600000),
      },
    });
  }
}
