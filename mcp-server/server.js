const readline = require('node:readline');
const fs = require('node:fs');
const path = require('node:path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const pool = require('../db/pool');
const { listUpcomingEvents } = require('../services/events');
const {
  registerForEvent,
  listMyRegistrations,
} = require('../services/registrations');

// Read lectures once when the server starts
const lectures = JSON.parse(fs.readFileSync(path.join(__dirname, 'lectures.json'), 'utf8'));

// Tool result: one text part, and whether the tool failed
function textResult(id, text, isError) {
  return { jsonrpc: '2.0', id: id, result: { content: [{ type: 'text', text: text }], isError: isError } };
}

// The tools this server offers. The description is what the model reads to choose.
const tools = [
  {
    name: 'upcoming_events',
    description: 'Lists upcoming club events together with remaining free spots for the signed-in user.',
    inputSchema: {
      type: 'object',
      properties: { token: { type: 'string', description: 'MCP session token' } },
      required: ['token'],
    },
  },
  {
    name: 'my_registrations',
    description: 'Lists club events registered for by the token owner.',
    inputSchema: {
      type: 'object',
      properties: { token: { type: 'string', description: 'MCP session token' } },
      required: ['token'],
    },
  },
  {
    name: 'register_event',
    description: 'Registers the signed-in member for an event and refuses full events.',
    inputSchema: {
      type: 'object',
      properties: {
        token: { type: 'string', description: 'MCP session token' },
        eventId: { type: 'integer', description: 'Club event ID' },
      },
      required: ['token', 'eventId'],
    },
  },
  {
    name: 'find_lecture',
    description: 'Return the title and topics of one course lecture by its number, 1 to 12. Use it when asked what a lecture covers.',
    inputSchema: {
      type: 'object',
      properties: { number: { type: 'integer', description: 'Lecture number, 1 to 12' } },
      required: ['number'],
    },
  },
  {
    name: 'list_lectures',
    description: 'List the number and title of every course lecture. Use it when asked what the course covers.',
    inputSchema: { type: 'object', properties: {} },
  },
];

// Print one reply as one line of JSON on stdout
function send(reply) {
  process.stdout.write(JSON.stringify(reply) + '\n');
}

// Decide what to answer. Return the reply, or null to answer nothing.
async function handle(msg) {
  if (msg.method === 'initialize') {
    return {
      jsonrpc: '2.0',
      id: msg.id,
      result: {
        protocolVersion: msg.params.protocolVersion,
        capabilities: { tools: {} },
        serverInfo: { name: 'lectures', version: '0.1.0' },
      },
    };
  }

  if (msg.method === 'notifications/initialized') {
    return null; // A notification: it has no id and gets no reply
  }

  if (msg.method === 'tools/list') {
    return { jsonrpc: '2.0', id: msg.id, result: { tools: tools } };
  }

  if (msg.method === 'tools/call') {
    const name = msg.params.name;
    const args = msg.params.arguments || {};
    const callerToken = process.env.MCP_TOKEN;

    function requireCaller() {
      if (!callerToken || args.token !== callerToken) {
        return null;
      }
      const userId = Number(args.userId || process.env.MCP_USER_ID);
      return Number.isInteger(userId) && userId > 0 ? { id: userId } : null;
    }

    const caller = requireCaller();
    if (name === 'upcoming_events' || name === 'my_registrations' || name === 'register_event') {
      if (!caller) {
        return textResult(msg.id, 'Authentication required', true);
      }
    }

    if (name === 'upcoming_events') {
      const events = await listUpcomingEvents(pool);
      return textResult(msg.id, JSON.stringify(events), false);
    }

    if (name === 'my_registrations') {
      const registrations = await listMyRegistrations(pool, caller.id);
      return textResult(msg.id, JSON.stringify(registrations), false);
    }

    if (name === 'register_event') {
      try {
        const registration = await registerForEvent(pool, args.eventId, caller.id);
        return textResult(msg.id, JSON.stringify(registration), false);
      } catch (error) {
        if (error.code === 'EVENT_FULL') {
          return textResult(msg.id, 'This event is full', true);
        }
        if (error.code === 'ALREADY_REGISTERED') {
          return textResult(msg.id, 'Already registered for this event', true);
        }
        return textResult(msg.id, error.message || 'Registration failed', true);
      }
    }

    if (name === 'find_lecture') {
      const lecture = lectures.find((l) => l.number === args.number);
      if (!lecture) {
        // The tool ran and failed: a normal result the model can read, marked isError
        return textResult(msg.id, 'There is no lecture ' + args.number + '. The course has lectures 1 to 12.', true);
      }
      return textResult(msg.id, 'Lecture ' + lecture.number + ': ' + lecture.title + '. Topics: ' + lecture.topics, false);
    }

    if (name === 'list_lectures') {
      return textResult(msg.id, lectures.map((l) => l.number + '. ' + l.title).join('\n'), false);
    }

    // A tool we never offered: the message itself is wrong, so it is a protocol error
    return { jsonrpc: '2.0', id: msg.id, error: { code: -32602, message: 'Unknown tool: ' + name } };
  }

  if (msg.id !== undefined) {
    // Any other request we do not know
    return { jsonrpc: '2.0', id: msg.id, error: { code: -32601, message: 'Unknown method: ' + msg.method } };
  }

  return null;
}

const lines = readline.createInterface({ input: process.stdin });

lines.on('line', async (line) => {
  console.error('got: ' + line);
  const reply = await handle(JSON.parse(line));
  if (reply) send(reply);
});