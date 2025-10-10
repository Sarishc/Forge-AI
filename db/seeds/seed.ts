import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Create Acme tenant
  const tenant = await prisma.tenant.upsert({
    where: { slug: 'acme-corp' },
    update: {},
    create: {
      name: 'Acme Corporation',
      slug: 'acme-corp'
    }
  });

  console.log(`✅ Created tenant: ${tenant.name}`);

  // Create admin user
  const hashedPassword = await bcrypt.hash('forgeadmin', 10);
  const user = await prisma.user.upsert({
    where: { email: 'admin@acme.test' },
    update: {},
    create: {
      email: 'admin@acme.test',
      name: 'Admin User',
      role: 'Owner',
      tenantId: tenant.id,
      password: hashedPassword
    }
  });

  console.log(`✅ Created user: ${user.email}`);

  // Create sample project
  const project = await prisma.project.upsert({
    where: { id: 'demo-project' },
    update: {},
    create: {
      id: 'demo-project',
      name: 'Demo Project',
      description: 'Sample project for demonstration',
      tenantId: tenant.id
    }
  });

  console.log(`✅ Created project: ${project.name}`);

  // Create sample credentials
  const postgresCredential = await prisma.credential.upsert({
    where: { id: 'postgres-demo' },
    update: {},
    create: {
      id: 'postgres-demo',
      name: 'PostgreSQL Demo',
      type: 'POSTGRES',
      vaultRef: 'vault://postgres-demo',
      config: {
        host: 'postgres',
        port: 5432,
        database: 'forge_ai',
        schema: 'public'
      },
      tenantId: tenant.id,
      projectId: project.id
    }
  });

  const mysqlCredential = await prisma.credential.upsert({
    where: { id: 'mysql-demo' },
    update: {},
    create: {
      id: 'mysql-demo',
      name: 'MySQL Demo',
      type: 'MYSQL',
      vaultRef: 'vault://mysql-demo',
      config: {
        host: 'mysql',
        port: 3306,
        database: 'demo_db',
        schema: 'public'
      },
      tenantId: tenant.id,
      projectId: project.id
    }
  });

  const snowflakeCredential = await prisma.credential.upsert({
    where: { id: 'snowflake-demo' },
    update: {},
    create: {
      id: 'snowflake-demo',
      name: 'Snowflake Demo (Mock)',
      type: 'SNOWFLAKE',
      vaultRef: 'vault://snowflake-demo',
      config: {
        account: 'demo-account',
        warehouse: 'COMPUTE_WH',
        database: 'DEMO_DB',
        schema: 'PUBLIC'
      },
      tenantId: tenant.id,
      projectId: project.id
    }
  });

  console.log(`✅ Created credentials: PostgreSQL, MySQL, Snowflake`);

  // Create sample policies
  const safeModePolicy = await prisma.policy.upsert({
    where: { id: 'safe-mode-policy' },
    update: {},
    create: {
      id: 'safe-mode-policy',
      name: 'Safe Mode Policy',
      description: 'Default safe mode policy for high-risk operations',
      rules: {
        "rules": [
          {
            "action": "MIGRATION_EXPAND_CONTRACT",
            "resource": "*",
            "conditions": {},
            "requires_approval": true,
            "approvers": ["admin@acme.test"]
          },
          {
            "action": "BACKFILL_CHUNKED",
            "resource": "*",
            "conditions": {
              "estimated_rows": {"gt": 100000}
            },
            "requires_approval": true,
            "approvers": ["admin@acme.test"]
          }
        ]
      },
      tenantId: tenant.id
    }
  });

  console.log(`✅ Created policy: ${safeModePolicy.name}`);

  // Create sample quotas
  const concurrencyQuota = await prisma.quota.upsert({
    where: { 
      key_tenantId: {
        key: 'concurrency',
        tenantId: tenant.id
      }
    },
    update: {},
    create: {
      key: 'concurrency',
      limit: 5,
      window: 'hour',
      tenantId: tenant.id
    }
  });

  const tokenQuota = await prisma.quota.upsert({
    where: { 
      key_tenantId: {
        key: 'tokens_per_hour',
        tenantId: tenant.id
      }
    },
    update: {},
    create: {
      key: 'tokens_per_hour',
      limit: 10000,
      window: 'hour',
      tenantId: tenant.id
    }
  });

  console.log(`✅ Created quotas: concurrency, tokens_per_hour`);

  // Create sample notification settings
  const slackNotification = await prisma.notificationSetting.upsert({
    where: { id: 'slack-demo' },
    update: {},
    create: {
      id: 'slack-demo',
      channel: 'slack',
      target: '#forge-alerts',
      rules: {
        "events": [
          "job.failed",
          "approval.required",
          "anomaly.detected"
        ]
      },
      tenantId: tenant.id
    }
  });

  console.log(`✅ Created notification setting: Slack`);

  // Create sample memory items
  const schemaMemory = await prisma.memory.upsert({
    where: { id: 'schema-demo' },
    update: {},
    create: {
      id: 'schema-demo',
      kind: 'schema',
      content: 'Users table with columns: id, name, email, created_at',
      metadata: {
        "table": "users",
        "columns": ["id", "name", "email", "created_at"],
        "schema": "public"
      },
      tenantId: tenant.id,
      projectId: project.id
    }
  });

  console.log(`✅ Created memory item: schema`);

  console.log('🎉 Database seeding completed!');
  console.log('');
  console.log('📋 Demo Credentials:');
  console.log('  Email: admin@acme.test');
  console.log('  Password: forgeadmin');
  console.log('');
  console.log('🔗 Access URLs:');
  console.log('  Web UI: http://localhost:3000');
  console.log('  API Docs: http://localhost:8000/docs');
  console.log('  Temporal UI: http://localhost:8080');
  console.log('  Airflow UI: http://localhost:8081');
  console.log('  Marquez UI: http://localhost:3001');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
