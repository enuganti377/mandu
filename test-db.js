const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

async function testDatabase() {
  try {
    const count = await prisma.store.count();
    console.log("DATABASE CONNECTED!");
    console.log("Total stores:", count);
  } catch (error) {
    console.log("DATABASE ERROR:", error.message);
  } finally {
    await prisma.$disconnect();
  }
}

testDatabase();