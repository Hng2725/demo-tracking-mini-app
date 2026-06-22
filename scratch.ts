import 'dotenv/config';
import { handleXSyncOperation } from './src/mcp-x-sync-handlers';

async function main() {
    console.log('Testing startSync...');
    const startResult = await handleXSyncOperation('startSync', { username: 'Google' });
    console.log('startResult:', startResult);

    console.log('Testing checkSync...');
    const checkResult = await handleXSyncOperation('checkSync', { username: 'Google', taskId: startResult.taskId });
    console.log('checkResult:', checkResult);
}

main().catch(console.error);
