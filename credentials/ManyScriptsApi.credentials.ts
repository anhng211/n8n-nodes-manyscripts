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
				'Your ManyScripts API key, which starts with msk_. Generate one in Dashboard, under API. The API needs an API plan or a credit top-up, which Pro and Studio do not include.',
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
				// A key without an API plan is genuine but cannot call /transcript, so accepting
				// it here would move the failure to the first real run, where it looks
				// like a broken workflow rather than a plan problem.
				type: 'responseSuccessBody',
				properties: {
					key: 'apiAccess',
					value: false,
					message:
						'This key is valid but the account has no API plan. The ManyScripts API needs an API plan or a credit top-up; Pro and Studio do not include it.',
				},
			},
		],
	};
}
