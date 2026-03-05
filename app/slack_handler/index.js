const { App } = require('@slack/bolt');
const { generateAndExecuteSQL } = require('../langchain_sql');
const { executeQuery } = require('../db');
const { jsonToCSV } = require('../utils/csv');

function initializeSlackApp() {
    const app = new App({
        token: process.env.SLACK_BOT_TOKEN,
        signingSecret: process.env.SLACK_SIGNING_SECRET,
        socketMode: true,
        appToken: process.env.SLACK_APP_TOKEN
    });

    app.command('/ask-data', async ({ command, ack, respond }) => {
        // Acknowledging the command requ
        await ack();

        const question = command.text;

        if (!question) {
            await respond("Please provide a question. Example: /ask-data show revenue by region for 2025-09-01");
            return;
        }

        try {
            await respond({
                text: "Processing your database query...",
                response_type: "in_channel"
            });

            // Calling LangChain & DB process
            const result = await generateAndExecuteSQL(question);

            // Formatting the   message
            const slackMessage = formatSlackMessage({ question, ...result });

            await respond({
                blocks: slackMessage.blocks,
                response_type: 'in_channel'
            });

        } catch (error) {
            console.error("Error processing slash command:", error);
            await respond({
                text: `Error executing query:\n\`\`\`${error.message}\n\`\`\``,
                response_type: 'in_channel'
            });
        }
    });

    app.action('export_csv_action', async ({ body, ack, client, respond }) => {
        await ack();

        try {
            const sqlQuery = body.actions[0].value;
            const rows = await executeQuery(sqlQuery);
            const csvText = jsonToCSV(rows);

            let targetChannel = body.channel.id;
            if (body.channel.name === 'directmessage') {
                const im = await client.conversations.open({ users: body.user.id });
                targetChannel = im.channel.id;
            }

            console.log(`Exporting CSV to channel: ${targetChannel}`);

            try {
                await client.files.uploadV2({
                    channel_id: targetChannel,
                    initial_comment: `<@${body.user.id}> Here is your requested data export:`,
                    filename: `export_${new Date().getTime()}.csv`,
                    content: csvText
                });
            } catch (uploadError) {
                // If 'im:write' scope is missing in a DM, send it as a text snippet using the trigger response_url
                console.warn("Upload failed. Falling back to direct response snippet.", uploadError.message);
                await respond({
                    text: `*Data Export:*\n\`\`\`${csvText}\`\`\``,
                    response_type: "in_channel"
                });
            }

        } catch (error) {
            console.error(error);
        }
    });

    return app;
}

function formatSlackMessage({ question, sql, rows }) {
    // Basic compact formatting
    let resultText = '';
    let chartUrl = null;

    if (!rows || rows.length === 0) {
        resultText = "No results found.";
    } else {
        const isTruncated = rows.length > 5;
        const displayRows = isTruncated ? rows.slice(0, 5) : rows;

        // Extract headers
        const headers = Object.keys(displayRows[0]);
        resultText += headers.join(' | ') + '\n';
        resultText += headers.map(() => '---').join('|') + '\n';

        // Add row data
        displayRows.forEach(row => {
            resultText += Object.values(row).join(' | ') + '\n';
        });

        if (isTruncated) {
            resultText += '\n_Showing first 5 rows_';
        }

        // --- Chart Logic ---
        const dateCol = headers.find(h => h.toLowerCase().includes('date'));
        const numCol = headers.find(h => typeof rows[0][h] === 'number');

        if (dateCol && numCol && rows.length > 1) {
            const labels = rows.map(r => {
                let d = r[dateCol];
                if (d instanceof Date) return d.toISOString().split('T')[0];
                return String(d).split('T')[0];
            });
            const data = rows.map(r => Number(r[numCol]));

            const chartConfig = {
                type: 'bar',
                data: {
                    labels,
                    datasets: [{
                        label: numCol,
                        data
                    }]
                }
            };
            chartUrl = `https://quickchart.io/chart?c=${encodeURIComponent(JSON.stringify(chartConfig))}`;
        }
    }

    const blocks = [
        {
            type: "header",
            text: {
                type: "plain_text",
                text: "Query Result"
            }
        },
        {
            type: "section",
            text: {
                type: "mrkdwn",
                text: `*Question:* ${question || 'N/A'}`
            }
        },
        {
            type: "section",
            text: {
                type: "mrkdwn",
                text: "```sql\n" + sql + "\n```"
            }
        },
        {
            type: "section",
            text: {
                type: "mrkdwn",
                text: "*Results:*\n```text\n" + resultText + "\n```"
            }
        }
    ];

    if (chartUrl) {
        blocks.push({
            type: "image",
            title: {
                type: "plain_text",
                text: "Visual Chart"
            },
            image_url: chartUrl,
            alt_text: "Chart representation of the query result"
        });
    }

    if (rows && rows.length > 0) {
        blocks.push({
            type: "actions",
            elements: [
                {
                    type: "button",
                    text: {
                        type: "plain_text",
                        text: "Export CSV",
                        emoji: true
                    },
                    value: String(sql).substring(0, 2000), 
                    action_id: "export_csv_action"
                }
            ]
        });
    }

    return { blocks };
}

async function startSlackApp(app) {
    const port = process.env.PORT || 3000;
    await app.start(port);
}

module.exports = {
    initializeSlackApp,
    startSlackApp
};
