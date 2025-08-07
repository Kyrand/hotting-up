<script>
	import { onMount } from 'svelte';
	import { browser } from '$app/environment';
	import ClimateMap from '$lib/components/ClimateMap.svelte';
	import ClimateControls from '$lib/components/ClimateControls.svelte';
	
	let Chart;

	let mapCenter = $state([0, 0]);
	let mapZoom = $state(2);
	let selectedRegion = $state('world');
	let selectedColorScale = $state('blue-white-red');
	let selectedTileProvider = $state('osm');
	let selectedDataSource = $state('open-meteo');
	let selectedTimeRange = $state('recent');
	
	let heatmapData = $state([]);
	let stationData = $state([]);
	let selectedLocation = $state(null);
	let temperatureChart = $state(null);
	let chartContainer = $state(null);
	let isLoading = $state(false);
	let error = $state(null);

	onMount(async () => {
		if (browser) {
			// Import Chart.js only on client side
			const ChartModule = await import('chart.js/auto');
			Chart = ChartModule.default;
			
			// Generate mock data only on client
			generateMockData();
		}
		loadInitialData();
	});

	async function loadInitialData() {
		isLoading = true;
		error = null;
		try {
			await loadClimateData();
		} catch (e) {
			error = e.message;
			console.error('Error loading climate data:', e);
		} finally {
			isLoading = false;
		}
	}

	async function loadClimateData() {
		if (selectedDataSource === 'open-meteo' || selectedDataSource === 'combined') {
			await loadOpenMeteoData();
		}
		if (selectedDataSource === 'noaa' || selectedDataSource === 'combined') {
			await loadNOAAData();
		}
	}

	async function loadOpenMeteoData() {
		try {
			const response = await fetch('/api/climate/open-meteo', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					bounds: getRegionBounds(),
					timeRange: selectedTimeRange
				})
			});
			
			if (response.ok) {
				const data = await response.json();
				processOpenMeteoData(data);
			}
		} catch (e) {
			console.error('Error loading Open-Meteo data:', e);
		}
	}

	async function loadNOAAData() {
		try {
			const response = await fetch('/api/climate/noaa', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					bounds: getRegionBounds(),
					timeRange: selectedTimeRange
				})
			});
			
			if (response.ok) {
				const data = await response.json();
				processNOAAData(data);
			}
		} catch (e) {
			console.error('Error loading NOAA data:', e);
		}
	}

	function processOpenMeteoData(data) {
		const points = [];
		data.forEach(item => {
			if (item.temperature !== null) {
				const intensity = normalizeTemperature(item.temperature);
				points.push([item.latitude, item.longitude, intensity]);
			}
		});
		heatmapData = points;
	}

	function processNOAAData(data) {
		const stations = [];
		data.stations?.forEach(station => {
			stations.push({
				id: station.id,
				name: station.name,
				lat: station.latitude,
				lng: station.longitude,
				temperature: station.temperature,
				anomaly: station.anomaly || 0
			});
		});
		stationData = stations;
	}

	function normalizeTemperature(temp) {
		const min = -30;
		const max = 50;
		return Math.max(0, Math.min(1, (temp - min) / (max - min)));
	}

	function getRegionBounds() {
		const regions = {
			world: [[-90, -180], [90, 180]],
			northAmerica: [[15, -170], [75, -50]],
			southAmerica: [[-60, -85], [15, -30]],
			europe: [[35, -15], [75, 50]],
			africa: [[-40, -25], [40, 55]],
			asia: [[-10, 50], [75, 180]],
			oceania: [[-50, 100], [0, 180]],
			antarctica: [[-90, -180], [-60, 180]],
			arctic: [[60, -180], [90, 180]],
			atlanticOcean: [[-60, -80], [70, 20]],
			pacificOcean: [[-60, 120], [60, -70]],
			indianOcean: [[-60, 20], [30, 120]]
		};
		return regions[selectedRegion] || regions.world;
	}

	function handleRegionChange(bounds) {
		const [[south, west], [north, east]] = bounds;
		mapCenter = [(south + north) / 2, (west + east) / 2];
		
		const latDiff = Math.abs(north - south);
		const lngDiff = Math.abs(east - west);
		const maxDiff = Math.max(latDiff, lngDiff);
		
		if (maxDiff > 150) mapZoom = 2;
		else if (maxDiff > 80) mapZoom = 3;
		else if (maxDiff > 40) mapZoom = 4;
		else if (maxDiff > 20) mapZoom = 5;
		else mapZoom = 6;
		
		loadClimateData();
	}

	async function handleLocationClick(location) {
		selectedLocation = location;
		await loadLocationTimeSeries(location);
	}

	async function loadLocationTimeSeries(location) {
		try {
			const response = await fetch('/api/climate/timeseries', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					lat: location.lat,
					lng: location.lng,
					timeRange: selectedTimeRange
				})
			});
			
			if (response.ok) {
				const data = await response.json();
				updateTemperatureChart(data);
			}
		} catch (e) {
			console.error('Error loading time series:', e);
		}
	}

	function updateTemperatureChart(data) {
		if (!Chart || !chartContainer) return;
		
		if (temperatureChart) {
			temperatureChart.destroy();
		}
		
		const ctx = chartContainer.getContext('2d');
		temperatureChart = new Chart(ctx, {
			type: 'line',
			data: {
				labels: data.dates || [],
				datasets: [{
					label: 'Temperature (°C)',
					data: data.temperatures || [],
					borderColor: 'rgb(59, 130, 246)',
					backgroundColor: 'rgba(59, 130, 246, 0.1)',
					tension: 0.1
				}]
			},
			options: {
				responsive: true,
				maintainAspectRatio: false,
				plugins: {
					title: {
						display: true,
						text: `Temperature at ${selectedLocation.lat.toFixed(2)}°, ${selectedLocation.lng.toFixed(2)}°`
					},
					legend: {
						display: true,
						position: 'bottom'
					}
				},
				scales: {
					y: {
						beginAtZero: false,
						title: {
							display: true,
							text: 'Temperature (°C)'
						}
					},
					x: {
						title: {
							display: true,
							text: 'Date'
						}
					}
				}
			}
		});
	}

	function handleDataRefresh() {
		loadClimateData();
	}

	function generateMockData() {
		const points = [];
		for (let i = 0; i < 500; i++) {
			const lat = (Math.random() - 0.5) * 180;
			const lng = (Math.random() - 0.5) * 360;
			const temp = 15 + (Math.random() - 0.5) * 40 + (Math.abs(lat) / 90) * -20;
			const intensity = normalizeTemperature(temp);
			points.push([lat, lng, intensity]);
		}
		heatmapData = points;
		
		const stations = [];
		for (let i = 0; i < 50; i++) {
			stations.push({
				id: `MOCK${i}`,
				name: `Station ${i}`,
				lat: (Math.random() - 0.5) * 180,
				lng: (Math.random() - 0.5) * 360,
				temperature: 15 + (Math.random() - 0.5) * 30,
				anomaly: (Math.random() - 0.5) * 4
			});
		}
		stationData = stations;
	}

</script>

<svelte:head>
	<title>Climate Visualization - Hotting Up</title>
</svelte:head>

<div class="h-screen flex flex-col bg-gray-100">
	<header class="bg-white shadow-sm border-b border-gray-200 px-6 py-3">
		<div class="flex items-center justify-between">
			<h1 class="text-2xl font-bold text-gray-800">Global Climate Visualization</h1>
			<div class="flex items-center gap-4">
				{#if isLoading}
					<div class="text-sm text-gray-600">Loading data...</div>
				{/if}
				{#if error}
					<div class="text-sm text-red-600">{error}</div>
				{/if}
				<a href="/" class="text-blue-600 hover:text-blue-800">Back to Home</a>
			</div>
		</div>
	</header>

	<div class="flex-1 flex">
		<aside class="w-80 p-4 overflow-y-auto">
			<ClimateControls
				bind:selectedRegion
				bind:selectedColorScale
				bind:selectedTileProvider
				bind:selectedDataSource
				bind:selectedTimeRange
				onRegionChange={handleRegionChange}
				onDataRefresh={handleDataRefresh}
			/>
			
			{#if selectedLocation}
				<div class="mt-4 bg-white/95 backdrop-blur rounded-lg shadow-xl p-4">
					<h3 class="text-sm font-semibold mb-2">Temperature Time Series</h3>
					<div class="h-64">
						<canvas bind:this={chartContainer}></canvas>
					</div>
				</div>
			{/if}
		</aside>

		<main class="flex-1 relative">
			<ClimateMap
				bind:center={mapCenter}
				bind:zoom={mapZoom}
				{heatmapData}
				{stationData}
				{selectedColorScale}
				{selectedTileProvider}
				onLocationClick={handleLocationClick}
			/>
		</main>
	</div>
</div>