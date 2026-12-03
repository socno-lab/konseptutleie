import {guideTool, findPage} from '../public/site-guide.js';

const protocolVersion = '2025-06-18';
const serverInfo = {name: 'konseptuell', title: 'Konseptuell', version: '1.0.0'};
const capabilities = {tools: {}};
export const serverCard = {version: '1.0', serverInfo, protocolVersion, capabilities,
  description: guideTool.description, transport: {type: 'streamable-http', endpoint: 'https://konseptuell.no/mcp'}};

export function wantsMarkdown(accept = '') {
  const weights = new Map();
  for (const entry of accept.toLowerCase().split(',')) {
    const [type, ...params] = entry.trim().split(';');
    const q = params.map(p => p.trim()).find(p => p.startsWith('q='));
    weights.set(type, q === undefined ? 1 : Number(q.slice(2)));
  }
  const md = weights.get('text/markdown') || 0;
  const html = weights.get('text/html') ?? weights.get('text/*') ?? weights.get('*/*') ?? 0;
  return md > 0 && md <= 1 && md >= html;
}

export function dispatchMcp(message) {
  const {id, method, params} = message;
  const fail = (code, detail) => ({jsonrpc: '2.0', id: id ?? null, error: {code, message: detail}});
  if (message.jsonrpc !== '2.0' || typeof method !== 'string' ||
      (id !== undefined && typeof id !== 'string' && !Number.isInteger(id))) return fail(-32600, 'Invalid request');
  if (id === undefined) return null;
  let result;
  switch (method) {
    case 'initialize':
      if (typeof params?.protocolVersion !== 'string') return fail(-32602, 'Missing protocolVersion');
      result = {protocolVersion, capabilities, serverInfo};
      break;
    case 'ping': result = {}; break;
    case 'tools/list': result = {tools: [guideTool]}; break;
    case 'tools/call':
      if (params?.name !== guideTool.name) return fail(-32602, 'Unknown tool');
      try { result = {content: [{type: 'text', text: JSON.stringify(findPage(params.arguments))}]}; }
      catch { return fail(-32602, 'Invalid tool arguments'); }
      break;
    default: return fail(-32601, 'Method not found');
  }
  return {jsonrpc: '2.0', id, result};
}
