# Architecture Overview

## System Components

```
┌─────────────────────────────────────────────────────────────────┐
│                         User Interface                           │
├─────────────────────────────────────────────────────────────────┤
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │
│  │  Collection  │  │  Variables   │  │     Time     │          │
│  │   Selector   │  │   Selector   │  │  Navigator   │          │
│  └──────────────┘  └──────────────┘  └──────────────┘          │
│                                                                  │
│  ┌──────────────────────────────────────────────────────┐      │
│  │           Status Indicator (Progress Bar)             │      │
│  └──────────────────────────────────────────────────────┘      │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                     Application Layer                            │
├─────────────────────────────────────────────────────────────────┤
│  main.ts                                                         │
│  ├── Map & View (OpenLayers)                                    │
│  ├── Flow Layer (Particle Visualization)                        │
│  ├── Data Tile Source (PNG → Tiles)                            │
│  ├── switchDate() - Date navigation                             │
│  └── buildControls() - UI initialization                        │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                        Data Layer                                │
├─────────────────────────────────────────────────────────────────┤
│  harmony-api.ts                                                  │
│  ├── HarmonyClient - API communication                          │
│  ├── PNGCache - Persistent storage                              │
│  └── GranuleLookup - Granule resolution                         │
└─────────────────────────────────────────────────────────────────┘
                              │
                ┌─────────────┴─────────────┐
                ▼                           ▼
┌─────────────────────────┐   ┌──────────────────────────┐
│   Static Files          │   │   Harmony API            │
│   /public/*.png         │   │   harmony.uat.nasa.gov   │
│   (Development)         │   │   (Production)           │
└─────────────────────────┘   └──────────────────────────┘
                                          │
                                          ▼
                              ┌──────────────────────────┐
                              │  harmony-flow Service    │
                              │  (Backend Processing)    │
                              └──────────────────────────┘
```

## Data Flow

### Scenario 1: Static File Available (Development)

```
User selects date
     │
     ▼
switchDate('2026-06-04')
     │
     ├─> Try HEAD /OSCAR_L4_OC_NRT_V2.0_2026-06-04_u_v.png
     │        │
     │        └─> ✓ 200 OK
     │
     └─> loadImageData(staticUrl)
              │
              └─> PNG loads into canvas
                       │
                       └─> DataTileSource converts to tiles
                                │
                                └─> Flow layer renders particles
```

### Scenario 2: Dynamic Generation Required

```
User selects date
     │
     ▼
switchDate('2026-07-10')
     │
     ├─> Try HEAD /OSCAR_...2026-07-10_u_v.png
     │        │
     │        └─> ✗ 404 Not Found
     │
     └─> loadPNGForDate('2026-07-10')
              │
              ├─> Check PNGCache
              │        │
              │        └─> Cache miss
              │
              ├─> GranuleLookup.findGranule()
              │        │
              │        └─> Generate: 'OSCAR_L4_OC_NRT_V2.0_20260710'
              │
              └─> HarmonyClient.generateTexture()
                       │
                       ├─> submitRequest()
                       │        │
                       │        └─> POST to Harmony OGC API
                       │                 │
                       │                 └─> Returns jobID
                       │
                       ├─> pollJob(jobID)
                       │        │
                       │        ├─> GET /jobs/{jobID} (every 2s)
                       │        │        │
                       │        │        ├─> status: "running" (progress: 20%)
                       │        │        ├─> status: "running" (progress: 45%)
                       │        │        ├─> status: "running" (progress: 78%)
                       │        │        └─> status: "successful"
                       │        │                 │
                       │        │                 └─> Extract PNG URL from links
                       │        │
                       │        └─> Return PNG URL
                       │
                       └─> PNGCache.set() - Store URL
                                │
                                └─> loadImageData(pngUrl)
                                         │
                                         └─> Same rendering pipeline as above
```

### Scenario 3: Cache Hit

```
User selects date (previously loaded)
     │
     ▼
switchDate('2026-06-04')
     │
     └─> loadPNGForDate('2026-06-04')
              │
              ├─> Check PNGCache
              │        │
              │        └─> ✓ Cache hit
              │
              ├─> Verify URL still valid
              │        │
              │        └─> HEAD request to cached URL
              │                 │
              │                 └─> ✓ 200 OK
              │
              └─> loadImageData(cachedUrl)
                       │
                       └─> Instant load!
```

## Module Dependencies

```
main.ts
├── OpenLayers (ol)
│   ├── Map, View, Layer
│   ├── DataTileSource
│   ├── Flow
│   └── Projection utilities
│
├── harmony-api.ts
│   ├── HarmonyClient
│   ├── PNGCache
│   ├── GranuleLookup
│   └── Config objects
│
└── style.css
    └── UI component styles

harmony-api.ts
├── Fetch API (native)
├── localStorage (native)
└── Type definitions
    ├── HarmonyJobResponse
    ├── CollectionConfig
    └── VariableConfig
```

## State Management

### Global State (main.ts)

```typescript
{
  currentData: Promise<CurrentData>,      // Current PNG data
  currentCollection: CollectionConfig,    // Selected collection
  currentVariables: VariableConfig,       // Selected variables
  flowLayer: Flow,                        // Active flow layer
  harmonyClient: HarmonyClient,          // API client instance
  pngCache: PNGCache,                    // Cache instance
  warmUpId: number | null                // Animation frame ID
}
```

### URL State

```
?year=2026&month=6&day=4
```

Synced with browser history for:
- Back/forward navigation
- Deep linking
- Bookmark support

### Cache State (localStorage)

```json
{
  "harmony-flow-png-cache": {
    "version": 1,
    "entries": {
      "C1241042623-POCLOUD:2026-06-04:u_v": {
        "url": "https://harmony.uat.earthdata.nasa.gov/...",
        "timestamp": 1721689234567
      }
    }
  }
}
```

## API Communication

### Request Flow

```
Frontend                    Harmony API                Backend Service
   │                           │                            │
   │─── Submit Request ───────>│                            │
   │   (OGC API endpoint)       │                            │
   │                            │─── Queue Job ────────────>│
   │<─── Return Job ID ─────────│                            │
   │                            │                            │
   │                            │                      [Processing]
   │                            │                            │
   │─── Poll Status ──────────>│                            │
   │<─── Status: running ───────│                            │
   │                            │                            │
   │    (wait 2 seconds)        │                            │
   │                            │                            │
   │─── Poll Status ──────────>│                            │
   │<─── Status: running ───────│                            │
   │                            │                            │
   │         ...                │                            │
   │                            │                            │
   │─── Poll Status ──────────>│                            │
   │<─── Status: successful ────│                            │
   │     + PNG URL              │                            │
   │                            │                            │
   │─── Download PNG ──────────────────────────────────────>│
   │<─── PNG Data ──────────────────────────────────────────│
```

### Error Handling Flow

```
Try static file
     │
     └─> 404
          │
          └─> Try dynamic generation
                   │
                   ├─> ✓ Success → Cache → Render
                   │
                   └─> ✗ Error
                         │
                         ├─> Show error message
                         ├─> Log to console
                         └─> Auto-dismiss after 5s
```

## Performance Optimizations

### 1. Lazy Loading
- PNGs loaded on-demand, not preloaded
- DataTileSource generates tiles as needed
- Flow layer opacity fade-in prevents jarring appearance

### 2. Caching Strategy
```
Check cache → Verify URL → Use or regenerate
     ↓
  O(1) lookup in localStorage
     ↓
  HEAD request validation (fast)
     ↓
  Either: instant load or regenerate
```

### 3. Progressive Enhancement
```
Static files (instant)
     ↓
  If not found
     ↓
Dynamic generation (30-60s)
     ↓
  Cache for future
```

### 4. Async Operations
- All I/O is non-blocking
- UI remains responsive during loading
- Progress indicators prevent user confusion

## Security Considerations

### Authentication
- Cookie-based (browser handles automatically)
- No credentials stored in code
- Relies on Earthdata session

### CORS
- Harmony API enables CORS
- PNG URLs support cross-origin
- No proxy required

### Cache Security
- URLs stored, not data
- localStorage is origin-bound
- No sensitive information cached

## Scalability

### Current Limitations
- Single job at a time
- localStorage ~5-10MB limit
- No concurrent requests

### Future Improvements
- Job queue for multiple dates
- IndexedDB for unlimited storage
- Batch API requests
- Service worker for offline support

## Testing Strategy

### Unit Tests (Future)
```typescript
describe('PNGCache', () => {
  test('stores and retrieves URLs');
  test('validates expired URLs');
  test('handles cache misses');
});

describe('HarmonyClient', () => {
  test('submits valid requests');
  test('polls until completion');
  test('handles job failures');
});
```

### Integration Tests
- Test full flow: selection → request → render
- Test cache hit/miss scenarios
- Test error handling paths

### E2E Tests
- Selenium/Playwright for UI interaction
- Network mocking for API responses
- Visual regression testing

## Monitoring & Debugging

### Browser Console
```javascript
// View current state
console.log({ currentCollection, currentVariables });

// View cache
console.log(pngCache);

// Force cache clear
pngCache.clear();

// Test API call
await harmonyClient.generateTexture(...);
```

### Network Tab
- Monitor API requests/responses
- Check timing for performance
- Verify CORS headers

### Performance Tab
- Measure frame rate
- Check memory usage
- Profile tile generation

## Deployment Checklist

- [ ] Update Harmony venue (uat → prod)
- [ ] Test with production collections
- [ ] Verify authentication works
- [ ] Check CORS configuration
- [ ] Test error scenarios
- [ ] Validate cache behavior
- [ ] Performance testing
- [ ] Browser compatibility
- [ ] Mobile responsiveness
- [ ] Documentation updated
