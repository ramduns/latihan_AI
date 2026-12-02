import { Pool, PoolClient } from 'pg';
import type { DbClient, DbPool, DbQueryResult, QueryResultRow } from '../types/index.js';

export function createPgPool(connectionString: string): DbPool {
  const pool = new Pool({ connectionString });

  return {
    async query<T = QueryResultRow>(
      text: string,
      params?: unknown[],
    ): Promise<DbQueryResult<T>> {
      const res = await pool.query(text, params);
      return { rows: res.rows as T[], rowCount: res.rowCount };
    },

    async withTransaction<T>(fn: (client: DbClient) => Promise<T>): Promise<T> {
      const client: PoolClient = await pool.connect();
      try {
        await client.query('BEGIN');
        const wrapped: DbClient = {
          query: async <R = QueryResultRow>(
            text: string,
            params?: unknown[],
          ) => {
            const res = await client.query(text, params);
            return { rows: res.rows as R[], rowCount: res.rowCount };
          },
        };
        const result = await fn(wrapped);
        await client.query('COMMIT');
        return result;
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    },

    async close(): Promise<void> {
      await pool.end();
    },
  };
}
