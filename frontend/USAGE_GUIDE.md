# Usage Guide - Dynamic API Loading

## Quick Start

Now the site can dynamically pull data from the Harmony API for any date! Here's how to use it:

### **Option 1: Navigate to Dates Without Static Files**

The easiest way to test the API is to navigate to dates that don't have local PNG files.

**Available dates now include:**
- 2026-05-29 to 2026-06-04 (have static files)
- **2026-06-05 to 2026-06-12** (will use Harmony API) ⭐

**Steps:**
1. Start the dev server: `npm run dev`
2. Open http://localhost:5173
3. Use the time navigator (bottom center) to navigate to **June 5 or later**
4. Watch the status indicator appear showing API progress
5. Once complete, the data will load and be cached for future use

### **Option 2: Force API Mode (Ignore Static Files)**

Want to use the Harmony API even when static files exist? Use the new toggle:

**Steps:**
1. Look at the **top-right controls** panel
2. Find the **"Data Source"** toggle (third control)
3. Click the toggle to switch from "Static Files" to **"Harmony API"**
4. Now navigate to ANY date - it will always use the API
5. Toggle back to "Static Files" for faster local development

### **What You'll See When Using the API**

When the Harmony API is called, you'll see:

1. **Status Indicator** (center of screen):
   - Title: "Generating Texture"
   - Message showing progress: "Processing... 45%"
   - Green progress bar

2. **Console Messages**:
   - "Job submitted: {jobID}"
   - Polling updates every 2 seconds
   - "PNG ready: {url}"
   - "Using cached PNG: {url}" (on subsequent loads)

3. **Network Tab** (DevTools):
   - POST/GET to `/ogc-api-coverages/.../rangeset`
   - Multiple GET requests to `/jobs/{jobID}`
   - Final GET to download PNG

### **Expected Timing**

- **First load** (API call): 30-60 seconds
- **Cached load**: < 1 second (instant)
- **Static file load**: < 1 second (instant)

### **How the System Chooses Data Source**

```
Is "Force API Mode" enabled?
    │
    ├─ YES → Always use Harmony API
    │        └─> Check cache → Call API if needed
    │
    └─ NO → Check for static file first
            │
            ├─ File exists? → Use static file
            │
            └─ File missing? → Use Harmony API
                              └─> Check cache → Call API if needed
```

## Controls Reference

### Top-Right Panel

**1. Collection Selector**
- OSCAR NRT (default)
- OSCAR FINAL
- OSCAR INTERIM

**2. Variable Selector**
- Surface Currents (u/v) (default)
- Geostrophic Currents (ug/vg)

**3. Data Source Toggle** ⭐ NEW
- OFF (default): Static Files
- ON: Harmony API

### Bottom-Center Panel

**Time Navigator**
- ◀ Previous date
- Current date display
- ▶ Next date

## Testing Checklist

### Test Static Files (Fast)
- [ ] Ensure toggle is OFF (shows "Static Files")
- [ ] Navigate to 2026-06-01, 2026-06-02, etc.
- [ ] Should load instantly with no API calls

### Test API with New Dates (Slow first time)
- [ ] Ensure toggle is OFF
- [ ] Navigate to **2026-06-05** or later
- [ ] Watch status indicator appear
- [ ] Wait for generation (30-60s)
- [ ] Verify particles render correctly
- [ ] Navigate away and back
- [ ] Should load instantly from cache

### Test Force API Mode
- [ ] Turn toggle ON (shows "Harmony API")
- [ ] Navigate to 2026-06-01 (has static file)
- [ ] Should still call API despite static file existing
- [ ] Watch status indicator
- [ ] Verify API is being called in Network tab

### Test Cache
- [ ] Load a date via API
- [ ] Open browser console
- [ ] Type: `JSON.parse(localStorage.getItem('harmony-flow-png-cache'))`
- [ ] Should see cached entry with URL and timestamp
- [ ] Navigate away and back to same date
- [ ] Console should show "Using cached PNG"

### Test Different Collections/Variables
- [ ] Change collection to "OSCAR FINAL"
- [ ] Enable API mode
- [ ] Navigate to a date
- [ ] Should request from FINAL collection
- [ ] Change variables to "ug/vg"
- [ ] Navigate to a date
- [ ] Should request ug and vg variables

## Troubleshooting

### "Failed to load data" Error

**Possible causes:**
1. Not authenticated with Earthdata
2. Date/granule doesn't exist in collection
3. Harmony service temporarily unavailable
4. Network connectivity issues

**Solutions:**
- Check browser console for detailed error
- Verify you're logged into Earthdata
- Try a different date
- Check if UAT Harmony is operational

### API Not Being Called

**Check:**
- [ ] Is the date you selected beyond 2026-06-04?
- [ ] Is "Force API Mode" toggle ON?
- [ ] Open Network tab in DevTools to see requests
- [ ] Check console for "Using cached PNG" message

### Very Slow Loading

**Normal for first load:**
- Harmony processing takes 30-60 seconds
- Progress bar should show activity
- Subsequent loads will be instant (cached)

**If stuck:**
- Check Network tab for failed requests
- Look for 401/403 errors (authentication)
- Check console for error messages

### Cache Not Working

**Clear and retry:**
```javascript
// In browser console:
pngCache.clear()
localStorage.clear()
```

Then reload page and try again.

## Authentication

The Harmony API requires Earthdata authentication. Your browser handles this automatically via cookies.

**To authenticate:**
1. Visit https://harmony.uat.earthdata.nasa.gov
2. Log in with your Earthdata credentials
3. Return to the demo site
4. Try loading a date via API

**Check authentication:**
- Open DevTools → Application → Cookies
- Look for cookies from `.earthdata.nasa.gov`
- Should see session cookies if logged in

## Advanced Usage

### View Cache in Console

```javascript
// See all cached URLs
const cache = JSON.parse(localStorage.getItem('harmony-flow-png-cache'));
console.table(cache.entries);
```

### Clear Cache

```javascript
pngCache.clear();
// or
localStorage.removeItem('harmony-flow-png-cache');
```

### Force Regenerate Specific Date

```javascript
// Turn on API mode
forceApiMode = true;

// Clear cache for specific date
const cache = JSON.parse(localStorage.getItem('harmony-flow-png-cache'));
delete cache.entries['C1241042623-POCLOUD:2026-06-05:u_v'];
localStorage.setItem('harmony-flow-png-cache', JSON.stringify(cache));

// Navigate to date - will regenerate
```

### Change Harmony Venue

Edit `src/main.ts`:
```typescript
const harmonyClient = new HarmonyClient('prod'); // or 'uat'
```

Then rebuild: `npm run build`

## Summary

**Two ways to use the API:**

1. **Automatic** (default): Navigate to dates without static files (June 5+)
2. **Manual**: Enable "Force API Mode" toggle to always use API

**Benefits:**
- Access any date in the collection
- No need to pre-generate PNGs
- Results are cached for fast reuse
- Seamless fallback to static files when available

**Performance:**
- First load: 30-60 seconds (API processing)
- Cached: < 1 second (instant)
- Static files: < 1 second (instant)

Enjoy exploring ocean currents dynamically! 🌊
