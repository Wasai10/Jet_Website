const prisma = require("../configs/db");

const findAll = async () => {
  return await prisma.subscriber.findMany({
    orderBy: { createdAt: "desc" },
  });
};

const findByEmail = async (email) => {
  return await prisma.subscriber.findUnique({
    where: { email },
  });
};

const create = async (email) => {
  return await prisma.subscriber.create({
    data: { email },
  });
};

module.exports = { findAll, findByEmail, create };
