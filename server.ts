/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { compilePrompt, compilerHistory } from "./server/compiler.js";
import { BENCHMARKS } from "./server/benchmarks.js";

// Load local environment variables
dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// In-memory runtime database for simulation execution!
// Keys are the database table names. Values are arrays of row objects.
// Cleans/resets when a brand new app is compiled.
let mockDbStore: Record<string, any[]> = {};
let mockLogs: Array<{ timestamp: string; type: 'api_call' | 'db_write' | 'db_read' | 'auth_check'; message: string }> = [];

// API Route: Compile Prompt (Main multi-stage pipeline)
app.post("/api/compile", async (req, res) => {
  const { prompt, mode } = req.body;
  if (!prompt || typeof prompt !== 'string') {
    return res.status(400).json({ error: "A prompt is required for compilation." });
  }

  const selectedMode = mode === 'thorough' ? 'thorough' : 'fast';

  try {
    const result = await compilePrompt(prompt, selectedMode);
    
    // Clear in-memory database store and logs to host the newly compiled application!
    mockDbStore = {};
    mockLogs = [];

    // Let's populate the mock database with some initial seed rows generated intelligently based on column types!
    if (result.appSchema?.dbSchema?.tables) {
      for (const table of result.appSchema.dbSchema.tables) {
        mockDbStore[table.name] = [];
        
        // Let's create 3 mock records for each table to make the simulated execution feel instantly alive and rich!
        for (let i = 1; i <= 3; i++) {
          const row: Record<string, any> = {};
          for (const col of table.columns) {
            if (col.isPrimary) {
              row[col.name] = i;
            } else {
              switch (col.type) {
                case 'string':
                  row[col.name] = col.name.toLowerCase().includes('name') 
                    ? `Sample ${table.name.substring(0, table.name.length-1 || 4)} ${i}` 
                    : `${col.name} data row #${i}`;
                  break;
                case 'number':
                  row[col.name] = col.name.toLowerCase().includes('price') || col.name.toLowerCase().includes('salary')
                    ? Math.round((25 + Math.random() * 500) * 100) / 100
                    : Math.round(Math.random() * 100);
                  break;
                case 'boolean':
                  row[col.name] = Math.random() > 0.4;
                  break;
                case 'timestamp':
                  row[col.name] = new Date(Date.now() - i * 24 * 3600 * 1000).toISOString();
                  break;
                case 'relation':
                  row[col.name] = i; // Link relation id field
                  break;
                default:
                  row[col.name] = `Placeholder ${i}`;
              }
            }
          }
          mockDbStore[table.name].push(row);
        }
      }
      
      mockLogs.push({
        timestamp: new Date().toISOString(),
        type: 'db_write',
        message: `Seeded ${result.appSchema.dbSchema.tables.length} tables with test data rows inside the in-memory simulator database.`
      });
    }

    res.json(result);
  } catch (error: any) {
    console.error("Compile endpoint crashed:", error);
    res.status(500).json({ error: error.message || "An internal error occurred during compilation." });
  }
});

// API Route: Reset / Seed simulated database table
app.post("/api/simulator/reset", (req, res) => {
  mockDbStore = {};
  mockLogs = [];
  res.json({ success: true, message: "Simulation DB reset successfully." });
});

// API Route: Read database tables from simulation state
app.get("/api/simulator/db", (req, res) => {
  res.json({ database: mockDbStore, logs: mockLogs });
});

// API Route: Simulate generic query/CRUD operations for DB tables
app.post("/api/simulator/db/query", (req, res) => {
  const { table, action, data } = req.body;
  if (!table) {
    return res.status(400).json({ error: "Target table is missing from query query." });
  }

  if (!mockDbStore[table]) {
    mockDbStore[table] = [];
  }

  const timestamp = new Date().toISOString();

  if (action === 'insert') {
    const row = { ...data };
    // Assign incremental id
    if (!row.id) {
      row.id = mockDbStore[table].length + 1;
    }
    mockDbStore[table].push(row);
    mockLogs.push({
      timestamp,
      type: 'db_write',
      message: `[DB WRITE]: Row inserted in table '${table}' -> ${JSON.stringify(row)}`
    });
    return res.json({ success: true, row });
  }

  if (action === 'delete') {
    const { id } = data || {};
    mockDbStore[table] = mockDbStore[table].filter(r => r.id !== id && r.ID !== id);
    mockLogs.push({
      timestamp,
      type: 'db_write',
      message: `[DB WRITE]: Deleted row with id '${id}' from '${table}'`
    });
    return res.json({ success: true });
  }

  // default read query
  mockLogs.push({
    timestamp,
    type: 'db_read',
    message: `[DB READ]: Executed SELECT * query on simulated table '${table}' (read ${mockDbStore[table].length} matches).`
  });
  res.json({ success: true, rows: mockDbStore[table] });
});

// API Route: Simulate API endpoint execution with auth rules checking and state persist
app.post("/api/simulator/api/call", (req, res) => {
  const { endpointId, method, path: epPath, role, payload } = req.body;
  const timestamp = new Date().toISOString();

  mockLogs.push({
    timestamp,
    type: 'auth_check',
    message: `[AUTH CHK]: Verifying access of role '${role || "Guest"}' to endpoint '${method} ${epPath}'...`
  });

  // Perform simple logical mock auth checks
  if (role === 'Guest' && (method !== 'GET' || epPath.includes('admin') || epPath.includes('billing') || epPath.includes('analytics'))) {
    mockLogs.push({
      timestamp,
      type: 'auth_check',
      message: `[AUTH FAILED]: Role 'Guest' is strictly blocked from accessing REST endpoint '${method} ${epPath}'. Permission Denied (403).`
    });
    return res.status(403).json({
      success: false,
      error: `Permission Denied. Role 'Guest' lacks authorized read/write permission to path ${epPath}.`
    });
  }

  mockLogs.push({
    timestamp,
    type: 'api_call',
    message: `[API RESOLVER]: Authorized matched. Invoking handler for '${method} ${epPath}' under context of role '${role}'.`
  });

  // If writing or mutating, match table and insert
  const tableTarget = req.body.tableTarget;
  if (tableTarget && mockDbStore[tableTarget]) {
    if (method === 'POST' || method === 'PUT') {
      const newRow = { id: mockDbStore[tableTarget].length + 1, ...payload };
      mockDbStore[tableTarget].push(newRow);
      mockLogs.push({
        timestamp,
        type: 'db_write',
        message: `[DB WRITE]: REST API mutation successfully committed new row to table '${tableTarget}': ${JSON.stringify(newRow)}`
      });
      return res.json({
        success: true,
        message: "API invocation succeeded, DB logs updated.",
        data: newRow
      });
    }
  }

  // Default read operation mimicking database row fetch
  const results = tableTarget && mockDbStore[tableTarget] ? mockDbStore[tableTarget] : [{ id: 1, message: "Standard API return payload mock." }];
  res.json({
    success: true,
    message: "GET endpoint resolved successfully.",
    data: results
  });
});

// API Route: Load benchmarks and stats
app.get("/api/benchmarks", (req, res) => {
  res.json(BENCHMARKS);
});

// API Route: Retrieve historical compile runs (for analytics dashboard)
app.get("/api/history", (req, res) => {
  res.json(compilerHistory);
});

// Serve frontend SPA routing via Vite / production express resolver
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`AI Compiler app server running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
