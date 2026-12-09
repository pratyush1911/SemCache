import { pool } from "./db.js";

// Get all namespaces
export async function getNamespaces() {
    const result = await pool.query(
        `SELECT name, created_at
         FROM namespaces
         ORDER BY created_at DESC`
    );

    return result.rows;
}


// Create a namespace
export async function createNamespace(namespace) {
    const result = await pool.query(
        `INSERT INTO namespaces (name)
         VALUES ($1)
         RETURNING name, created_at`,
        [namespace]
    );

    return result.rows[0];
}

// Delete a namespace and its associated data
export async function deleteNamespace(namespace) {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        // Delete cached entries
        await client.query(
            `DELETE FROM cache_entries WHERE namespace = $1`,
            [namespace]
        );

        // Delete analytics history
        await client.query(
            `DELETE FROM cache_logs WHERE namespace = $1`,
            [namespace]
        );

        // Delete namespace
        const result = await client.query(
            `DELETE FROM namespaces
             WHERE name = $1
             RETURNING name`,
            [namespace]
        );

        await client.query("COMMIT");

        return result.rows.length > 0;

    } catch (error) {
        await client.query("ROLLBACK");
        throw error;

    } finally {
        client.release();
    }
}


// Get cached entries
export async function getCacheEntries(namespace) {
    const result = await pool.query(
        `SELECT
            id,
            namespace,
            question,
            answer,
            embedding_model,
            created_at,
            expires_at
         FROM cache_entries
         WHERE namespace = $1
         ORDER BY created_at DESC
         LIMIT 100`,
        [namespace]
    );

    return result.rows;
}


// Delete a cache entry
export async function deleteCacheEntry(id, namespace) {
    const result = await pool.query(
        `DELETE FROM cache_entries
         WHERE id = $1 AND namespace = $2
         RETURNING id`,
        [id, namespace]
    );

    return result.rowCount > 0;
}