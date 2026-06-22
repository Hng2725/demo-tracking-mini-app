/**
 * WebSocket relay client that connects outbound to Privos.
 * Supports two flows:
 *   1. Pairing: connect with ?pair=<token>, send metadata, receive credentials, save to .env
 *   2. Normal: authenticate via OAuth client_credentials, maintain persistent WS for MCP JSON-RPC
 */
import fs from 'fs';
import path from 'path';
import readline from 'readline';

import WebSocket from 'ws';

interface RelayClientOptions {
	privosUrl: string;
	clientId: string;
	clientSecret: string;
	onMessage: (method: string, id: number, params: any) => Promise<any>;
}

/** Prompt user for input in terminal */
function prompt(question: string): Promise<string> {
	const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
	return new Promise((resolve) => {
		rl.question(question, (answer) => { rl.close(); resolve(answer.trim()); });
	});
}

/** Save key=value pairs to .env file (create or update existing keys) */
function saveToEnv(vars: Record<string, string>): void {
	const envPath = path.join(process.cwd(), '.env');
	let content = fs.existsSync(envPath) ? fs.readFileSync(envPath, 'utf-8') : '';

	for (const [key, value] of Object.entries(vars)) {
		const regex = new RegExp(`^${key}=.*$`, 'm');
		if (regex.test(content)) {
			content = content.replace(regex, `${key}=${value}`);
		} else {
			content += `${content.endsWith('\n') || content === '' ? '' : '\n'}${key}=${value}\n`;
		}
	}
	fs.writeFileSync(envPath, content);
}

/**
 * Pair with Privos using a one-time pairing URL.
 * Connects WS, sends app metadata, receives OAuth credentials, saves to .env.
 */
export async function pairWithPrivos(appMeta: { name: string; description?: string; version?: string; icon?: string; scopes?: string[] }): Promise<{
	privosUrl: string; clientId: string; clientSecret: string;
}> {
	const pairUrl = await prompt('\nEnter the Privos relay pairing URL: ');
	if (!pairUrl) throw new Error('No URL provided');

	console.log('[Relay] Connecting to Privos for pairing...');

	return new Promise((resolve, reject) => {
		const ws = new WebSocket(pairUrl);

		ws.on('open', () => {
			ws.send(JSON.stringify({
				name: appMeta.name,
				description: appMeta.description || '',
				version: appMeta.version || '0.0.0',
				...(appMeta.icon && { icon: appMeta.icon }),
				...(appMeta.scopes?.length && { scopes: appMeta.scopes }),
			}));
			console.log('[Relay] Sent app metadata, waiting for credentials...');
		});

		ws.on('message', (raw: Buffer) => {
			const msg = JSON.parse(raw.toString());
			if (msg.error) {
				reject(new Error(msg.error.message || 'Pairing failed'));
				return;
			}
			if (msg.result?.paired) {
				const { clientId, clientSecret, relayUrl } = msg.result;
				const privosUrl = relayUrl.replace(/^ws/, 'http').replace(/\/api\/v1\/mcp-apps\.relay.*/, '');

				saveToEnv({ PRIVOS_URL: privosUrl, CLIENT_ID: clientId, CLIENT_SECRET: clientSecret });
				console.log('[Relay] Paired! Credentials saved to .env');
				console.log(`[Relay]   Client ID: ${clientId}`);
				console.log(`[Relay]   Privos URL: ${privosUrl}`);
				resolve({ privosUrl, clientId, clientSecret });
			}
		});

		ws.on('error', (err) => reject(new Error(`Pairing failed: ${err.message}`)));
		ws.on('close', (code, reason) => {
			if (code !== 1000) reject(new Error(`Pairing closed: ${code} ${reason}`));
		});
	});
}

/** Obtain OAuth access token via client_credentials grant (with caching) */
let _cachedToken = '';
let _tokenExpiresAt = 0;

async function getAccessToken(privosUrl: string, clientId: string, clientSecret: string, forceRefresh = false): Promise<string> {
	if (!forceRefresh && _cachedToken && Date.now() < _tokenExpiresAt) {
		console.log('[Relay] OAuth token obtained (cached)');
		return _cachedToken;
	}

	const res = await fetch(`${privosUrl}/oauth/token`, {
		method: 'POST',
		headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
		body: `grant_type=client_credentials&client_id=${encodeURIComponent(clientId)}&client_secret=${encodeURIComponent(clientSecret)}`,
	});
	if (!res.ok) throw new Error(`OAuth token failed: ${res.status} ${res.statusText}`);
	
	const data = await res.json();
	if (!data.access_token) throw new Error('No access_token in response');
	
	_cachedToken = data.access_token;
	// Assume 1 hour expiration if not provided, subtract 1 minute buffer
	const expiresIn = data.expires_in || 3600;
	_tokenExpiresAt = Date.now() + (expiresIn * 1000) - 60000;
	
	console.log('[Relay] OAuth token obtained (new)');
	return _cachedToken;
}

/** Connect to Privos relay WebSocket with auto-reconnect + exponential backoff */
let _reconnectDelay = 10_000; // start at 10s, back off on 429
const MAX_RECONNECT_DELAY = 120_000; // cap at 2 minutes

export async function connectRelay(opts: RelayClientOptions): Promise<WebSocket> {
	let accessToken: string;
	try {
		accessToken = await getAccessToken(opts.privosUrl, opts.clientId, opts.clientSecret);
	} catch (err: any) {
		console.error('[Relay] OAuth failed:', err.message, `— retrying in ${_reconnectDelay / 1000}s`);
		setTimeout(() => connectRelay(opts), _reconnectDelay);
		_reconnectDelay = Math.min(_reconnectDelay * 2, MAX_RECONNECT_DELAY);
		return null as any;
	}

	const wsUrl = opts.privosUrl.replace(/^http/, 'ws') + '/api/v1/mcp-apps.relay';
	const ws = new WebSocket(wsUrl, { headers: { Authorization: `Bearer ${accessToken}` } });

	let pingInterval: NodeJS.Timeout;
	let pingId = -10000;
	ws.on('open', () => {
		console.log('[Relay] Connected to Privos');
		_reconnectDelay = 10_000; // reset backoff on success
		
		// Send a JSON-RPC ping every 5 seconds. Relay servers often ignore
		// standard WS control frames for idle timeouts.
		pingInterval = setInterval(() => {
			if (ws.readyState === WebSocket.OPEN) {
				ws.send(JSON.stringify({ jsonrpc: '2.0', method: 'ping', id: pingId-- }));
			}
		}, 5000);
	});

	ws.on('message', async (raw: Buffer) => {
		const msg = JSON.parse(raw.toString());
		if (msg.jsonrpc !== '2.0' || !msg.method) return;
		try {
			const result = await opts.onMessage(msg.method, msg.id, msg.params);
			if (msg.id !== undefined) {
				try { ws.send(JSON.stringify({ jsonrpc: '2.0', id: msg.id, result })); } catch(e) { console.error('ws.send error:', e); }
			}
		} catch (err: any) {
			if (msg.id !== undefined) {
				try { ws.send(JSON.stringify({ jsonrpc: '2.0', id: msg.id, error: { code: -32603, message: err.message } })); } catch(e) { console.error('ws.send err error:', e); }
			}
		}
	});

	ws.on('ping', () => ws.pong());
	
	ws.on('close', (code) => {
		clearInterval(pingInterval);
		console.log(`[Relay] Disconnected (code: ${code}), reconnecting in ${_reconnectDelay / 1000}s...`);
		setTimeout(() => connectRelay(opts), _reconnectDelay);
		// Normal close (1000) keeps the current delay; abnormal bumps it up
		if (code !== 1000) {
			_reconnectDelay = Math.min(_reconnectDelay * 2, MAX_RECONNECT_DELAY);
		}
	});
	
	ws.on('error', (err) => {
		console.error('[Relay] WS error:', err.message);
		// 429 = rate limited or 401 = unauthorized
		if (err.message.includes('429')) {
			_reconnectDelay = Math.min(_reconnectDelay * 2, MAX_RECONNECT_DELAY);
			console.warn(`[Relay] Rate limited — next retry in ${_reconnectDelay / 1000}s`);
		} else if (err.message.includes('401')) {
			// Force refresh token on next reconnect
			_tokenExpiresAt = 0; 
		}
	});

	return ws;
}

