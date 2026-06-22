/**
 * MCP Handlers for X Sync Service
 * Provides backend endpoints for X API operations
 */
import { XSyncService } from './x-sync-service';

export interface XSyncContext {
	roomId: string;
	createdBy: string;
}

/**
 * Handle X sync service operations
 */
export async function handleXSyncOperation(
	operation: string,
	params: any = {}
): Promise<any> {
	console.log(`[X Sync] Operation: ${operation}`, params);

	switch (operation) {
		case 'startSync':
			return await XSyncService.startSync(params.username);

		case 'checkSync':
			return await XSyncService.checkSync(params.username, params.taskId);

		case 'fetchUser':
			return await XSyncService.fetchUserByUsername(params.username);

		case 'fetchUserById':
			return await XSyncService.fetchUserById(params.userId);

		case 'fetchTweets':
			return await XSyncService.fetchUserTweets(params.userId, params.maxResults || 100);

		case 'fetchMetrics':
			return await XSyncService.fetchTweetMetrics(params.tweetIds || []);

		case 'syncAccount':
			return await XSyncService.syncAccount(params.userId);

		case 'testConnection':
			return await XSyncService.testConnection();

		case 'syncMultiple':
			return await XSyncService.syncMultipleAccounts(params.userIds || []);

		case 'aggregateStats':
			const posts = params.posts || [];
			return XSyncService.aggregateAccountStats(posts);

		case 'getTopPosts':
			const postsData = params.posts || [];
			return XSyncService.getTopPosts(postsData, params.limit || 5);

		default:
			throw new Error(`Unknown X sync operation: ${operation}`);
	}
}
