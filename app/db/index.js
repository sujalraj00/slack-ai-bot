const { Client } = require('pg');
require('dotenv').config();

async function executeQuery(sqlText) {
    const client = new Client({
        connectionString: process.env.DATABASE_URL
    });

    try {
        await client.connect();
        const res = await client.query(sqlText);
        return res.rows;
    } catch (error) {
        console.error("Database execution error:", error);
        throw new Error(`Database error: ${error.message}`);
    } finally {
        await client.end();
    }
}

module.exports = {
    executeQuery
};
