import type {
	IExecuteFunctions,
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
	JsonObject,
} from 'n8n-workflow';
// NodeConnectionTypes, plural: in n8n-workflow 2.x the singular name is a type
// only and compiles away, leaving `undefined` in the description at runtime.
import { NodeApiError, NodeConnectionTypes, NodeOperationError } from 'n8n-workflow';

const BASE_URL = 'https://www.manyscripts.com/api/v1';

// Measured over 30 days of production extractions: the audio path is p50 6.8s /
// p90 16.1s, but the provider fallback is p50 31.9s / p90 67.3s. A default that
// only covers the common case turns the slow tail into a timeout the user reads
// as a ManyScripts outage.
const DEFAULT_TIMEOUT_MS = 180000;

export class ManyScripts implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'ManyScripts',
		name: 'manyScripts',
		icon: 'file:manyscripts.svg',
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["operation"]}}',
		description: 'Extract transcripts from TikTok, YouTube, Instagram, X, Facebook, Xiaohongshu (RedNote), Bluesky and LinkedIn videos, and the text of Threads posts',
		defaults: {
			name: 'ManyScripts',
		},
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [
			{
				name: 'manyScriptsApi',
				required: true,
			},
		],
		properties: [
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				options: [
					{
						name: 'Extract Transcript',
						value: 'extractTranscript',
						description: 'Extract the spoken transcript and metadata from a video URL',
						action: 'Extract a transcript from a video URL',
					},
				],
				default: 'extractTranscript',
			},
			{
				displayName: 'Video URL',
				name: 'url',
				type: 'string',
				default: '',
				required: true,
				placeholder: 'https://www.tiktok.com/@user/video/123456789',
				description:
					'Full URL of the video. Shortened links (t.co) are rejected, so resolve them first.',
				displayOptions: {
					show: { operation: ['extractTranscript'] },
				},
			},
			{
				displayName: 'Options',
				name: 'options',
				type: 'collection',
				placeholder: 'Add option',
				default: {},
				displayOptions: {
					show: { operation: ['extractTranscript'] },
				},
				options: [
					{
						displayName: 'Timeout (Seconds)',
						name: 'timeout',
						type: 'number',
						default: DEFAULT_TIMEOUT_MS / 1000,
						description:
							'How long to wait for one extraction. Most finish inside 20 seconds, but the fallback path can take over a minute.',
					},
				],
			},
		],
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const returned: INodeExecutionData[] = [];

		for (let i = 0; i < items.length; i++) {
			try {
				const url = this.getNodeParameter('url', i) as string;
				if (!url || url.trim().length === 0) {
					throw new NodeOperationError(this.getNode(), 'Video URL is empty', { itemIndex: i });
				}

				const options = this.getNodeParameter('options', i, {}) as { timeout?: number };
				const timeout = (options.timeout ?? DEFAULT_TIMEOUT_MS / 1000) * 1000;

				const response = await this.helpers.httpRequestWithAuthentication.call(
					this,
					'manyScriptsApi',
					{
						method: 'POST',
						url: `${BASE_URL}/transcript`,
						body: { url: url.trim() },
						json: true,
						timeout,
					},
				);

				returned.push({
					json: response as JsonObject,
					pairedItem: { item: i },
				});
			} catch (error) {
				// One bad URL in a list of two hundred should not discard the
				// transcripts that already succeeded, so honour n8n's continue setting
				// rather than aborting the whole run.
				if (this.continueOnFail()) {
					returned.push({
						json: { error: (error as Error).message },
						pairedItem: { item: i },
					});
					continue;
				}
				if (error instanceof NodeOperationError) {
					throw error;
				}
				throw new NodeApiError(this.getNode(), error as JsonObject, { itemIndex: i });
			}
		}

		return [returned];
	}
}
