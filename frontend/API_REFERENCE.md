# Harmony Flow API Quick Reference

## Collection IDs

| Collection | Concept ID | Shortname |
|------------|------------|-----------|
| OSCAR NRT | C1241042623-POCLOUD | OSCAR_L4_OC_NRT_V2.0 |
| OSCAR FINAL | C1443750738-POCLOUD | OSCAR_L4_OC_FINAL_V2.0 |
| OSCAR INTERIM | C2491756286-POCLOUD | OSCAR_L4_OC_INTERIM_V2.0 |

## Variable Options

| Type | Variables | Description |
|------|-----------|-------------|
| u/v | u, v | Surface current velocity components |
| ug/vg | ug, vg | Geostrophic current velocity components |

## Harmony API Endpoints

### Submit Flow Texture Request

**Endpoint**: `POST /ogc-api-coverages/1.0.0/collections/parameter_vars/coverage/rangeset`

**Full URL Template**:
```
https://harmony.{venue}.earthdata.nasa.gov/{collection_id}/ogc-api-coverages/1.0.0/collections/parameter_vars/coverage/rangeset?forceAsync=true&granuleName={granuleName}&format=image/png&variable={var1}&variable={var2}
```

**Example**:
```
https://harmony.uat.earthdata.nasa.gov/C1241042623-POCLOUD/ogc-api-coverages/1.0.0/collections/parameter_vars/coverage/rangeset?forceAsync=true&granuleName=OSCAR_L4_OC_NRT_V2.0_20260604&format=image/png&variable=u&variable=v
```

**Query Parameters**:
- `forceAsync=true` - Force asynchronous processing
- `granuleName={name}` - Specific granule to process
- `format=image/png` - Output format
- `variable={var}` - Variable to include (repeat for multiple)

**Response**:
```json
{
  "jobID": "abc123-def456-ghi789",
  "status": "running",
  "message": "The job is being processed",
  "progress": 0,
  "createdAt": "2026-07-22T17:00:00Z",
  "updatedAt": "2026-07-22T17:00:00Z",
  "request": "...",
  "numInputGranules": 1
}
```

### Check Job Status

**Endpoint**: `GET /jobs/{jobID}`

**Full URL Template**:
```
https://harmony.{venue}.earthdata.nasa.gov/jobs/{jobID}
```

**Example**:
```
https://harmony.uat.earthdata.nasa.gov/jobs/abc123-def456-ghi789
```

**Response (Running)**:
```json
{
  "jobID": "abc123-def456-ghi789",
  "status": "running",
  "message": "Processing data",
  "progress": 45,
  "createdAt": "2026-07-22T17:00:00Z",
  "updatedAt": "2026-07-22T17:00:30Z"
}
```

**Response (Successful)**:
```json
{
  "jobID": "abc123-def456-ghi789",
  "status": "successful",
  "message": "The job has completed successfully",
  "progress": 100,
  "createdAt": "2026-07-22T17:00:00Z",
  "updatedAt": "2026-07-22T17:01:15Z",
  "links": [
    {
      "href": "https://harmony.uat.earthdata.nasa.gov/service-results/harmony-uat/public/harmony_example/abc123/output.png",
      "rel": "data",
      "type": "image/png",
      "title": "output.png"
    }
  ]
}
```

**Response (Failed)**:
```json
{
  "jobID": "abc123-def456-ghi789",
  "status": "failed",
  "message": "Error: Granule not found",
  "progress": 0,
  "createdAt": "2026-07-22T17:00:00Z",
  "updatedAt": "2026-07-22T17:00:15Z"
}
```

## Status Values

| Status | Description |
|--------|-------------|
| `accepted` | Job has been accepted |
| `running` | Job is currently processing |
| `successful` | Job completed successfully |
| `failed` | Job failed with an error |
| `canceled` | Job was canceled |
| `paused` | Job is paused |

## Granule Name Format

**Template**: `{SHORTNAME}_{YYYYMMDD}`

**Examples**:
- `OSCAR_L4_OC_NRT_V2.0_20260604`
- `OSCAR_L4_OC_FINAL_V2.0_20250115`
- `OSCAR_L4_OC_INTERIM_V2.0_20240320`

## CMR API (Future Integration)

### Search Granules

**Endpoint**: `GET /search/granules.json`

**Full URL**:
```
https://cmr.earthdata.nasa.gov/search/granules.json?collection_concept_id={collection_id}&temporal={date}
```

**Example**:
```
https://cmr.earthdata.nasa.gov/search/granules.json?collection_concept_id=C1241042623-POCLOUD&temporal=2026-06-04
```

**Response**:
```json
{
  "feed": {
    "entry": [
      {
        "title": "OSCAR_L4_OC_NRT_V2.0_20260604",
        "id": "G1234567890-POCLOUD",
        "time_start": "2026-06-04T00:00:00.000Z",
        "time_end": "2026-06-04T23:59:59.999Z"
      }
    ]
  }
}
```

## Authentication

All requests require Earthdata authentication:

**Method 1: Cookie-based (Browser)**
- User logs in to Earthdata
- Cookies automatically sent with requests
- Used in frontend implementation

**Method 2: Bearer Token**
```
Authorization: Bearer {earthdata_token}
```

**Method 3: Basic Auth**
```
Authorization: Basic {base64(username:password)}
```

## CORS Headers

Harmony responses include CORS headers:
```
Access-Control-Allow-Origin: *
Access-Control-Allow-Methods: GET, POST, OPTIONS
Access-Control-Allow-Headers: Authorization, Content-Type
```

PNG outputs also support cross-origin:
```
Access-Control-Allow-Origin: *
```

## Rate Limits

- No official rate limits documented
- Recommended: Max 10 concurrent jobs per user
- Poll interval: 2-5 seconds recommended

## Error Codes

| Code | Meaning |
|------|---------|
| 200 | Success |
| 400 | Bad Request (invalid parameters) |
| 401 | Unauthorized (authentication required) |
| 404 | Not Found (collection/granule doesn't exist) |
| 500 | Internal Server Error |
| 503 | Service Unavailable |

## Code Examples

### JavaScript/TypeScript (Frontend)

```typescript
// Submit request
const response = await fetch(
  `https://harmony.uat.earthdata.nasa.gov/C1241042623-POCLOUD/ogc-api-coverages/1.0.0/collections/parameter_vars/coverage/rangeset?forceAsync=true&granuleName=OSCAR_L4_OC_NRT_V2.0_20260604&format=image/png&variable=u&variable=v`,
  { credentials: 'include' }
);
const job = await response.json();

// Poll for completion
while (true) {
  const statusRes = await fetch(
    `https://harmony.uat.earthdata.nasa.gov/jobs/${job.jobID}`,
    { credentials: 'include' }
  );
  const status = await statusRes.json();
  
  if (status.status === 'successful') {
    const pngUrl = status.links.find(l => l.type === 'image/png').href;
    console.log('PNG ready:', pngUrl);
    break;
  } else if (status.status === 'failed') {
    throw new Error(status.message);
  }
  
  await new Promise(r => setTimeout(r, 2000));
}
```

### Python

```python
import requests
import time

# Submit request
response = requests.get(
    'https://harmony.uat.earthdata.nasa.gov/C1241042623-POCLOUD'
    '/ogc-api-coverages/1.0.0/collections/parameter_vars/coverage/rangeset',
    params={
        'forceAsync': 'true',
        'granuleName': 'OSCAR_L4_OC_NRT_V2.0_20260604',
        'format': 'image/png',
        'variable': ['u', 'v']
    },
    auth=('username', 'password')
)
job = response.json()

# Poll for completion
while True:
    status_response = requests.get(
        f'https://harmony.uat.earthdata.nasa.gov/jobs/{job["jobID"]}',
        auth=('username', 'password')
    )
    status = status_response.json()
    
    if status['status'] == 'successful':
        png_url = next(l['href'] for l in status['links'] if l['type'] == 'image/png')
        print(f'PNG ready: {png_url}')
        break
    elif status['status'] == 'failed':
        raise Exception(status['message'])
    
    time.sleep(2)
```

### cURL

```bash
# Submit request
curl -X GET 'https://harmony.uat.earthdata.nasa.gov/C1241042623-POCLOUD/ogc-api-coverages/1.0.0/collections/parameter_vars/coverage/rangeset?forceAsync=true&granuleName=OSCAR_L4_OC_NRT_V2.0_20260604&format=image/png&variable=u&variable=v' \
  -u username:password

# Check status
curl -X GET 'https://harmony.uat.earthdata.nasa.gov/jobs/{jobID}' \
  -u username:password
```

## Testing Endpoints

| Environment | Base URL |
|-------------|----------|
| UAT | https://harmony.uat.earthdata.nasa.gov |
| Production | https://harmony.earthdata.nasa.gov |
| Local | http://localhost:3000 |

## Resources

- [Harmony Documentation](https://harmony.earthdata.nasa.gov/docs)
- [Earthdata Search](https://search.earthdata.nasa.gov)
- [CMR API Documentation](https://cmr.earthdata.nasa.gov/search/site/docs/search/api.html)
- [OSCAR Dataset](https://podaac.jpl.nasa.gov/dataset/OSCAR_L4_OC_NRT_V2.0)
