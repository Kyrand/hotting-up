<script>
	let {
		selectedRegion = $bindable('world'),
		selectedColorScale = $bindable('blue-white-red'),
		selectedTileProvider = $bindable('osm'),
		selectedDataSource = $bindable('open-meteo'),
		selectedTimeRange = $bindable('recent'),
		onRegionChange = () => {},
		onDataRefresh = () => {}
	} = $props();

	const regions = {
		world: { name: 'World', bounds: [[-90, -180], [90, 180]] },
		northAmerica: { name: 'North America', bounds: [[15, -170], [75, -50]] },
		southAmerica: { name: 'South America', bounds: [[-60, -85], [15, -30]] },
		europe: { name: 'Europe', bounds: [[35, -15], [75, 50]] },
		africa: { name: 'Africa', bounds: [[-40, -25], [40, 55]] },
		asia: { name: 'Asia', bounds: [[-10, 50], [75, 180]] },
		oceania: { name: 'Oceania', bounds: [[-50, 100], [0, 180]] },
		antarctica: { name: 'Antarctica', bounds: [[-90, -180], [-60, 180]] },
		arctic: { name: 'Arctic', bounds: [[60, -180], [90, 180]] },
		atlanticOcean: { name: 'Atlantic Ocean', bounds: [[-60, -80], [70, 20]] },
		pacificOcean: { name: 'Pacific Ocean', bounds: [[-60, 120], [60, -70]] },
		indianOcean: { name: 'Indian Ocean', bounds: [[-60, 20], [30, 120]] }
	};

	const colorScales = {
		'blue-white-red': {
			name: 'Blue-White-Red',
			description: 'Standard for temperature anomalies - deviations from baseline'
		},
		'blue-yellow-red': {
			name: 'Blue-Yellow-Red',
			description: 'Better warm gradation - more detail in higher temperatures'
		},
		'viridis': {
			name: 'Viridis',
			description: 'Colorblind-friendly, scientifically perceptually uniform'
		},
		'plasma': {
			name: 'Plasma',
			description: 'Colorblind-friendly alternative with purple-pink-yellow'
		}
	};

	const tileProviders = {
		osm: { name: 'OpenStreetMap', description: 'Default street map' },
		cartodb: { name: 'CartoDB Positron', description: 'Clean, minimal style' },
		satellite: { name: 'ESRI Satellite', description: 'Satellite imagery' },
		terrain: { name: 'Stamen Terrain', description: 'Terrain features' }
	};

	const dataSources = {
		'open-meteo': { name: 'Open-Meteo', description: 'ERA5 reanalysis data, pre-interpolated' },
		'noaa': { name: 'NOAA GHCNd', description: 'Station-based observations' },
		'combined': { name: 'Combined', description: 'Best available from all sources' }
	};

	const timeRanges = {
		'recent': { name: 'Recent (1 year)', days: 365 },
		'decade': { name: 'Last Decade', days: 3650 },
		'climate': { name: '30-Year Climate', days: 10950 },
		'historical': { name: 'All Historical', days: null }
	};

	function handleRegionChange() {
		const bounds = regions[selectedRegion].bounds;
		onRegionChange(bounds);
	}
</script>

<div class="bg-white/95 backdrop-blur rounded-lg shadow-xl p-4 space-y-4">
	<div>
		<h2 class="text-lg font-bold mb-3">Climate Visualization Controls</h2>
	</div>

	<div class="space-y-3">
		<div>
			<label for="region-select" class="block text-sm font-medium text-gray-700 mb-1">
				Region Focus
			</label>
			<select 
				id="region-select"
				bind:value={selectedRegion} 
				onchange={handleRegionChange}
				class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
			>
				{#each Object.entries(regions) as [key, region]}
					<option value={key}>{region.name}</option>
				{/each}
			</select>
		</div>

		<div>
			<label for="color-scale-select" class="block text-sm font-medium text-gray-700 mb-1">
				Color Scale
				<span class="text-xs text-gray-500 ml-1">
					({colorScales[selectedColorScale].description})
				</span>
			</label>
			<select 
				id="color-scale-select"
				bind:value={selectedColorScale}
				class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
			>
				{#each Object.entries(colorScales) as [key, scale]}
					<option value={key}>{scale.name}</option>
				{/each}
			</select>
		</div>

		<div>
			<label for="map-style-select" class="block text-sm font-medium text-gray-700 mb-1">
				Map Style
			</label>
			<select 
				id="map-style-select"
				bind:value={selectedTileProvider}
				class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
			>
				{#each Object.entries(tileProviders) as [key, provider]}
					<option value={key}>{provider.name}</option>
				{/each}
			</select>
			<p class="text-xs text-gray-500 mt-1">
				{tileProviders[selectedTileProvider].description}
			</p>
		</div>

		<div>
			<label for="data-source-select" class="block text-sm font-medium text-gray-700 mb-1">
				Data Source
			</label>
			<select 
				id="data-source-select"
				bind:value={selectedDataSource}
				class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
			>
				{#each Object.entries(dataSources) as [key, source]}
					<option value={key}>{source.name}</option>
				{/each}
			</select>
			<p class="text-xs text-gray-500 mt-1">
				{dataSources[selectedDataSource].description}
			</p>
		</div>

		<div>
			<label for="time-range-select" class="block text-sm font-medium text-gray-700 mb-1">
				Time Range
			</label>
			<select 
				id="time-range-select"
				bind:value={selectedTimeRange}
				class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
			>
				{#each Object.entries(timeRanges) as [key, range]}
					<option value={key}>{range.name}</option>
				{/each}
			</select>
		</div>

		<button
			onclick={onDataRefresh}
			class="w-full px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
		>
			Refresh Data
		</button>
	</div>

	<div class="pt-3 border-t border-gray-200">
		<div class="text-xs text-gray-600">
			<div class="font-semibold mb-1">Data Sources:</div>
			<ul class="space-y-1">
				<li>• NOAA: 100,000+ weather stations</li>
				<li>• Open-Meteo: ERA5 reanalysis</li>
				<li>• Updates: Every 24 hours</li>
			</ul>
		</div>
	</div>
</div>