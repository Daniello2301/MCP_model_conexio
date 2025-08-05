import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { Client } from "pg";

// Crear el servidor MCP

const server = new McpServer({
  name: "Gestion de Equipos y Préstamos",
  description: "Servidor para gestionar el registro de equipos y préstamos en un laboratorio.",
  version: "1.0.0",
});

// definir las herramientas
// las herraminetas son funciones que pueden ser invocadas por el cliente

// Herramienta para registrar préstamo de equipo con modelo de base de datos avanzado
/*
server.tool(
  "registrar-prestamo",
  {
    etiqueta: z.string().describe("Etiqueta permanente del activo (placa)"),
    fecha_salida: z.string().describe("Fecha de salida (YYYY-MM-DD)"),
    id_responsable: z.string().describe("ID del responsable"),
    nombre_responsable: z.string().describe("Nombre del responsable"),
    laboratorio: z.string().optional(),
    actividad: z.string().optional(),
    facultad: z.string().optional(),
    observaciones: z.string().optional()
  },
  async ({ etiqueta, fecha_salida, id_responsable, nombre_responsable, laboratorio, actividad, facultad, observaciones }) => {
    const client = new Client({
      user: "postgres",
      host: "localhost",
      database: "postgres",
      password: "admin",
      port: 5432
    });
    await client.connect();

    // 1. Buscar el activo y verificar disponibilidad
    const activoRes = await client.query(
      `SELECT id, estado FROM activos WHERE etiqueta_permanente_placa = $1`,
      [etiqueta]
    );
    if (activoRes.rowCount === 0) {
      await client.end();
      return { content: [{ type: "text", text: `No existe un activo con la etiqueta ${etiqueta}.` }] };
    }
    const activo = activoRes.rows[0];
    if (activo.estado !== 'disponible') {
      await client.end();
      return { content: [{ type: "text", text: `El activo con etiqueta ${etiqueta} no está disponible (estado: ${activo.estado}).` }] };
    }

    // 2. Registrar el préstamo
    const prestamoRes = await client.query(
      `INSERT INTO prestamos (fecha_salida, id_responsable, nombre_responsable, laboratorio, actividad, facultad, observaciones) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
      [fecha_salida, id_responsable, nombre_responsable, laboratorio || null, actividad || null, facultad || null, observaciones || null]
    );
    const prestamoId = prestamoRes.rows[0].id;

    // 3. Asociar el activo al préstamo
    await client.query(
      `INSERT INTO prestamo_activos (prestamo_id, activo_id) VALUES ($1, $2)`,
      [prestamoId, activo.id]
    );

    // 4. Cambiar estado del activo a 'prestado'
    await client.query(
      `UPDATE activos SET estado = 'prestado' WHERE id = $1`,
      [activo.id]
    );

    await client.end();
    return {
      content: [{ type: "text", text: `Préstamo registrado exitosamente para el activo ${etiqueta} a nombre de ${nombre_responsable} (${id_responsable}) el ${fecha_salida}.` }]
    };
  }
);

// Herramienta para registrar un nuevo activo
server.tool(
  "registrar-activo",
  {
    etiqueta: z.string().describe("Etiqueta permanente del activo (placa)"),
    descripcion: z.string().describe("Descripción del activo"),
    tipo: z.string().describe("Tipo de activo (equipos_administrados, herramientas, etc.)"),
    marca: z.string().optional(),
    modelo: z.string().optional(),
    numero_serial: z.string().optional(),
    nombre_organizacion: z.string().optional(),
    organizacion_responsable: z.string().optional(),
    ubicacion_responsable: z.string().optional(),
    nombre_ubicacion: z.string().optional(),
    id_custodio_responsable: z.string().optional(),
    nombre_custodio: z.string().optional(),
    id_administrador_equipo: z.string().optional(),
    nombre_administrador: z.string().optional()
  },
  async (args) => {
    const client = new Client({
      user: "postgres",
      host: "localhost",
      database: "postgres",
      password: "admin",
      port: 5432
    });
    await client.connect();

    // Validar que no exista la etiqueta
    const existe = await client.query(
      `SELECT 1 FROM activos WHERE etiqueta_permanente_placa = $1`,
      [args.etiqueta]
    );
    if (existe.rowCount > 0) {
      await client.end();
      return { content: [{ type: "text", text: `Ya existe un activo con la etiqueta ${args.etiqueta}.` }] };
    }

    // Insertar el nuevo activo
    await client.query(
      `INSERT INTO activos (
        etiqueta_permanente_placa, descripcion_activo, tipo_activo, marca, modelo, numero_serial, nombre_organizacion, organizacion_responsable, ubicacion_responsable, nombre_ubicacion, id_custodio_responsable, nombre_custodio, id_administrador_equipo, nombre_administrador
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
      [
        args.etiqueta,
        args.descripcion,
        args.tipo,
        args.marca || null,
        args.modelo || null,
        args.numero_serial || null,
        args.nombre_organizacion || null,
        args.organizacion_responsable || null,
        args.ubicacion_responsable || null,
        args.nombre_ubicacion || null,
        args.id_custodio_responsable || null,
        args.nombre_custodio || null,
        args.id_administrador_equipo || null,
        args.nombre_administrador || null
      ]
    );
    await client.end();
    return {
      content: [{ type: "text", text: `Activo registrado exitosamente con la etiqueta ${args.etiqueta}.` }]
    };
  }
);
*/
// Herramienta para ejecutar queries SQL validados
server.tool(
  "ejecutar-query-seguro",
  {
    query: z.string().describe("Consulta SQL a ejecutar (solo tablas y columnas permitidas)"),
    params: z.array(z.any()).optional().describe("Parámetros para la consulta SQL")
  },
  async ({ query, params }) => {
    // Listas blancas de tablas y columnas permitidas
    const allowedTables = {
      activos: [
        "id", "etiqueta_permanente_placa", "descripcion_activo", "tipo_activo", "marca", "modelo", "numero_serial", "nombre_organizacion", "organizacion_responsable", "ubicacion_responsable", "nombre_ubicacion", "id_custodio_responsable", "nombre_custodio", "id_administrador_equipo", "nombre_administrador", "estado", "created_at", "updated_at"
      ],
      prestamos: [
        "id", "fecha_salida", "fecha_regreso", "laboratorio", "actividad", "facultad", "id_responsable", "nombre_responsable", "estado_prestamo", "observaciones", "created_at", "updated_at"
      ],
      prestamo_activos: [
        "id", "prestamo_id", "activo_id", "cantidad", "created_at"
      ]
    };
    // Validar que solo se usen tablas y columnas permitidas
    const tableRegex = /from\s+(\w+)|into\s+(\w+)|update\s+(\w+)/gi;
    let match;
    while ((match = tableRegex.exec(query.toLowerCase())) !== null) {
      const table = match[1] || match[2] || match[3];
      if (!allowedTables[table]) {
        return { content: [{ type: "text", text: `Tabla no permitida: ${table}` }] };
      }
    }
    // Validar columnas (solo para UPDATE y INSERT)
    const colRegex = /set\s+([\w, =]+)/i;
    const insertRegex = /insert\s+into\s+\w+\s*\(([^)]+)\)/i;
    let colMatch = colRegex.exec(query.toLowerCase());
    if (colMatch) {
      const cols = colMatch[1].split(',').map(s => s.split('=')[0].trim());
      const tableMatch = /update\s+(\w+)/i.exec(query.toLowerCase());
      const table = tableMatch ? tableMatch[1] : null;
      if (table && allowedTables[table]) {
        for (const col of cols) {
          if (!allowedTables[table].includes(col)) {
            return { content: [{ type: "text", text: `Columna no permitida: ${col} en tabla ${table}` }] };
          }
        }
      }
    }
    let insertMatch = insertRegex.exec(query.toLowerCase());
    if (insertMatch) {
      const cols = insertMatch[1].split(',').map(s => s.trim());
      const tableMatch = /insert\s+into\s+(\w+)/i.exec(query.toLowerCase());
      const table = tableMatch ? tableMatch[1] : null;
      if (table && allowedTables[table]) {
        for (const col of cols) {
          if (!allowedTables[table].includes(col)) {
            return { content: [{ type: "text", text: `Columna no permitida: ${col} en tabla ${table}` }] };
          }
        }
      }
    }
    // Ejecutar el query si pasa validaciones
    const client = new Client({
      user: "postgres",
      host: "localhost",
      database: "postgres",
      password: "admin",
      port: 5432
    });
    await client.connect();
    try {
      const result = await client.query(query, params || []);
      await client.end();
      return { content: [{ type: "text", text: JSON.stringify(result.rows, null, 2) }] };
    } catch (error) {
      await client.end();
      return { content: [{ type: "text", text: `Error al ejecutar el query: ${error.message}` }] };
    }
  }
);

// escuchar las conexiones de los clientes

const transport = new StdioServerTransport();

await server.connect(transport);