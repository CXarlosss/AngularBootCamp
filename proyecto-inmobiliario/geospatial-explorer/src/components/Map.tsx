import { useEffect, useRef, useState, useMemo } from 'react';
import { Map as MapLibreMap, NavigationControl, Popup, Marker } from 'maplibre-gl';
import type { LngLatLike } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { useMapStore } from '../store/useMapStore';
import type { FeatureCollection } from 'geojson';
import { useProperties } from '../hooks/useProperties';

export function Map() {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<MapLibreMap | null>(null);
  const markersRef = useRef<Record<string, Marker>>({});
  const [mapLoaded, setMapLoaded] = useState(false);

  const { properties, loading, error } = useProperties();
  const { 
    minPrice, maxPrice, minRooms, minSqm, minYield, selectedNeighborhoods,
    hoveredPropertyId, setBounds, setVisibleProperties, setSelectedPropertyId,
    viewMode
  } = useMapStore();



  // Filter properties based on current filters
  const filteredProperties = useMemo(() => {
    return properties.filter(p => {
      if (p.price < minPrice || p.price > maxPrice) return false;
      if (p.bedrooms < minRooms) return false;
      if (p.sqm < minSqm) return false;
      
      const rent = p.estimatedMonthlyRent || 0;
      const expenses = p.operatingExpenses || 0;
      const capRate = rent > 0 ? (((rent * 12) - expenses) / p.price) * 100 : 0;
      if (capRate < minYield) return false;
      
      if (selectedNeighborhoods.length > 0 && !selectedNeighborhoods.includes(p.district)) return false;
      return true;
    });
  }, [properties, minPrice, maxPrice, minRooms, minSqm, minYield, selectedNeighborhoods]);

  // Helper to convert to GeoJSON
  const getGeoJSON = (data: Property[]): FeatureCollection => {
    return {
      type: 'FeatureCollection',
      features: data.map(p => {
        const rent = p.estimatedMonthlyRent || 0;
        const expenses = p.operatingExpenses || 0;
        const capRate = rent > 0 ? (((rent * 12) - expenses) / p.price) * 100 : 0;
        
        return {
          type: 'Feature',
          geometry: {
            type: 'Point',
            coordinates: [p.lng, p.lat]
          },
          properties: {
            id: p.id,
            price: p.price,
            pricePerSqm: p.price / p.sqm,
            capRate: capRate, // Used for heatmap weights
            title: p.title,
            rooms: p.bedrooms,
            sqm: p.sqm,
            neighborhood: p.district,
            image: p.imageUrl
          }
        };
      })
    };
  };

  useEffect(() => {
    if (map.current || !mapContainer.current) return;

    map.current = new MapLibreMap({
      container: mapContainer.current,
      style: 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json',
      center: [-3.7, 40.42], // Madrid roughly
      zoom: 12,
      maxZoom: 18
    });

    map.current.addControl(new NavigationControl(), 'top-right');

    map.current.on('load', () => {
      if (!map.current) return;
      
      // Source for clustering and markers
      map.current.addSource('properties', {
        type: 'geojson',
        data: getGeoJSON(filteredProperties),
        cluster: true,
        clusterMaxZoom: 14,
        clusterRadius: 50
      });

      // Heatmap layer for Yield (Cap Rate)
      map.current.addLayer({
        id: 'properties-heat-yield',
        type: 'heatmap',
        source: 'properties',
        maxzoom: 15,
        layout: {
          visibility: viewMode === 'heatmap-yield' ? 'visible' : 'none'
        },
        paint: {
          'heatmap-weight': [
            'interpolate',
            ['linear'],
            ['get', 'capRate'],
            0, 0,
            2, 0.2,
            5, 0.6,
            8, 1
          ],
          'heatmap-color': [
            'interpolate',
            ['linear'],
            ['heatmap-density'],
            0, 'rgba(33,102,172,0)',
            0.2, 'rgb(103,169,207)', // Cyan tones for moderate yield
            0.5, 'rgb(209,229,240)',
            0.7, 'rgb(116,236,152)', // Emerald for good yield
            1, 'rgb(16,185,129)'    // Deep emerald for high yield
          ],
          'heatmap-radius': [
            'interpolate',
            ['linear'],
            ['zoom'],
            10, 15,
            14, 30
          ],
          'heatmap-opacity': [
            'interpolate',
            ['linear'],
            ['zoom'],
            13.5, 0.8,
            14.5, 0
          ]
        }
      });

      // Heatmap layer for Price per Sqm
      map.current.addLayer({
        id: 'properties-heat-price',
        type: 'heatmap',
        source: 'properties',
        maxzoom: 15,
        layout: {
          visibility: viewMode === 'heatmap-price' ? 'visible' : 'none'
        },
        paint: {
          'heatmap-weight': [
            'interpolate',
            ['linear'],
            ['get', 'pricePerSqm'],
            1000, 0,
            2500, 0.2,
            5000, 0.6,
            8000, 1
          ],
          'heatmap-color': [
            'interpolate',
            ['linear'],
            ['heatmap-density'],
            0, 'rgba(30,41,59,0)', // slate-800
            0.3, 'rgba(100,116,139,0.8)', // slate-500
            0.6, 'rgba(245,158,11,0.8)', // amber-500
            0.8, 'rgba(236,72,153,0.8)', // pink-500
            1, 'rgba(225,29,72,1)' // rose-600
          ],
          'heatmap-radius': [
            'interpolate',
            ['linear'],
            ['zoom'],
            10, 15,
            14, 30
          ],
          'heatmap-opacity': [
            'interpolate',
            ['linear'],
            ['zoom'],
            13.5, 0.8,
            14.5, 0
          ]
        }
      });

      // Cluster circles
      map.current.addLayer({
        id: 'clusters',
        type: 'circle',
        source: 'properties',
        filter: ['has', 'point_count'],
        layout: {
          visibility: viewMode === 'pins' ? 'visible' : 'none'
        },
        paint: {
          'circle-color': [
            'step',
            ['get', 'point_count'],
            '#3b82f6', // blue-500
            10,
            '#8b5cf6', // violet-500
            50,
            '#ec4899'  // pink-500
          ],
          'circle-radius': [
            'step',
            ['get', 'point_count'],
            15,
            10,
            20,
            50,
            25
          ],
          'circle-stroke-width': 2,
          'circle-stroke-color': '#ffffff'
        }
      });

      // Cluster count
      map.current.addLayer({
        id: 'cluster-count',
        type: 'symbol',
        source: 'properties',
        filter: ['has', 'point_count'],
        layout: {
          'text-field': '{point_count_abbreviated}',
          'text-font': ['Open Sans Bold', 'Arial Unicode MS Bold'],
          'text-size': 12,
          visibility: viewMode === 'pins' ? 'visible' : 'none'
        },
        paint: {
          'text-color': '#ffffff'
        }
      });

      // Unclustered point (Invisible, used for querying)
      map.current.addLayer({
        id: 'unclustered-point',
        type: 'circle',
        source: 'properties',
        filter: ['!', ['has', 'point_count']],
        layout: {
          visibility: 'visible' // Always visible so we can query it
        },
        paint: {
          'circle-color': 'transparent',
          'circle-radius': 1,
          'circle-stroke-width': 0
        }
      });

      // Click on cluster to zoom
      map.current.on('click', 'clusters', (e) => {
        const features = map.current?.queryRenderedFeatures(e.point, {
          layers: ['clusters']
        });
        if (!features || !features.length || !map.current) return;
        
        const clusterId = features[0].properties.cluster_id;
        const source = map.current.getSource('properties') as any;
        
        source.getClusterExpansionZoom(
          clusterId,
          (err: any, zoom: number) => {
            if (err) return;
            map.current?.easeTo({
              center: (features[0].geometry as any).coordinates,
              zoom: zoom
            });
          }
        );
      });

      map.current.on('mouseenter', 'clusters', () => {
        if (map.current) map.current.getCanvas().style.cursor = 'pointer';
      });
      map.current.on('mouseleave', 'clusters', () => {
        if (map.current) map.current.getCanvas().style.cursor = '';
      });

      // Sync HTML Markers on render
      map.current.on('render', () => {
        if (!map.current) return;
        
        const zoom = map.current.getZoom();
        const currentViewMode = useMapStore.getState().viewMode;
        
        // Show markers if we are in 'pins' mode OR if we are zoomed in enough in heatmap mode
        const shouldShowMarkers = currentViewMode === 'pins' || zoom >= 13.5;

        if (!shouldShowMarkers) {
          Object.values(markersRef.current).forEach(m => m.remove());
          markersRef.current = {};
          return;
        }

        const features = map.current.queryRenderedFeatures({ layers: ['unclustered-point'] });
        const newMarkerIds = new Set();

        features.forEach(f => {
          const p = f.properties;
          newMarkerIds.add(p.id);

          if (!markersRef.current[p.id]) {
            const el = document.createElement('div');
            el.className = 'glassmorphism px-2.5 py-1 rounded-full border border-slate-700/50 flex items-center gap-1.5 cursor-pointer hover:border-emerald-500/50 hover:bg-slate-800/80 transition-all shadow-xl backdrop-blur-md';
            el.innerHTML = `
              <span class="text-xs font-bold text-slate-100">${(p.price / 1000).toFixed(0)}k</span>
              <span class="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded-md border border-emerald-500/20">${p.capRate.toFixed(1)}%</span>
            `;
            
            el.addEventListener('click', (e) => {
              e.stopPropagation();
              setSelectedPropertyId(p.id);
              map.current?.flyTo({ center: (f.geometry as any).coordinates, zoom: 15, duration: 800 });
            });

            el.addEventListener('mouseenter', () => setHoveredPropertyId(p.id));
            el.addEventListener('mouseleave', () => setHoveredPropertyId(null));

            const marker = new Marker({ element: el })
              .setLngLat((f.geometry as any).coordinates)
              .addTo(map.current!);
            
            markersRef.current[p.id] = marker;
          }
        });

        // Remove markers no longer visible
        Object.keys(markersRef.current).forEach(id => {
          if (!newMarkerIds.has(id)) {
            markersRef.current[id].remove();
            delete markersRef.current[id];
          }
        });
      });



      setMapLoaded(true);
      updateVisibleProperties();
    });

    const updateVisibleProperties = () => {
      if (!map.current) return;
      const mapBounds = map.current.getBounds();
      setBounds([
        mapBounds.getWest(),
        mapBounds.getSouth(),
        mapBounds.getEast(),
        mapBounds.getNorth()
      ]);

      // Calculate which properties are visible in the bounds
      const visible = filteredProperties.filter(p => 
        p.lng >= mapBounds.getWest() && p.lng <= mapBounds.getEast() &&
        p.lat >= mapBounds.getSouth() && p.lat <= mapBounds.getNorth()
      );
      setVisibleProperties(visible);
    };

    map.current.on('moveend', updateVisibleProperties);

    const resizeObserver = new ResizeObserver(() => {
      if (map.current) {
        map.current.resize();
      }
    });
    if (mapContainer.current) {
      resizeObserver.observe(mapContainer.current);
    }

    return () => {
      resizeObserver.disconnect();
      if (map.current) {
        map.current.off('moveend', updateVisibleProperties);
        Object.values(markersRef.current).forEach(m => m.remove());
        markersRef.current = {};
        map.current.remove();
        map.current = null;
      }
      setMapLoaded(false);
    };
  }, []);

  // Update Data Source and layers visibility when filters or heatmap toggle changes
  useEffect(() => {
    if (!map.current || !mapLoaded) return;
    if (!map.current.isStyleLoaded()) return;
    
    try {
      const source = map.current.getSource('properties') as any; // Using any to avoid type import complexity
      if (source) {
        source.setData(getGeoJSON(filteredProperties));
      }

      // Toggle visibility based on viewMode
      const pointVisibility = viewMode === 'pins' ? 'visible' : 'none';
      map.current.setLayoutProperty('clusters', 'visibility', pointVisibility);
      map.current.setLayoutProperty('cluster-count', 'visibility', pointVisibility);
      // 'unclustered-point' stays visible for queryRenderedFeatures, markers are handled in render event
      
      map.current.setLayoutProperty('properties-heat-yield', 'visibility', viewMode === 'heatmap-yield' ? 'visible' : 'none');
      map.current.setLayoutProperty('properties-heat-price', 'visibility', viewMode === 'heatmap-price' ? 'visible' : 'none');
    } catch (e) {
      console.warn('Map layer update skipped:', e);
    }

    // After updating data, update visible properties
    const mapBounds = map.current.getBounds();
    const visible = filteredProperties.filter(p => 
      p.lng >= mapBounds.getWest() && p.lng <= mapBounds.getEast() &&
      p.lat >= mapBounds.getSouth() && p.lat <= mapBounds.getNorth()
    );
    setVisibleProperties(visible);
    
  }, [filteredProperties, viewMode, mapLoaded]);

  // Hover Effect synchronization (CSS on HTML Markers)
  useEffect(() => {
    if (!mapLoaded) return;
    
    // We update the DOM element of the marker if it's hovered
    Object.entries(markersRef.current).forEach(([id, marker]) => {
      const el = marker.getElement();
      if (id === hoveredPropertyId) {
        el.classList.add('border-emerald-500', 'bg-slate-800/90', 'scale-110');
        el.classList.remove('border-slate-700/50');
      } else {
        el.classList.remove('border-emerald-500', 'bg-slate-800/90', 'scale-110');
        el.classList.add('border-slate-700/50');
      }
    });
  }, [hoveredPropertyId, mapLoaded, viewMode]);

  if (loading) return <div className="flex items-center justify-center h-full text-slate-400 bg-slate-900">Cargando propiedades...</div>;
  if (error) return <div className="flex items-center justify-center h-full text-red-400 bg-slate-900">Error: {error}</div>;

  return (
    <>
      <div ref={mapContainer} className="absolute inset-0 w-full h-full bg-slate-900" />
      
      {viewMode === 'heatmap-yield' && (
        <div className="absolute bottom-6 left-6 z-20 glassmorphism p-4 rounded-xl border border-slate-700/50 shadow-2xl backdrop-blur-md">
          <h4 className="text-sm font-bold text-white mb-2">Rentabilidad Neta (Cap Rate)</h4>
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400">0%</span>
            <div className="w-32 h-3 rounded bg-gradient-to-r from-[rgba(33,102,172,0.8)] via-[rgb(103,169,207)] to-[rgb(16,185,129)]" />
            <span className="text-xs text-slate-400">+8%</span>
          </div>
        </div>
      )}

      {viewMode === 'heatmap-price' && (
        <div className="absolute bottom-6 left-6 z-20 glassmorphism p-4 rounded-xl border border-slate-700/50 shadow-2xl backdrop-blur-md">
          <h4 className="text-sm font-bold text-white mb-2">Precio por m²</h4>
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400">&lt;2.5k€</span>
            <div className="w-32 h-3 rounded bg-gradient-to-r from-[rgba(100,116,139,0.8)] via-[rgba(245,158,11,0.8)] to-[rgba(225,29,72,1)]" />
            <span className="text-xs text-slate-400">&gt;6.5k€</span>
          </div>
        </div>
      )}
    </>
  );
}
