const { executeQuery } = require('../db');
const { ChatGoogleGenerativeAI } = require("@langchain/google-genai");
const { PromptTemplate } = require("@langchain/core/prompts");
const { StringOutputParser } = require("@langchain/core/output_parsers");
require('dotenv').config();

const llm = new ChatGoogleGenerativeAI({
    apiKey: process.env.GEMINI_API_KEY,
    model: "gemini-flash-lite-latest",
    temperature: 0
});

const systemPrompt = `You are a PostgreSQL expert converting natural language into SQL queries.
Schema details:
Table: public.sales_daily
Columns:
- date: date (NOT NULL)
- region: text (NOT NULL)
- category: text (NOT NULL)
- revenue: numeric(12,2) (NOT NULL)
- orders: integer (NOT NULL)
- created_at: timestamptz (NOT NULL, default now())
Primary Key: (date, region, category)

Convert the following user question into exactly one valid PostgreSQL SELECT query.
Output ONLY the SQL code. No markdown, no explanations, no commentary.`;

const promptTemplate = PromptTemplate.fromTemplate(`${systemPrompt}\n\nQuestion: {question}`);

async function generateAndExecuteSQL(question) {
    console.log(`Generating SQL for: ${question}`);

    // 1. Generating  SQL via LC
    const chain = promptTemplate.pipe(llm).pipe(new StringOutputParser());
    let rawSql = await chain.invoke({ question });

    // Cleaning  up SQL just in case LLM added markdown despite prompt
    let cleanSql = rawSql.trim();
    if (cleanSql.startsWith("```sql")) {
        cleanSql = cleanSql.substring(6);
    }
    if (cleanSql.startsWith("```")) {
        cleanSql = cleanSql.substring(3);
    }
    if (cleanSql.endsWith("```")) {
        cleanSql = cleanSql.substring(0, cleanSql.length - 3);
    }
    cleanSql = cleanSql.trim();

    console.log(`Generated SQL:\n${cleanSql}`);

    // Ensure it's a SELECT query for safe
    const upperSql = cleanSql.toUpperCase();
    if (!upperSql.startsWith("SELECT")) {
        throw new Error("Generated query is not a SELECT statement.");
    }

    // Additional Safeguards (Follow-up Phase)
    const destructiveKeywords = ["DROP", "DELETE", "UPDATE", "INSERT", "ALTER", "TRUNCATE", "REPLACE"];
    for (const keyword of destructiveKeywords) {
        // Regex to match the keyword as a whole word to prevent false positives 
        const regex = new RegExp(`\\b${keyword}\\b`, "i");
        if (regex.test(cleanSql)) {
            throw new Error(`Query blocked: Contains prohibited keyword '${keyword}'. Only safe SELECT queries are allowed.`);
        }
    }

    if (!upperSql.includes("LIMIT")) {
        cleanSql = `${cleanSql} LIMIT 500`;
        console.log(`Enforced limit: ${cleanSql}`);
    }

    // 2. Executing the SQL
    const rows = await executeQuery(cleanSql);

    return {
        sql: cleanSql,
        rows
    };
}

module.exports = {
    generateAndExecuteSQL
};




