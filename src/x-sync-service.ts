import { startAccountSync, checkAccountSync } from './x-api/endpoints';

export class XSyncService {
	// ... keep other stuff dummy or removed since we only need the sync handlers
	
	/**
	 * 1. Start the crawling task
	 */
	static async startSync(username: string): Promise<{ taskId: string }> {
		console.log(`[X Sync] Starting sync for @${username}`);
		const taskId = await startAccountSync(username);
		console.log(`[X Sync] Task started: ${taskId}`);
		return { taskId };
	}

	/**
	 * 2. Check the task status once
	 */
	static async checkSync(username: string, taskId: string): Promise<any> {
		console.log(`[X Sync] Checking status for task ${taskId}...`);
		const result = await checkAccountSync(username, taskId);
		console.log(`[X Sync] Task ${taskId} status: ${result.status}`);
		
		if (result.status === 'COMPLETED' && result.account) {
			console.log(`[X Sync] Task ${taskId} completed! Returning data...`);
			return {
				status: 'COMPLETED',
				user: result.account,
				tweets: result.posts || []
			};
		}
		
		return { status: result.status };
	}

	// Legacy dummy methods
	static async fetchUserByUsername(username: string) { return null; }
	static async fetchUserById(userId: string) { return null; }
	static async fetchUserTweets(userId: string, maxResults = 100) { return []; }
	static async fetchTweetMetrics(tweetIds: string[]) { return []; }
	static async syncAccount(userId: string) { return null; }
	static async testConnection() { return { success: true }; }
	static async syncMultipleAccounts(userIds: string[]) { return { success: true }; }
	static aggregateAccountStats(posts: any[]) { return {}; }
	static getTopPosts(posts: any[], limit = 5) { return []; }
}
