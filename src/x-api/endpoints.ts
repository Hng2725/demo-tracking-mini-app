/**
 * X API v2 Endpoints replaced with Crawl API
 */
import { createSocialTask, pollSocialTask } from './client';

const API_BASE_URL = 'https://crawl-search-dev.roxane.one/api';

export interface XUserData {
	id: string; 
	username: string;
	name: string;
	description?: string;
	profile_image_url?: string;
	public_metrics: {
		followers_count: number;
		following_count: number;
		tweet_count: number;
		listed_count: number;
	};
	created_at?: string;
	verified?: boolean;
}

export interface XPostData {
	post_id: string;
	text: string;
	posted_at: Date;
	metrics: {
		views: number;
		likes: number;
		retweets: number;
		replies: number;
		quotes: number;
	};
}

function parseNumberString(str: any): number {
	if (typeof str === 'number') return str;
	if (!str || typeof str !== 'string') return 0;
	const match = str.match(/[\d,\.]+[KkMmBb]/) || str.match(/[\d,\.]+/);
	if (!match) return 0;
	let numStr = match[0].toUpperCase().replace(/,/g, '');
	let multiplier = 1;
	if (numStr.endsWith('K')) {
		multiplier = 1000;
		numStr = numStr.slice(0, -1);
	} else if (numStr.endsWith('M')) {
		multiplier = 1000000;
		numStr = numStr.slice(0, -1);
	} else if (numStr.endsWith('B')) {
		multiplier = 1000000000;
		numStr = numStr.slice(0, -1);
	}
	return Math.round(parseFloat(numStr) * multiplier) || 0;
}

/**
 * 1. Start the crawling task and return taskId immediately
 */
export async function startAccountSync(username: string): Promise<string> {
	return await createSocialTask('accountReading', {
		platform: 'twitter',
		account: username,
	});
}

/**
 * 2. Check the status of the task once (non-blocking)
 */
export async function checkAccountSync(username: string, taskId: string): Promise<{ status: string, account?: XUserData, posts?: XPostData[] }> {
	const response = await fetch(`${API_BASE_URL}/social/accountReadingResult/${taskId}`, {
		headers: { 'api-key': process.env.CRAWL_API_KEY || '' }
	});
	
	if (!response.ok) {
		if (response.status === 404) return { status: 'PENDING' };
		throw new Error(`API returned status ${response.status}`);
	}
	
	const respData = await response.json();
	if (respData.status === 'COMPLETED') {
		const data = respData.results || respData.accountResult || {};
		const account: XUserData = {
			id: username, 
			username: username,
			name: data.name || username,
			description: data.bio || '',
			profile_image_url: data.profilePicture || '',
			public_metrics: {
				followers_count: parseNumberString(data.followers),
				following_count: parseNumberString(data.friends),
				tweet_count: data.tweets ? parseNumberString(data.tweets) : 0,
				listed_count: 0,
			},
			created_at: data.joinDate,
			verified: data.verified || false,
		};

		const rawPosts = Array.isArray(data.posts) ? data.posts : [];
		const posts: XPostData[] = rawPosts.map((p: any, index: number) => ({
			post_id: p.url ? p.url.split('/').pop() || `post_${index}` : `post_${index}`,
			text: p.content || p.text || '',
			posted_at: new Date(p.timestamp || Date.now()),
			metrics: {
				views: p.views ? parseNumberString(p.views) : 0,
				likes: p.likes ? parseNumberString(p.likes) : 0,
				retweets: p.retweets ? parseNumberString(p.retweets) : 0,
				replies: p.replies ? parseNumberString(p.replies) : 0,
				quotes: 0,
			},
		}));
		return { status: 'COMPLETED', account, posts };
	}
	
	if (respData.status === 'FAILED') {
		throw new Error(respData.error || 'Task failed');
	}
	
	return { status: respData.status || 'PENDING' };
}

/** Legacy wrappers - we won't use them from UI anymore but keep them for other server code if any */
export async function getAccountProfileAndPosts(username: string) {
	const taskId = await startAccountSync(username);
	const data: any = await pollSocialTask(taskId, 'accountReadingResult');
	// This code path shouldn't be used by UI anymore due to RPC timeout
	return { account: {} as any, posts: [] };
}
export async function getUserByUsername(username: string) { return {} as any; }
export async function getUserById(userId: string) { return {} as any; }
export async function getUserTweets(userId: string, maxResults = 100) { return []; }
export async function getTweetMetrics(tweetId: string) { return {} as any; }
export async function getTweetMetricsBulk(tweetIds: string[]) { return []; }
