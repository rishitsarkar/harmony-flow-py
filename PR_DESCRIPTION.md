Github Issue: #NUM _(replace NUM with Github issue number)_

### Description

This PR adds URL parameter synchronization for map viewport state (zoom level and center coordinates). When users zoom or pan to a specific location on the map and share the URL, recipients will now see the exact same map view, similar to how the date parameter already works.

### Overview of work done

- Added `getViewFromURL()` function to read `zoom`, `lon`, and `lat` query parameters on initial page load
- Added `replaceViewInURL()` function to sync current map view to URL using `history.replaceState` (avoids polluting browser history)
- Modified map initialization to use view parameters from URL instead of hardcoded defaults (`center: [0, 0], zoom: 2`)
- Extended `URLSyncConfig` interface to include `zoom`, `lon`, and `lat` fields
- Updated `pushStateToURL()` to preserve view parameters during date navigation
- Added `moveend` event listener to automatically update URL parameters when user pans or zooms the map
- View parameters use appropriate precision: zoom (2 decimal places), lon/lat (5 decimal places)

### Overview of verification done

- Manually tested map initialization with URL parameters
- Verified pan and zoom operations update URL correctly
- Confirmed date navigation preserves current map view in URL
- Tested URL sharing: copied URL while zoomed to specific location and opened in new tab to verify same view appears
- Verified backward/forward browser navigation still works correctly
- Confirmed fallback behavior when URL parameters are missing (defaults to zoom: 2, center: [0, 0])

### Overview of integration done

- Tested in local development environment with `npm run dev`
- Verified URL format: `?year=2026&month=6&day=4&zoom=5.50&lon=-87.34567&lat=23.12345`
- Confirmed all existing functionality (date navigation, flow visualization, layer rendering) remains intact
- No conflicts with existing URL state management for date parameters

## PR checklist:

* [x] Linted
* [ ] Updated unit tests
* [ ] Updated changelog
* [x] Integration testing

_See [Pull Request Review Checklist](../CONTRIBUTING.md#reviewing) for pointers on reviewing this pull request_
