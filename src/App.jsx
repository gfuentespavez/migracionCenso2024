import React, { useMemo } from 'react';
import DeckGL from '@deck.gl/react';
import { ArcLayer } from '@deck.gl/layers';
import { Map } from 'react-map-gl/maplibre';
import { scaleQuantile } from 'd3-scale';
import { migracionData } from './data';

const MAP_STYLE = 'https://basemaps.cartocdn.com/gl/dark-matter-nolabels-gl-style/style.json';

// Colores para los arcos (de menos a más migrantes)
const flowColors = [
    [65, 182, 196, 150],   // Celeste claro (menos migrantes)
    [127, 205, 187, 160],  // Verde agua
    [199, 233, 180, 170],  // Verde claro
    [254, 217, 118, 180],  // Amarillo
    [254, 178, 76, 190],   // Naranja claro
    [253, 141, 60, 200],   // Naranja
    [252, 78, 42, 210],    // Rojo naranja
    [227, 26, 28, 220],    // Rojo
    [189, 0, 38, 230]      // Rojo oscuro (más migrantes)
];

const INITIAL_VIEW_STATE = {
    longitude: -71.5,
    latitude: -35.0,
    zoom: 4.5,
    pitch: 30,
    bearing: 0
};

function Legend({ scale }) {
    const quantiles = scale.quantiles();

    return (
        <div style={{
            position: 'absolute',
            bottom: '30px',
            right: '30px',
            background: 'rgba(255, 255, 255, 0.95)',
            padding: '15px',
            borderRadius: '8px',
            boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
            fontFamily: 'sans-serif',
            fontSize: '13px',
            minWidth: '200px'
        }}>
            <div style={{ fontWeight: 'bold', marginBottom: '10px', fontSize: '14px' }}>
                Migración hacia Concepción
            </div>
            <div style={{ fontSize: '12px', color: '#666', marginBottom: '10px' }}>
                Número de migrantes por origen
            </div>
            {flowColors.map((color, i) => {
                const min = i === 0 ? 0 : Math.round(quantiles[i - 1]);
                const max = i === flowColors.length - 1 ? '...' : Math.round(quantiles[i]);

                return (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', marginBottom: '5px' }}>
                        <div style={{
                            width: '30px',
                            height: '4px',
                            background: `rgba(${color[0]}, ${color[1]}, ${color[2]}, 1)`,
                            marginRight: '10px',
                            borderRadius: '2px'
                        }} />
                        <span style={{ fontSize: '12px' }}>
              {min.toLocaleString('es-CL')} - {typeof max === 'number' ? max.toLocaleString('es-CL') : max}
            </span>
                    </div>
                );
            })}
        </div>
    );
}

function App() {
    const { arcs, scale } = useMemo(() => {
        const { destino, flujos } = migracionData;

        // Crear escala de colores basada en cantidad de migrantes
        const scale = scaleQuantile()
            .domain(flujos.map(f => f.cantidad_migrantes))
            .range(flowColors.map((c, i) => i));

        // Crear arcos con información completa
        const arcs = flujos.map(flujo => ({
            source: [flujo.longitud, flujo.latitud],
            target: [destino.longitud, destino.latitud],
            value: flujo.cantidad_migrantes,
            quantile: scale(flujo.cantidad_migrantes),
            origen: flujo.origen
        }));

        return { arcs, scale };
    }, []);

    const layers = [
        new ArcLayer({
            id: 'migration-arcs',
            data: arcs,
            getSourcePosition: d => d.source,
            getTargetPosition: d => d.target,
            getSourceColor: d => flowColors[d.quantile],
            getTargetColor: d => flowColors[d.quantile],
            getWidth: 2,
            pickable: true,
            autoHighlight: true,
            highlightColor: [255, 255, 255, 255]
        })
    ];

    const getTooltip = ({ object }) => {
        if (!object) return null;
        return {
            html: `
        <div style="font-family: sans-serif; padding: 8px;">
          <strong>${object.origen} → Concepción</strong><br/>
          ${object.value.toLocaleString('es-CL')} migrantes
        </div>
      `,
            style: {
                backgroundColor: '#fff',
                fontSize: '14px',
                borderRadius: '4px',
                boxShadow: '0 2px 8px rgba(0,0,0,0.15)'
            }
        };
    };

    return (
        <div style={{ position: 'relative', width: '100%', height: '100%' }}>
            <DeckGL
                initialViewState={INITIAL_VIEW_STATE}
                controller={true}
                layers={layers}
                getTooltip={getTooltip}
            >
                <Map reuseMaps mapStyle={MAP_STYLE} />
            </DeckGL>
            <Legend scale={scale} />
        </div>
    );
}

export default App;