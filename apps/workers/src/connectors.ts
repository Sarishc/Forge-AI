/**
 * Data connector implementations
 */

import { Client as PgClient } from 'pg';
import mysql from 'mysql2/promise';
import { MongoClient } from 'mongodb';
import { logger } from './logger';

export async function executePostgres(config: any): Promise<{ success: boolean; rows?: number }> {
  logger.info('Executing Postgres connector');
  
  const client = new PgClient(config.connection);
  await client.connect();
  
  try {
    const result = await client.query(config.query);
    return { success: true, rows: result.rowCount || 0 };
  } finally {
    await client.end();
  }
}

export async function executeMysql(config: any): Promise<{ success: boolean; rows?: number }> {
  logger.info('Executing MySQL connector');
  
  const connection = await mysql.createConnection(config.connection);
  
  try {
    const [results] = await connection.execute(config.query);
    return { success: true, rows: Array.isArray(results) ? results.length : 0 };
  } finally {
    await connection.end();
  }
}

export async function executeMongodb(config: any): Promise<{ success: boolean; docs?: number }> {
  logger.info('Executing MongoDB connector');
  
  const client = new MongoClient(config.connection.uri);
  await client.connect();
  
  try {
    const db = client.db(config.database);
    const collection = db.collection(config.collection);
    
    if (config.operation === 'find') {
      const docs = await collection.find(config.query || {}).toArray();
      return { success: true, docs: docs.length };
    } else if (config.operation === 'insert') {
      const result = await collection.insertMany(config.documents);
      return { success: true, docs: result.insertedCount };
    }
    
    return { success: true };
  } finally {
    await client.close();
  }
}

