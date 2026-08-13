#!/usr/bin/env node

// Test script for Harmony API calls
// Usage: node test-harmony.mjs <username> <password> <date>
// Example: node test-harmony.mjs myuser mypass 2026-06-02

const args = process.argv.slice(2);
const username = args[0] || 'YOUR_USERNAME';
const password = args[1] || 'YOUR_PASSWORD';
const dateStr = args[2] || '2026-06-02';

const collectionId = 'C1241042623-POCLOUD'; // OSCAR NRT
const variables = ['u', 'v'];

// Build URL
const baseUrl = 'https://harmony.uat.earthdata.nasa.gov';
const url = new URL(
    `${baseUrl}/${collectionId}/ogc-api-coverages/1.0.0/collections/parameter_vars/coverage/rangeset`
);

url.searchParams.set('forceAsync', 'true');
url.searchParams.set('subset', `time("${dateStr}T00:00:00Z":"${dateStr}T23:59:59Z")`);
url.searchParams.set('maxResults', '1');
url.searchParams.set('format', 'image/png');
url.searchParams.set('variable', variables[0]);
url.searchParams.append('variable', variables[1]);

console.log('=== HARMONY API REQUEST ===');
console.log('URL:', url.toString());
console.log('Collection:', collectionId);
console.log('Date:', dateStr);
console.log('Variables:', variables.join(', '));
console.log('\n');

// Make request
const authHeader = 'Basic ' + Buffer.from(`${username}:${password}`).toString('base64');

fetch(url.toString(), {
    method: 'GET',
    headers: {
        'Authorization': authHeader,
        'Accept': 'application/json'
    }
})
.then(response => {
    console.log('=== HARMONY API RESPONSE ===');
    console.log('Status:', response.status, response.statusText);
    console.log('Headers:', Object.fromEntries(response.headers.entries()));
    console.log('\n');
    
    if (!response.ok) {
        return response.text().then(body => {
            console.error('ERROR BODY:', body);
            throw new Error(`Request failed: ${response.status}`);
        });
    }
    
    return response.json();
})
.then(data => {
    console.log('=== RESPONSE BODY ===');
    console.log(JSON.stringify(data, null, 2));
    console.log('\n=== PARSED DATA ===');
    console.log('Job ID:', data.jobID);
    console.log('Status:', data.status);
    console.log('Progress:', data.progress);
    console.log('Message:', data.message);
    
    if (data.links) {
        console.log('\nLinks:');
        data.links.forEach((link, i) => {
            console.log(`  [${i}] ${link.rel}: ${link.href}`);
        });
    }
})
.catch(error => {
    console.error('\n=== ERROR ===');
    console.error(error.message);
    process.exit(1);
});
