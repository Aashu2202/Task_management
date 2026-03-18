import prisma from './src/config/prisma.js';
import bcrypt from 'bcrypt';

async function main() {
  const email = 'admin@gmail.com';
  const password = 'a1234';
  const firstName = 'aashish';
  const lastName = 'yadav';

  const existingUser = await prisma.user.findUnique({
    where: { Work_Email: email },
  });

  if (existingUser) {
    console.log('User already exists');
    return;
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  const user = await prisma.user.create({
    data: {
      Work_Email: email,
      Password: hashedPassword,
      First_Name: firstName,
      Last_Name: lastName,
      Role: 'Admin',
      Theme: 'light',
    },
  });

  console.log('User created:', user);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
