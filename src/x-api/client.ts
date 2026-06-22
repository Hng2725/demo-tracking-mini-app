/**
 * Custom X (Twitter) Crawl API Client
 * Replaces the official X API client
 */

const API_BASE_URL = 'https://crawl-search-dev.roxane.one/api';

/**
 * Poll a social task until completion
 */
export async function pollSocialTask<T>(
	taskId: string,
	resultEndpoint: 'accountReadingResult' | 'searchResult',
	maxRetries = 60, // e.g., 60 * 5s = 5 mins
	delayMs = 5000
): Promise<T> {
	for (let attempt = 0; attempt < maxRetries; attempt++) {
		try {
			const response = await fetch(`${API_BASE_URL}/social/${resultEndpoint}/${taskId}`, {
				headers: {
					'api-key': process.env.CRAWL_API_KEY || ''
				}
			});
			
			if (!response.ok) {
				if (response.status === 404) {
					console.warn(`Task ${taskId} not found yet (attempt ${attempt + 1}/${maxRetries})`);
					await sleep(delayMs);
					continue;
				}
				throw new Error(`API returned status ${response.status}`);
			}

			const data = await response.json();

			if (data.status === 'COMPLETED') {
				return resultEndpoint === 'accountReadingResult' 
					? data.accountResult 
					: data.results;
			}

			if (data.status === 'FAILED') {
				throw new Error(data.error || 'Task failed without error message');
			}

			// If status is PENDING or IN_PROGRESS or anything else, we keep waiting
			console.log(`Task ${taskId} status: ${data.status || 'PENDING'} - waiting...`);
		} catch (error) {
			console.error(`Polling error for task ${taskId}:`, error);
		}

		await sleep(delayMs);
	}

	throw new Error(`Task ${taskId} timed out after ${maxRetries} attempts`);
}

/**
 * Make a request to create a task
 */
export async function createSocialTask(
	endpoint: 'accountReading' | 'searchByKeyword',
	params: Record<string, string>
): Promise<string> {
	const queryParams = new URLSearchParams(params).toString();
	const response = await fetch(`${API_BASE_URL}/social/${endpoint}?${queryParams}`, {
		headers: {
			'api-key': process.env.CRAWL_API_KEY || ''
		}
	});
	
	if (!response.ok) {
		throw new Error(`Failed to create task: ${response.status} ${response.statusText}`);
	}
	
	const text = await response.text();
	try {
		const json = JSON.parse(text);
		if (json.taskId) return json.taskId;
		return text; // fallback if the API just returns the UUID as string
	} catch (e) {
		// Response was not JSON, maybe just the raw taskId string
		return text;
	}
}

export function sleep(ms: number): Promise<void> {
	return new Promise((resolve) => setTimeout(resolve, ms));
}
