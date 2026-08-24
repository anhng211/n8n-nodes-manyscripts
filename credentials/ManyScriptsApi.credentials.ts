import type {
	IAuthenticateGeneric,
	ICredentialTestRequest,
	ICredentialType,
	INodeProperties,
} from 'n8n-workflow';

export class ManyScriptsApi implements ICredentialType {
	name = 'manyScriptsApi';

	displayName = 'ManyScripts API';

	documentationUrl = 'https://www.manyscripts.com/docs/api-quickstart';

	properties: INodeProperties[] = [
		{
			displayName: 'API Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: { password: true },
			default: '',
			required: true,
			description:
				'Your ManyScripts API key, which starts with msk_. Generate one in Dashboard, under Connect & Integrations. The API is a Pro feature.',
		},
	];

	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				Authorization: '=Bearer {{$credentials.apiKey}}',
			},
		},
	};

	// /me is the cheap check: it runs no extraction and costs no quota. Testing
	// against /transcript instead would bill the user for saving a credential.
	test: ICredentialTestRequest = {
		request: {
			baseURL: 'https://www.manyscripts.com/api/v1',
			url: '/me',
			method: 'GET',
		},
		rules: [
			{
				// A free-plan key is genuine but cannot call /transcript, so accepting
				// it here would move the failure to the first real run, where it looks
				// like a broken workflow rather than a plan problem.
				type: 'responseSuccessBody',
				properties: {
					key: 'apiAccess',
					value: false,
					message:
						'This key is valid but the account is not on Pro. The ManyScripts API needs a Pro subscription.',
				},
			},
		],
	};
}
