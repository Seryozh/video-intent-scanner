# Video Intent Scanner

I built this for FutureClinic before I joined the team. A doctor can have hundreds of comments under one YouTube video. Which viewers are asking how to make an appointment?

**[Try the guided demo](https://video-intent-scanner-fc.vercel.app/demo)** · No sign-in or API keys required.

[![Sample comment asking how to book an appointment from New York. The original label is Location. The reviewer changes it to Booking and keeps New York as context.](docs/review.svg)](https://video-intent-scanner-fc.vercel.app/demo)

## Inside the scanner

Select **Show me**, then **Analyze** on the highlighted video. The five-step tour walks through the score, intent per 1,000 views, comment activity, individual comments and a pinned reply. Choose **Skip tutorial** to go straight to the results.

### What a second look changes

The original sample flagged four comments. It missed two people asking about visits because both mentioned where they lived. It also counted someone who had already booked.

Open **Review booking questions** below the comments and select **Apply suggested labels**. A question counts if it asks about arranging care with this doctor, including availability or insurance.

| Sample comment | Original label | Suggested review |
| --- | --- | --- |
| “I live in Philly, do you do virtual consultations?” | Location | Include. The viewer is asking about a visit. |
| “So excited for the app!” | Booking | Exclude. They might just like the app. |
| “Do you accept insurance for telehealth visits?” | Booking | Include. Coverage could determine whether they book. |

That leaves three questions for a pinned reply. Uncheck the insurance question and watch that part disappear from the draft. You can also search all 88 comments and inspect every label.

The demo replays a [fixed sample](src/app/demo/sample.json) with saved labels and an editable, template-based reply. The six review cases were chosen to illustrate mistakes. They cannot establish model accuracy, appointment counts or conversion rates.

## How the live scanner works

1. **Sample.** Resolve a YouTube video or channel. Fetch up to 50 relevant and 50 recent top-level comments per selected video, then [deduplicate by ID](src/app/api/comments/route.ts).
2. **Classify.** Send indexed comment text to [Gemini through OpenRouter](src/lib/ai.ts). A primary label describes the request. A separate field preserves location.
3. **Validate.** [Check every returned row](src/lib/classification.ts) before scoring. Match by index even if the model changes the order. Retry a malformed batch once. Reject incomplete or duplicate results.
4. **Review.** Inspect the source comments behind the [weighted score](src/lib/scoring.ts). The owner can request a pinned draft for review. The app never posts to YouTube.

The original ranking heuristic assigns 10 points for booking, 7 for frustration, 5 for help, 3 for location, 1 for appreciation and 0 for general discussion. Density divides the score by views in thousands. The sample is capped, so videos with very different reach are difficult to compare. The [demo review](src/app/demo/review.ts) and live scanner use the same scoring functions.

## Run locally

Use Node.js 24 and npm.

```sh
npm ci
npm run dev
```

Open [localhost:3000/demo](http://localhost:3000/demo). The walkthrough runs in the browser and makes no requests to either analysis API. The channel image and video thumbnails load from YouTube.

For private scans, copy [.env.example](.env.example) to `.env.local`, set a new random `SCANNER_PASSWORD`, add `YOUTUBE_API_KEY` and `OPENROUTER_API_KEY`, and restart. Open [localhost:3000](http://localhost:3000). Live scans send public comment text to the configured model provider and may incur API charges. Keep the deployment private if you enable paid scans.

Without a password, the home page opens the demo and all six scanner endpoints reject requests. With a password, the server issues a signed, HTTP-only session cookie that expires after eight hours.

## Verify

```sh
npm run check
npm run build
```

[Tests](tests) exercise the sample, manual corrections, draft behavior, URL parsing and invalid model responses. The model tests use a mocked provider. No credentials are needed.

Built with TypeScript, Next.js and React by [Sergey Kudelin](https://sergeykudelin.com/).
