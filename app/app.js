const { initializeSlackApp, startSlackApp } = require('./slack_handler');


require('dotenv').config();

async function main() {
    try {
        console.log("Initializing Slack AI Data Bot...");

        const app = initializeSlackApp();


        await startSlackApp(app);

        console.log(`⚡️ Slack Bolt app is running!`);
    } catch (error) {
        console.error("Failed to start application:", error);
        process.exit(1);
    }
}

main();
