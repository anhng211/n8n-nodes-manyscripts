const test = require('node:test');
const assert = require('node:assert/strict');

const { ManyScripts } = require('../dist/nodes/ManyScripts/ManyScripts.node.js');
const { ManyScriptsApi } = require('../dist/credentials/ManyScriptsApi.credentials.js');

const description = new ManyScripts().description;
const credential = new ManyScriptsApi();

test('connection types survive compilation', () => {
	// The whole reason this test exists: NodeConnectionType is a type-only export
	// in n8n-workflow 2.x. Using it as a value typechecks and then evaluates to
	// undefined, so the node loads with no ports and cannot be wired to anything.
	for (const port of [...description.inputs, ...description.outputs]) {
		assert.equal(port, 'main');
	}
	assert.equal(description.inputs.length, 1);
	assert.equal(description.outputs.length, 1);
});

test('credentials are declared and required', () => {
	assert.deepEqual(description.credentials, [{ name: 'manyScriptsApi', required: true }]);
	assert.equal(credential.name, 'manyScriptsApi');
});

test('the credential test does not run an extraction', () => {
	// Testing a saved credential against /transcript would bill the user an
	// extraction every time they click Save, and take up to a minute doing it.
	assert.equal(credential.test.request.url, '/me');
	assert.equal(credential.test.request.method, 'GET');
});

test('every URL points at the canonical host', () => {
	const urls = [credential.test.request.baseURL, credential.documentationUrl];
	for (const url of urls) {
		assert.ok(
			url.startsWith('https://www.manyscripts.com'),
			`${url} is not on the canonical host, so it takes a 301`,
		);
	}
});

test('the API key field is masked', () => {
	const apiKey = credential.properties.find((p) => p.name === 'apiKey');
	assert.ok(apiKey, 'apiKey property is missing');
	assert.equal(apiKey.typeOptions.password, true);
	assert.equal(apiKey.required, true);
});

test('the video URL is required and has a real placeholder', () => {
	const url = description.properties.find((p) => p.name === 'url');
	assert.ok(url, 'url property is missing');
	assert.equal(url.required, true);
	assert.ok(url.placeholder.startsWith('https://'));
});
