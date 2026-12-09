#!/usr/bin/env node
import readline from 'node:readline';
import { handleMcpMessage } from '../src/server.mjs';

const rl = readline.createInterface({
  input: process.stdin,
  crlfDelay: Infinity,
});

rl.on('line', async (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  let parsed;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    process.stdout.write(
      JSON.stringify({
        jsonrpc: '2.0',
        id: null,
        error: { code: -32700, message: 'Parse error' },
      }) + '\n',
    );
    return;
  }
  try {
    const response = await handleMcpMessage(parsed);
    if (response !== null) {
      process.stdout.write(JSON.stringify(response) + '\n');
    }
  } catch (err) {
    process.stdout.write(
      JSON.stringify({
        jsonrpc: '2.0',
        id: parsed?.id ?? null,
        error: { code: -32603, message: err instanceof Error ? err.message : 'Internal error' },
      }) + '\n',
    );
  }
});
