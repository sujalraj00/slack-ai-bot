const { Client } = require('pg');
require('dotenv').config();

const client = new Client({
    connectionString: process.env.DATABASE_URL || 'postgres://localhost/analytics'
});

async function setup() {
    try {
        await client.connect();
        console.log("Connected to Database. Running setup logic...");

        const createTableQuery = `
            CREATE TABLE IF NOT EXISTS public.sales_daily (
                date date NOT NULL,
                region text NOT NULL,
                category text NOT NULL,
                revenue numeric(12,2) NOT NULL,
                orders integer NOT NULL,
                created_at timestamptz NOT NULL DEFAULT now(),
                PRIMARY KEY (date, region, category)
            );
        `;
        await client.query(createTableQuery);

        console.log("Table sales_daily checked/created.");

        const insertQuery = `
            INSERT INTO public.sales_daily (date, region, category, revenue, orders) VALUES
            ('2025-09-01','North','Electronics',125000.50,310),
            ('2025-09-01','South','Grocery',54000.00,820),
            ('2025-09-01','West','Fashion',40500.00,190),
            ('2025-09-02','North','Electronics',132500.00,332),
            ('2025-09-02','West','Fashion',45500.00,210),
            ('2025-09-02','East','Grocery',62000.00,870),
            ('2025-09-03','North','Electronics',115000.00,290),
            ('2025-09-03','South','Grocery',58000.00,850),
            ('2025-09-04','West','Fashion',48000.00,230),
            ('2025-09-05','East','Grocery',65000.00,900),
            ('2025-09-05','North','Electronics',140000.00,350),
            ('2025-09-06','South','Grocery',60000.00,880),
            ('2025-09-06','West','Fashion',42000.00,200),
            ('2025-09-07','North','Electronics',150000.00,380),
            ('2025-09-07','East','Grocery',70000.00,950),
            ('2025-09-08','South','Grocery',55000.00,810),
            ('2025-09-08','West','Fashion',46000.00,220),
            ('2025-09-09','North','Electronics',128000.00,320),
            ('2025-09-09','East','Grocery',63000.00,860),
            ('2025-09-10','South','Grocery',59000.00,840),
            ('2025-09-10','West','Fashion',44000.00,205)
            ON CONFLICT DO NOTHING;
        `;
        await client.query(insertQuery);

        console.log("Mock data inserted successfully.");
    } catch (e) {
        console.error("Database setup failed", e);
    } finally {
        await client.end();
    }
}

setup();
