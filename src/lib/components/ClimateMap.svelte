<script>
	import { onMount, onDestroy, untrack } from 'svelte';
	import { browser } from '$app/environment';

	let L;
	let leafletHeat;

	let { 
		center = $bindable([0, 0]),
		zoom = $bindable(2),
		onLocationClick = () => {},
		heatmapData = [],
		stationData = [],
		selectedColorScale = 'blue-white-red',
		selectedTileProvider = 'osm'
	} = $props();

	let mapContainer = $state(null);
	let map = $state(null);
	let heatLayer = $state(null);
	let stationMarkers = $state([]);
	let tileLayer = $state(null);
	let coordinates = $state({ lat: 0, lng: 0 });
	let zoomLevel = $state(2);
	let isUpdatingFromMap = $state(false);

	const tileLayers = {
		osm: {
			url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
			attribution: '© OpenStreetMap contributors',
			name: 'OpenStreetMap'
		},
		cartodb: {
			url: 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png',
			attribution: '© OpenStreetMap contributors © CARTO',
			name: 'CartoDB Positron'
		},
		satellite: {
			url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
			attribution: 'Tiles © Esri',
			name: 'ESRI World Imagery'
		},
		terrain: {
			url: 'https://stamen-tiles-{s}.a.ssl.fastly.net/terrain/{z}/{x}/{y}.png',
			attribution: 'Map tiles by Stamen Design',
			name: 'Stamen Terrain'
		}
	};

	const colorScales = {
		'blue-white-red': {
			gradient: {
				0.0: 'blue',
				0.5: 'white',
				1.0: 'red'
			},
			name: 'Blue-White-Red (Anomalies)',
			description: 'Standard for temperature anomalies'
		},
		'blue-yellow-red': {
			gradient: {
				0.0: 'blue',
				0.33: 'cyan',
				0.5: 'yellow',
				0.67: 'orange',
				1.0: 'red'
			},
			name: 'Blue-Yellow-Red',
			description: 'Better warm temperature gradation'
		},
		'viridis': {
			gradient: {
				0.0: '#440154',
				0.25: '#3e4989',
				0.5: '#26828e',
				0.75: '#6ece58',
				1.0: '#fde725'
			},
			name: 'Viridis',
			description: 'Colorblind-friendly, perceptually uniform'
		},
		'plasma': {
			gradient: {
				0.0: '#0d0887',
				0.25: '#6a00a8',
				0.5: '#b12a90',
				0.75: '#e16462',
				1.0: '#fca636'
			},
			name: 'Plasma',
			description: 'Colorblind-friendly alternative'
		}
	};

	onMount(async () => {
		if (!browser || !mapContainer) return;

		// Dynamically import Leaflet only in the browser
		const leafletModule = await import('leaflet');
		L = leafletModule.default;
		
		// Import CSS
		await import('leaflet/dist/leaflet.css');
		
		// Import heat plugin
		await import('leaflet.heat');

		map = L.map(mapContainer).setView(center, zoom);

		const selectedTile = tileLayers[selectedTileProvider];
		tileLayer = L.tileLayer(selectedTile.url, {
			attribution: selectedTile.attribution,
			maxZoom: 19
		}).addTo(map);

		map.on('moveend', () => {
			if (isUpdatingFromMap) return;
			isUpdatingFromMap = true;
			const mapCenter = map.getCenter();
			center = [mapCenter.lat, mapCenter.lng];
			zoom = map.getZoom();
			zoomLevel = zoom;
			setTimeout(() => { isUpdatingFromMap = false; }, 0);
		});

		map.on('mousemove', (e) => {
			coordinates = {
				lat: e.latlng.lat.toFixed(4),
				lng: e.latlng.lng.toFixed(4)
			};
		});

		map.on('click', (e) => {
			onLocationClick({
				lat: e.latlng.lat,
				lng: e.latlng.lng
			});
		});

		updateHeatmap();
		updateStationMarkers();
	});

	onDestroy(() => {
		if (map) {
			map.remove();
		}
	});

	function updateHeatmap() {
		if (!L || !map || !heatmapData || heatmapData.length === 0) return;

		if (heatLayer) {
			map.removeLayer(heatLayer);
		}

		const gradient = colorScales[selectedColorScale].gradient;
		
		untrack(() => {
			heatLayer = L.heatLayer(heatmapData, {
				radius: 25,
				blur: 15,
				maxZoom: 17,
				gradient: gradient,
				minOpacity: 0.3
			}).addTo(map);
		});
	}

	function updateStationMarkers() {
		if (!L || !map || !stationData) return;

		stationMarkers.forEach(marker => map.removeLayer(marker));
		
		untrack(() => {
			stationMarkers = [];

			stationData.forEach(station => {
				const marker = L.circleMarker([station.lat, station.lng], {
					radius: 5,
					fillColor: '#2563eb',
					color: '#1e40af',
					weight: 1,
					opacity: 1,
					fillOpacity: 0.8
				}).addTo(map);

				marker.bindTooltip(`
					<div class="p-2">
						<div class="font-semibold">${station.name}</div>
						<div class="text-sm">Station ID: ${station.id}</div>
						<div class="text-sm">Temperature: ${station.temperature}°C</div>
						<div class="text-sm">Anomaly: ${station.anomaly > 0 ? '+' : ''}${station.anomaly}°C</div>
					</div>
				`, {
					permanent: false,
					direction: 'top',
					className: 'leaflet-tooltip-custom'
				});

				stationMarkers.push(marker);
			});
		});
	}

	function updateTileLayer() {
		if (!L || !map || !tileLayer) return;

		map.removeLayer(tileLayer);
		const selectedTile = tileLayers[selectedTileProvider];
		untrack(() => {
			tileLayer = L.tileLayer(selectedTile.url, {
				attribution: selectedTile.attribution,
				maxZoom: 19
			}).addTo(map);
		});
	}

	$effect(() => {
		if (heatmapData) {
			updateHeatmap();
		}
	});

	$effect(() => {
		if (stationData) {
			updateStationMarkers();
		}
	});

	$effect(() => {
		if (selectedColorScale) {
			updateHeatmap();
		}
	});

	$effect(() => {
		if (selectedTileProvider) {
			updateTileLayer();
		}
	});

	$effect(() => {
		if (map && !isUpdatingFromMap && (center || zoom)) {
			map.setView(center, zoom);
		}
	});
</script>

<div class="relative h-full w-full">
	<div bind:this={mapContainer} class="h-full w-full"></div>
	
	<div class="absolute bottom-4 left-4 bg-white/90 backdrop-blur rounded-lg shadow-lg p-2 text-sm">
		<div class="font-semibold">Coordinates</div>
		<div>Lat: {coordinates.lat}°</div>
		<div>Lng: {coordinates.lng}°</div>
		<div>Zoom: {zoomLevel}</div>
	</div>
</div>

<style>
	:global(.leaflet-tooltip-custom) {
		background-color: white;
		border: 1px solid #ccc;
		border-radius: 4px;
		padding: 0;
	}
</style>