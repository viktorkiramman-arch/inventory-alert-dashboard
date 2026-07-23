import "dotenv/config";
import { hash } from "bcryptjs";
import { prisma } from "../src/server/db";

const demoEmail = (process.env.DEMO_EMAIL ?? "owner@stocksignal.demo").trim().toLowerCase();
const demoPassword = process.env.DEMO_PASSWORD ?? "demo-password";

async function main() {
  const passwordHash = await hash(demoPassword, 12);
  const business = await prisma.business.upsert({ where: { slug: "northstar-supply" }, update: {}, create: { name: "Northstar Supply", slug: "northstar-supply", timezone: "Asia/Manila", defaultThreshold: 5 } });
  const user = await prisma.user.upsert({
    where: { email: demoEmail },
    update: { passwordHash },
    create: { email: demoEmail, name: "Maya Santos", passwordHash }
  });
  await prisma.businessMember.upsert({ where: { userId_businessId: { userId: user.id, businessId: business.id } }, update: { role: "OWNER" }, create: { userId: user.id, businessId: business.id, role: "OWNER" } });

  const units = await Promise.all([
    ["Piece", "pc", 0], ["Box", "box", 0], ["Pack", "pack", 0], ["Kilogram", "kg", 3], ["Liter", "L", 3]
  ].map(async ([name, symbol, decimalPlaces]) => prisma.unitOfMeasure.upsert({ where: { businessId_symbol: { businessId: business.id, symbol: String(symbol) } }, update: {}, create: { businessId: business.id, name: String(name), symbol: String(symbol), decimalPlaces: Number(decimalPlaces) } })));

  const beverages = await prisma.productCategory.upsert({ where: { businessId_slug: { businessId: business.id, slug: "beverages" } }, update: {}, create: { businessId: business.id, name: "Beverages", slug: "beverages", description: "Coffee, tea, and bottled drinks" } });
  const packaging = await prisma.productCategory.upsert({ where: { businessId_slug: { businessId: business.id, slug: "packaging" } }, update: {}, create: { businessId: business.id, name: "Packaging", slug: "packaging", description: "Cups, boxes, and labels" } });

  const productSeeds = [
    { name: "Coffee Beans - House Blend", sku: "BEV-COF-001", categoryId: beverages.id, unitId: units[3].id, stock: 18.5, threshold: 6 },
    { name: "Oat Milk 1L", sku: "BEV-OAT-012", categoryId: beverages.id, unitId: units[0].id, stock: 5, threshold: 8 },
    { name: "12 oz Paper Cups", sku: "PKG-CUP-012", categoryId: packaging.id, unitId: units[1].id, stock: 2, threshold: 4 },
    { name: "12 oz Cup Lids", sku: "PKG-LID-012", categoryId: packaging.id, unitId: units[1].id, stock: 0, threshold: 3 }
  ];

  for (const item of productSeeds) {
    const product = await prisma.product.upsert({
      where: { businessId_normalizedSku: { businessId: business.id, normalizedSku: item.sku } },
      update: {},
      create: { businessId: business.id, name: item.name, sku: item.sku, normalizedSku: item.sku, categoryId: item.categoryId, unitId: item.unitId, currentStock: item.stock, reorderThreshold: item.threshold }
    });
    const exists = await prisma.inventoryMovement.count({ where: { businessId: business.id, productId: product.id } });
    if (!exists && item.stock > 0) {
      await prisma.inventoryMovement.create({ data: { businessId: business.id, productId: product.id, actorUserId: user.id, type: "INITIAL_STOCK", quantityDelta: item.stock, balanceAfter: item.stock, reason: "Seeded initial stock" } });
    }

    if (item.stock <= item.threshold) {
      const activeAlert = await prisma.inventoryAlert.findFirst({
        where: { businessId: business.id, productId: product.id, status: { in: ["OPEN", "ACKNOWLEDGED"] } }
      });
      const severity = item.stock <= 0 ? "CRITICAL" : item.stock <= item.threshold / 2 ? "HIGH" : "LOW";
      if (activeAlert) {
        await prisma.inventoryAlert.update({ where: { id: activeAlert.id }, data: { severity, stockValue: item.stock, thresholdValue: item.threshold } });
      } else {
        await prisma.inventoryAlert.create({ data: { businessId: business.id, productId: product.id, severity, stockValue: item.stock, thresholdValue: item.threshold } });
      }
    }
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
