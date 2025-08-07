import { json } from '@sveltejs/kit';

export async function POST({ request }) {
	try {
		const { lat, lng, timeRange } = await request.json();
		
		const today = new Date();
		let numDays;
		
		switch(timeRange) {
			case 'recent':
				numDays = 365;
				break;
			case 'decade':
				numDays = 365;
				break;
			case 'climate':
				numDays = 365;
				break;
			default:
				numDays = 365;
		}
		
		const dates = [];
		const temperatures = [];
		const baseTemp = 15 - Math.abs(lat) / 90 * 30;
		
		for (let i = numDays; i >= 0; i--) {
			const date = new Date(today - i * 24 * 60 * 60 * 1000);
			const dateStr = date.toISOString().split('T')[0];
			dates.push(dateStr);
			
			const seasonalEffect = Math.sin((365 - i) / 365 * 2 * Math.PI) * 10;
			const randomVariation = (Math.random() - 0.5) * 5;
			const trendEffect = (numDays - i) / numDays * 2;
			
			const temp = baseTemp + seasonalEffect + randomVariation + trendEffect;
			temperatures.push(Math.round(temp * 10) / 10);
		}
		
		try {
			const endDate = today.toISOString().split('T')[0];
			const startDate = new Date(today - numDays * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
			
			const url = `https://archive-api.open-meteo.com/v1/era5?latitude=${lat}&longitude=${lng}&start_date=${startDate}&end_date=${endDate}&daily=temperature_2m_mean,temperature_2m_max,temperature_2m_min&timezone=GMT`;
			
			const response = await fetch(url);
			if (response.ok) {
				const data = await response.json();
				if (data.daily?.temperature_2m_mean && data.daily?.time) {
					return json({
						dates: data.daily.time,
						temperatures: data.daily.temperature_2m_mean,
						source: 'Open-Meteo ERA5'
					});
				}
			}
		} catch (e) {
			console.error('Error fetching time series from Open-Meteo:', e);
		}
		
		return json({
			dates,
			temperatures,
			source: 'Simulated'
		});
		
	} catch (error) {
		console.error('Error in timeseries API:', error);
		return json({ error: 'Failed to fetch time series data' }, { status: 500 });
	}
}