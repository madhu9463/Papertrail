import { PrismaClient } from '@prisma/client'
import { databaseUrl } from './source'

export const db = new PrismaClient({ datasourceUrl: databaseUrl })
