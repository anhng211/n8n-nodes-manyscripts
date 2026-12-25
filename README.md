# n8n-nodes-manyscripts

An [n8n](https://n8n.io) community node for [ManyScripts](https://www.manyscripts.com). It turns a social video URL into its spoken transcript plus the video's metadata.

Supported: TikTok, YouTube (including Shorts), Instagram Reels, X/Twitter, Facebook, Xiaohongshu (RedNote), Bluesky, LinkedIn (beta) and Threads.

[Installation](#installation) · [Credentials](#credentials) · [Operations](#operations) · [Output](#output) · [Timeouts](#timeouts-read-this-before-you-build-a-loop) · [Errors](#errors)

## Installation

In n8n, go to **Settings → Community Nodes → Install**, and enter:

```
n8n-nodes-manyscripts
```

Self-hosted n8n only. n8n Cloud does not allow community nodes that make external requests unless they are verified.

To install manually:

```bash
cd ~/.n8n/nodes
npm install n8n-nodes-manyscripts
```

Restart n8n afterwards.

## Credentials

You need a ManyScripts API key. Generate one at **Dashboard → API**. Keys start with `msk_`.

The API needs its own [API plan](https://www.manyscripts.com/developers#api-plans) or a credit top-up. The Pro and Studio website plans do not include it. A key without API access is a real key, so it authenticates, but every extraction returns 403. This node's credential test catches that when you save the credential rather than on your first run.

## Operations

### Extract Transcript

| Field | Required | Notes |
|---|---|---|
| Video URL | yes | The full video URL. Shortened links (`t.co`) are rejected, so resolve them first. |
| Timeout | no | Seconds to wait for one extraction. Defaults to 180. |


## Output

One item per input item:

```json
{
  "transcript": "So the first thing people get wrong about ...",
  "platform": "tiktok",
  "title": "3 hooks that actually work",
  "uploader": "someone",
  "duration": "0:42",
  "viewCount": 184000,
  "likeCount": 12400,
  "commentCount": 318,
  "hashtags": ["hooks", "copywriting"]
}
```

Fields other than `transcript` and `platform` depend on what the source platform exposes, so treat them as optional in downstream nodes.

## Timeouts, read this before you build a loop

Extraction is real work, not a lookup, and the time it takes has a long tail. Measured across 30 days of production extractions:

| Path | Share | Median | 90th percentile |
|---|---|---|---|
| Captions already exist | 17% | 2.1s | 4.0s |
| Audio downloaded and transcribed | 73% | 6.8s | 16.1s |
| Provider fallback | 9% | 31.9s | 67.3s |

About 7% of extractions take longer than 30 seconds. That is why the default timeout here is 180 seconds and not 30.

Two consequences for workflow design:

- **Do not run a large batch in one execution** without raising n8n's own execution timeout. Two hundred videos at a 7 second median is over 20 minutes.
- **Turn on "Continue On Fail"** if you are processing a list. One private video should not discard the 199 transcripts that already succeeded. This node honours that setting and emits `{ "error": "..." }` for the failed item, keeping the item pairing intact.

Results are cached for 24 hours per URL, so re-running a workflow over the same links is fast. Each run still uses API credits: a repeat costs the same as the first call. A failed call costs nothing.

## Errors

| Status | Meaning |
|---|---|
| 400 | Unsupported URL, a shortened link, or no speech found in the video |
| 401 | The API key is missing or invalid |
| 402 | Not enough API credits for this call |
| 403 | The key is valid but the account has no API plan |
| 429 | Rate limited, 60 requests per minute |
| 500 | Extraction failed |

The response body carries a `message` explaining the specific case, and this node surfaces it directly rather than replacing it with a generic failure.

## Development

```bash
npm install
npm run build     # tsc, then copy the icon into dist
npm test          # typecheck plus the node's contract tests
```

## Links

- [ManyScripts API quickstart](https://www.manyscripts.com/docs/api-quickstart)
- [API errors and rate limits](https://www.manyscripts.com/docs/api-errors-and-rate-limits)
- [OpenAPI spec](https://www.manyscripts.com/api/v1/openapi.json)
- [MCP server](https://www.manyscripts.com/mcp), if you would rather call this from Claude or ChatGPT directly

## License

MIT
