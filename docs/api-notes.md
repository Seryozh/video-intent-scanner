# Notes from the original YouTube integration

## YouTube Data API v3

### 1. Channel Resolution

**Endpoint**: `GET https://www.googleapis.com/youtube/v3/channels`

Filter parameters (exactly one required):
| Parameter | Description |
|-----------|-------------|
| `id` | Channel ID(s), comma-separated |
| `forHandle` | YouTube handle (without `@`) |
| `forUsername` | Legacy username |
| `mine` | Authenticated user's channel (OAuth) |

**Resolution strategy by URL format:**
| URL Format | Strategy |
|------------|----------|
| `/channel/UCxxxx` | Extract channelId directly (0 API calls) |
| `/@handle` | `channels.list?forHandle=handle` (1 unit) |
| `/user/Username` | `channels.list?forUsername=Username` (1 unit) |
| `/c/CustomName` | Try `forHandle`, then `forUsername` (1-2 units) |

### 2. Uploads Playlist Trick (UC → UU)

Every YouTube channel has an auto-generated "uploads" playlist. The playlist ID = channelId with `UC` replaced by `UU`.

The scanner reads the playlist ID via `channels.list?part=contentDetails` → `contentDetails.relatedPlaylists.uploads`.

### 3. Quota Costs

The numbers below are planning estimates from the original prototype. The in-memory counter only measures the current server process.

| Endpoint | Cost | maxResults |
|----------|------|-----------|
| `channels.list` | **1 unit** | N/A |
| `playlistItems.list` | **1 unit** | 50 |
| `videos.list` | **1 unit** | 50 IDs |
| `commentThreads.list` | **1 unit** | 100 |
| `search.list` | **100 units** | 50 |

### 4. Video Statistics in Bulk

`videos.list` accepts up to **50 video IDs** comma-separated. Cost: 1 unit per call regardless of ID count. Use `part=snippet,statistics`.

### 5. Comments

`commentThreads.list` with `order=relevance` or `order=time`. Cannot combine — need 2 separate requests. `maxResults` max is 100. Pagination via `nextPageToken`.

### 6. Efficient Data Flow

For a channel with 200 videos:
- Channel resolution: 1 unit
- Video IDs (4 pages × 50): 4 units
- Video stats (4 batches × 50): 4 units
- Per-video comments (2 requests × 1 unit): 2 units per video
- **Total for full scan + 1 video analysis: ~11 units**

---

## Model boundary

The private scanner posts indexed comment text to OpenRouter and asks for a JSON object with one classification per index. The only model-specific code is in [ai.ts](../src/lib/ai.ts). A new provider must satisfy the [parser contract](../src/lib/classification.ts) and its [tests](../tests/classification.test.mts).

A score needs a complete sample. With a missing row there is no way to tell whether the model skipped a general comment or an appointment request. With duplicate rows, even a batch of the expected length can overcount one viewer. The parser checks both conditions and restores input order before any totals are computed.

## URL Formats

### Channel URLs
- `youtube.com/@handle`
- `youtube.com/channel/UCxxxx`
- `youtube.com/c/CustomName`
- `youtube.com/user/Username`
- Just `@handle`

### Video URLs
- `youtube.com/watch?v=VIDEO_ID`
- `youtu.be/VIDEO_ID`
- `youtube.com/embed/VIDEO_ID`
- `youtube.com/shorts/VIDEO_ID`
- `youtube.com/live/VIDEO_ID`
- With params: `?v=ID&t=123&list=PLxxx`

Video IDs are always 11 characters: `[A-Za-z0-9_-]`
