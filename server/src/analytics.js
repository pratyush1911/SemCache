import { pool } from "./db.js";

export async function getAnalytics(namespace) {
    const result = await pool.query(
        `SELECT
            COUNT(*) AS total_requests,
            COUNT(*) FILTER (WHERE cache_hit = TRUE) AS cache_hits,
            COUNT(*) FILTER (WHERE cache_hit = FALSE) AS cache_misses,
            ROUND(
                (
                    COUNT(*) FILTER (WHERE cache_hit = TRUE) * 100.0
                ) / NULLIF(COUNT(*), 0),
                2
            ) AS hit_rate_percentage,
            ROUND(
                AVG(response_time_ms)::numeric,
                2
            ) AS avg_response_time_ms
        FROM cache_logs
        WHERE namespace = $1`,
        [namespace]
    );

    return result.rows[0];
}


// Request activity grouped by hour (last 24 hours)
export async function getAnalyticsTrend(namespace) {
    const result = await pool.query(
        `WITH hours AS (
            SELECT generate_series(
                date_trunc('hour', NOW()) - INTERVAL '23 hours',
                date_trunc('hour', NOW()),
                INTERVAL '1 hour'
            ) AS hour
        )
        SELECT
            hours.hour,
            COUNT(cache_logs.id) AS total_requests,
            COUNT(cache_logs.id) FILTER (
                WHERE cache_logs.cache_hit = TRUE
            ) AS cache_hits,
            COUNT(cache_logs.id) FILTER (
                WHERE cache_logs.cache_hit = FALSE
            ) AS cache_misses
        FROM hours
        LEFT JOIN cache_logs
            ON date_trunc('hour', cache_logs.created_at) = hours.hour
            AND cache_logs.namespace = $1
        GROUP BY hours.hour
        ORDER BY hours.hour`,
        [namespace]
    );

    return result.rows;
}