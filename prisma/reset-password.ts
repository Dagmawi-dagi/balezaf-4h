import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { buildDatabaseUrl } from '../server/utils/database-url'

const prisma = new PrismaClient({ datasourceUrl: buildDatabaseUrl() })

async function main() {
  const [emailArg, passwordArg] = process.argv.slice(2)

  if (!emailArg || !passwordArg) {
    console.error('Usage: npm run admin:reset-password -- <email> <new-password>')
    process.exit(1)
  }

  if (passwordArg.length < 12) {
    console.error('The new password must be at least 12 characters long.')
    process.exit(1)
  }

  const email = emailArg.trim().toLowerCase()
  const user = await prisma.user.findUnique({ where: { email } })

  if (!user) {
    console.error(`No user found with email: ${email}`)
    process.exit(1)
  }

  const passwordHash = await bcrypt.hash(passwordArg, 12)
  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash },
  })

  console.log(`Password updated for ${email}.`)
}

main()
  .catch((error) => {
    console.error('Could not reset the password:', error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
