import { json } from '@sveltejs/kit';

const NOAA_API_TOKEN = process.env.NOAA_API_TOKEN || '';

export async function POST({ request }) {
	try {
		const { bounds, timeRange } = await request.json();
		const [[south, west], [north, east]] = bounds;
		
		const today = new Date();
		let startDate, endDate;
		endDate = today.toISOString().split('T')[0];
		
		switch(timeRange) {
			case 'recent':
				startDate = new Date(today - 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
				break;
			case 'decade':
				startDate = new Date(today - 3650 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
				break;
			case 'climate':
				startDate = new Date(today - 10950 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
				break;
			default:
				startDate = '1980-01-01';
		}
		
		const mockStations = [];
		const numStations = 20 + Math.floor(Math.random() * 30);
		
		for (let i = 0; i < numStations; i++) {
			const lat = south + Math.random() * (north - south);
			const lng = west + Math.random() * (east - west);
			const baseTemp = 15 - Math.abs(lat) / 90 * 30;
			const temp = baseTemp + (Math.random() - 0.5) * 20;
			const anomaly = (Math.random() - 0.5) * 4;
			
			mockStations.push({
				id: `GHCND:US${String(i).padStart(8, '0')}`,
				name: `Climate Station ${i}`,
				latitude: lat,
				longitude: lng,
				temperature: Math.round(temp * 10) / 10,
				anomaly: Math.round(anomaly * 10) / 10,
				elevation: Math.floor(Math.random() * 2000),
				dataQuality: Math.random() > 0.1 ? 'GOOD' : 'PARTIAL'
			});
		}
		
		if (NOAA_API_TOKEN) {
			try {
				const headers = {
					'token': NOAA_API_TOKEN
				};
				
				const stationsUrl = `https://www.ncei.noaa.gov/cdo-web/api/v2/stations?extent=${south},${west},${north},${east}&limit=50`;
				const response = await fetch(stationsUrl, { headers });
				
				if (response.ok) {
					const data = await response.json();
					if (data.results && data.results.length > 0) {
						const realStations = data.results.map(station => ({
							id: station.id,
							name: station.name,
							latitude: station.latitude,
							longitude: station.longitude,
							temperature: null,
							anomaly: null,
							elevation: station.elevation,
							dataQuality: 'REAL'
						}));
						
						return json({ 
							stations: realStations,
							source: 'NOAA',
							cached: false 
						});
					}
				}
			} catch (e) {
				console.error('NOAA API error:', e);
			}
		}
		
		return json({ 
			stations: mockStations,
			source: 'MOCK',
			cached: true,
			note: 'Using simulated data. Set NOAA_API_TOKEN environment variable for real data.'
		});
		
	} catch (error) {
		console.error('Error in NOAA API:', error);
		return json({ error: 'Failed to fetch NOAA data' }, { status: 500 });
	}
}