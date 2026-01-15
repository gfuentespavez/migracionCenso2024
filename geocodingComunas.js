import pg from 'pg';
const { Client } = pg;

async function geocodificarComuna(nombreComuna) {
    const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(nombreComuna + ', Chile')}&format=json&limit=1`;

    try {
        const response = await fetch(url, {
            headers: {
                'User-Agent': 'MigracionCenso2024/1.0'
            }
        });
        const data = await response.json();

        if (data.length > 0) {
            return {
                lat: parseFloat(data[0].lat),
                lon: parseFloat(data[0].lon)
            };
        }
    } catch (error) {
        console.error(`Error geocodificando ${nombreComuna}:`, error);
    }

    return null;
}

async function actualizarTodasLasCoordenadas() {
    const client = new Client({
        host: 'localhost',
        port: 5432,
        database: 'censo2024_local',
        user: 'germanfuentes',
        password: ''
    });

    await client.connect();

    // Obtener todas las comunas sin coordenadas
    const result = await client.query(`
    SELECT codigo, territorio 
    FROM cod_territoriales_especificos 
    WHERE latitud IS NULL 
      AND codigo >= 1000
    ORDER BY codigo
  `);

    console.log(`Geocodificando ${result.rows.length} comunas...`);

    for (let i = 0; i < result.rows.length; i++) {
        const { codigo, territorio } = result.rows[i];
        console.log(`${i + 1}/${result.rows.length} - ${territorio}`);

        const coords = await geocodificarComuna(territorio);

        if (coords) {
            await client.query(
                'UPDATE cod_territoriales_especificos SET latitud = $1, longitud = $2 WHERE codigo = $3',
                [coords.lat, coords.lon, codigo]
            );
            console.log(`  ✓ ${coords.lat}, ${coords.lon}`);
        } else {
            console.log(`  ✗ No encontrado`);
        }

        // Esperar 1 segundo entre requests (política de uso de Nominatim)
        await new Promise(resolve => setTimeout(resolve, 1000));
    }

    console.log('Proceso completado');
    await client.end();
}

actualizarTodasLasCoordenadas().catch(console.error);