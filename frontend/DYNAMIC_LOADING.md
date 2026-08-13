# Dynamic Data Loading Features

This document describes the new dynamic data loading features added to the Harmony Flow frontend demo.

## Overview

The frontend now supports dynamically generating ocean current PNG textures via the Harmony API, instead of relying solely on pre-generated static files. This enables users to visualize data for any date and collection without requiring manual data preparation.

## Features Implemented

### 1. Collection Selection
Users can choose between three OSCAR collections:
- **OSCAR NRT** (Near Real-Time) - `C1241042623-POCLOUD`
- **OSCAR FINAL** - `C1443750738-POCLOUD`
- **OSCAR INTERIM** - `C2491756286-POCLOUD`

The collection selector appears in the top-right corner of the map interface.

### 2. Variable Selection
Users can choose between two variable types:
- **Surface Currents (u/v)** - Eastward (u) and Northward (v) surface current velocities
- **Geostrophic Currents (ug/vg)** - Geostrophic components of ocean currents

### 3. Granule Name Lookup
The system automatically generates granule names based on the selected collection and date. Format: `{SHORTNAME}_{YYYYMMDD}`

Example: `OSCAR_L4_OC_NRT_V2.0_20260604`

### 4. Asynchronous API Requests
When a date is requested that doesn't have a local static file:
1. The system submits an async request to Harmony
2. Polls the job status every 2 seconds
3. Shows progress indicator with current status
4. Loads the PNG when the job completes

API endpoint format:
```
https://harmony.uat.earthdata.nasa.gov/{collection_id}/ogc-api-coverages/1.0.0/collections/parameter_vars/coverage/rangeset?forceAsync=true&granuleName={granuleName}&format=image/png&variable={var1}&variable={var2}
```

### 5. PNG Caching System
The application implements a persistent cache using localStorage:

**Cache Key Format**: `{collection_id}:{date}:{variables}`

**Features**:
- Survives page refreshes
- Automatic cache validation (checks if URLs are still valid)
- Cache miss handling (regenerates expired PNGs)
- Manual cache clearing via `pngCache.clear()`

**Cache Structure**:
```json
{
  "version": 1,
  "entries": {
    "C1241042623-POCLOUD:2026-06-04:u_v": {
      "url": "https://harmony.uat.earthdata.nasa.gov/...",
      "timestamp": 1721689234567
    }
  }
}
```

## Usage

### Development Mode
The application first attempts to load from local static files in `/public` directory. If not found, it falls back to dynamic generation via Harmony API.

### Running the Demo

1. **Install dependencies**:
```bash
cd frontend
npm install
```

2. **Start development server**:
```bash
npm run dev
```

3. **Access the application**:
Open http://localhost:5173 in your browser

4. **Authenticate with Earthdata** (if using dynamic loading):
You'll need to be logged into Earthdata (credentials are sent via cookies)

### User Interface

**Controls (Top Right)**:
- **Collection Selector**: Choose between NRT, FINAL, or INTERIM
- **Variable Selector**: Choose between u/v or ug/vg

**Time Navigator (Bottom Center)**:
- **Previous/Next buttons**: Navigate through available dates
- **Date Display**: Shows current date in readable format

**Status Indicator (Center)**:
Appears during data loading with:
- Title (e.g., "Generating Texture")
- Status message (e.g., "Processing... 45%")
- Progress bar

## API Reference

### HarmonyClient

```typescript
const client = new HarmonyClient('uat' | 'prod');

// Submit request and wait for completion
const pngUrl = await client.generateTexture(
    collectionId,
    granuleName,
    variables,
    (progress, message) => {
        console.log(`${progress}%: ${message}`);
    }
);
```

### PNGCache

```typescript
const cache = new PNGCache();

// Get from cache
const url = cache.get(collectionId, date, variables);

// Save to cache
cache.set(collectionId, date, variables, url);

// Verify URL is still valid
const isValid = await cache.verify(url);

// Clear cache
cache.clear();
```

### GranuleLookup

```typescript
// Generate granule name
const name = GranuleLookup.generateGranuleName('OSCAR_L4_OC_NRT_V2.0', '2026-06-04');
// Returns: 'OSCAR_L4_OC_NRT_V2.0_20260604'

// Find granule via CMR (stub implementation)
const granuleName = await GranuleLookup.findGranule(collectionId, '2026-06-04');
```

## Configuration

### Changing Harmony Venue

Edit `src/main.ts`:
```typescript
const harmonyClient = new HarmonyClient('prod'); // or 'uat'
```

### Adding New Collections

Edit `src/harmony-api.ts`:
```typescript
export const OSCAR_COLLECTIONS: Record<string, CollectionConfig> = {
    // ... existing collections
    newcollection: {
        id: 'C1234567890-PROVIDER',
        name: 'New Collection',
        shortname: 'NEW_COLLECTION_V1.0'
    }
};
```

### Adding New Variable Types

Edit `src/harmony-api.ts`:
```typescript
export const VARIABLE_TYPES: Record<string, VariableConfig> = {
    // ... existing types
    'custom': { 
        name: 'Custom Variables (x/y)', 
        variables: ['x', 'y'] 
    }
};
```

## Troubleshooting

### "Failed to load data" Error
- Check browser console for detailed error messages
- Verify you're authenticated with Earthdata
- Confirm the collection ID and date are valid
- Check network tab for failed API requests

### Cache Not Working
- Check browser's localStorage quota (default: 5-10MB)
- Try clearing cache: `pngCache.clear()` in console
- Verify localStorage is enabled in browser settings

### CORS Issues
If you see CORS errors:
- Harmony responses should include proper CORS headers
- The PNG URLs should be accessible via cross-origin requests
- Check that `credentials: 'include'` is set in fetch calls

## Testing

### Test with Static Files
Place PNG files in `/public` with naming convention:
```
OSCAR_L4_OC_NRT_V2.0_{YYYY-MM-DD}_{variables}.png
```

### Test Dynamic Loading
1. Select a date without a static file
2. System will show status indicator
3. Check browser console for API requests
4. Verify PNG loads after job completes

### Test Caching
1. Load a date (watch first request)
2. Navigate away and back to same date
3. Should load instantly from cache
4. Check console for "Using cached PNG" message

## Performance Considerations

- **First Load**: 30-60 seconds (Harmony processing time)
- **Cached Load**: < 1 second
- **Cache Size**: ~50-100 entries before hitting localStorage limits
- **Poll Interval**: 2 seconds (configurable in HarmonyClient)

## Future Enhancements

Potential improvements:
1. **CMR Integration**: Query actual granule names from CMR API
2. **IndexedDB**: Use IndexedDB instead of localStorage for larger cache
3. **Preloading**: Prefetch adjacent dates in background
4. **Service Worker**: Offline caching via service workers
5. **Batch Requests**: Submit multiple dates at once
6. **WebSocket**: Real-time job status updates

## Security Notes

- Authentication is handled via Earthdata cookies
- No API keys or credentials stored in frontend code
- Cache URLs may expire after certain period
- Automatic cache validation prevents using dead links
