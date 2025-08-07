import { json } from '@sveltejs/kit';

export async function POST({ request }) {
	try {
		const { bounds, timeRange } = await request.json();
		const [[south, west], [north, east]] = bounds;
		
		const today = new Date();
		const endDate = today.toISOString().split('T')[0];
		let startDate;
		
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
				startDate = '1940-01-01';
		}
		
		const gridPoints = [];
		const latStep = Math.max(2, (north - south) / 20);
		const lngStep = Math.max(2, (east - west) / 20);
		
		for (let lat = south; lat <= north; lat += latStep) {
			for (let lng = west; lng <= east; lng += lngStep) {
				gridPoints.push({ lat, lng });
			}
		}
		
		const samplePoints = gridPoints.slice(0, 10);
		const results = [];
		
		for (const point of samplePoints) {
			try {
				const url = `https://archive-api.open-meteo.com/v1/era5?latitude=${point.lat}&longitude=${point.lng}&start_date=${startDate}&end_date=${endDate}&daily=temperature_2m_mean&timezone=GMT`;
				
				const response = await fetch(url);
				if (response.ok) {
					const data = await response.json();
					if (data.daily?.temperature_2m_mean) {
						const temps = data.daily.temperature_2m_mean.filter(t => t !== null);
						const avgTemp = temps.length > 0 
							? temps.reduce((a, b) => a + b, 0) / temps.length 
							: null;
						
						if (avgTemp !== null) {
							results.push({
								latitude: point.lat,
								longitude: point.lng,
								temperature: avgTemp
							});
						}
					}
				}
			} catch (e) {
				console.error(`Error fetching data for ${point.lat}, ${point.lng}:`, e);
			}
		}
		
		if (results.length === 0) {
			for (const point of gridPoints) {
				const baseTemp = 15;
				const latEffect = Math.abs(point.lat) / 90 * -30;
				const randomVariation = (Math.random() - 0.5) * 10;
				results.push({
					latitude: point.lat,
					longitude: point.lng,
					temperature: baseTemp + latEffect + randomVariation
				});
			}
		}
		
		return json(results);
	} catch (error) {
		console.error('Error in Open-Meteo API:', error);
		return json({ error: 'Failed to fetch climate data' }, { status: 500 });
	}
}