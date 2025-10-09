import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting seed...');

  // Create demo tenant
  const tenant = await prisma.tenant.upsert({
    where: { slug: 'acme' },
    update: {},
    create: {
      id: 'tenant_acme',
      name: 'Acme Corporation',
      slug: 'acme',
      plan: 'pro',
    },
  });

  console.log(`✅ Created tenant: ${tenant.name}`);

  // Create demo user
  const passwordHash = await bcrypt.hash('forgeadmin', 12);
  const user = await prisma.user.upsert({
    where: { 
      tenantId_email: {
        tenantId: tenant.id,
        email: 'admin@acme.test'
      }
    },
    update: {},
    create: {
      id: 'user_admin',
      tenantId: tenant.id,
      email: 'admin@acme.test',
      name: 'Admin User',
      role: 'OWNER',
      passwordHash,
    },
  });

  console.log(`✅ Created user: ${user.email}`);

  // Create demo projects
  const devProject = await prisma.project.upsert({
    where: {
      tenantId_name: {
        tenantId: tenant.id,
        name: 'Development'
      }
    },
    update: {},
    create: {
      id: 'project_dev',
      tenantId: tenant.id,
      name: 'Development',
      env: 'DEV',
    },
  });

  const stagingProject = await prisma.project.upsert({
    where: {
      tenantId_name: {
        tenantId: tenant.id,
        name: 'Staging'
      }
    },
    update: {},
    create: {
      id: 'project_staging',
      tenantId: tenant.id,
      name: 'Staging',
      env: 'STAGING',
    },
  });

  console.log(`✅ Created projects: ${devProject.name}, ${stagingProject.name}`);

  // Create demo credentials
  const postgresCred = await prisma.credential.upsert({
    where: {
      tenantId_name: {
        tenantId: tenant.id,
        name: 'PostgreSQL Demo'
      }
    },
    update: {},
    create: {
      id: 'cred_postgres',
      tenantId: tenant.id,
      type: 'POSTGRES',
      name: 'PostgreSQL Demo',
      vaultRef: 'vault://postgres-demo-creds',
      scopes: ['read', 'write', 'schema', 'migration'],
      createdBy: user.id,
    },
  });

  const mysqlCred = await prisma.credential.upsert({
    where: {
      tenantId_name: {
        tenantId: tenant.id,
        name: 'MySQL Demo'
      }
    },
    update: {},
    create: {
      id: 'cred_mysql',
      tenantId: tenant.id,
      type: 'MYSQL',
      name: 'MySQL Demo',
      vaultRef: 'vault://mysql-demo-creds',
      scopes: ['read', 'write', 'schema', 'migration'],
      createdBy: user.id,
    },
  });

  const mongoCred = await prisma.credential.upsert({
    where: {
      tenantId_name: {
        tenantId: tenant.id,
        name: 'MongoDB Demo'
      }
    },
    update: {},
    create: {
      id: 'cred_mongo',
      tenantId: tenant.id,
      type: 'MONGO',
      name: 'MongoDB Demo',
      vaultRef: 'vault://mongo-demo-creds',
      scopes: ['read', 'write', 'schema'],
      createdBy: user.id,
    },
  });

  console.log(`✅ Created credentials: PostgreSQL, MySQL, MongoDB`);

  // Create connector configurations
  await prisma.connectorConfig.upsert({
    where: { id: 'conn_postgres' },
    update: {},
    create: {
      id: 'conn_postgres',
      projectId: devProject.id,
      credentialId: postgresCred.id,
      kind: 'source',
      configJson: {
        host: 'postgres',
        port: 5432,
        database: 'forge',
        schema: 'public'
      },
    },
  });

  await prisma.connectorConfig.upsert({
    where: { id: 'conn_mysql' },
    update: {},
    create: {
      id: 'conn_mysql',
      projectId: devProject.id,
      credentialId: mysqlCred.id,
      kind: 'destination',
      configJson: {
        host: 'mysql',
        port: 3306,
        database: 'forge_demo'
      },
    },
  });

  console.log(`✅ Created connector configurations`);

  // Create default policies
  await prisma.policy.upsert({
    where: {
      tenantId_key: {
        tenantId: tenant.id,
        key: 'safeMode'
      }
    },
    update: {},
    create: {
      id: 'policy_safe_mode',
      tenantId: tenant.id,
      key: 'safeMode',
      valueJson: {
        ddl: 'require',
        terminal: 'forbid',
        backfillRowThreshold: 100000,
        externalConnections: 'require'
      },
    },
  });

  console.log(`✅ Created default policies`);

  // Create sample jobs
  const sampleJob = await prisma.job.upsert({
    where: { id: 'job_sample' },
    update: {},
    create: {
      id: 'job_sample',
      projectId: devProject.id,
      type: 'MIGRATION',
      title: 'Add email index to users table',
      prompt: 'Add a unique index on the email column of the users table and backfill any null values',
      createdBy: user.id,
      status: 'COMPLETED',
    },
  });

  console.log(`✅ Created sample job: ${sampleJob.title}`);

  console.log('🎉 Seed completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
