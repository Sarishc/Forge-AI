import websocket from '@fastify/websocket';
import { FastifyInstance, FastifyPluginOptions } from 'fastify';
import { WebSocketMessage, FORGE_EVENTS } from '@forge/shared';
import { FORGE_CONSTANTS } from '@forge/shared';

export async function setupWebSocket(fastify: FastifyInstance, options: FastifyPluginOptions) {
  await fastify.register(websocket);

  // WebSocket connection manager
  const connections = new Map<string, any>();

  fastify.get(FORGE_CONSTANTS.WS_PREFIX, { websocket: true }, (connection, req) => {
    const connectionId = req.headers['sec-websocket-key'] as string;
    connections.set(connectionId, connection);

    connection.socket.on('message', async (message) => {
      try {
        const data = JSON.parse(message.toString());
        
        // Handle authentication
        if (data.type === 'auth') {
          try {
            const token = data.token;
            const decoded = fastify.jwt.verify(token);
            connection.user = decoded;
            connection.send(JSON.stringify({
              type: 'auth_success',
              message: 'Authenticated successfully'
            }));
          } catch (error) {
            connection.send(JSON.stringify({
              type: 'auth_error',
              message: 'Invalid token'
            }));
            connection.socket.close();
            return;
          }
        }

        // Handle ping/pong
        if (data.type === 'ping') {
          connection.send(JSON.stringify({ type: 'pong' }));
        }

      } catch (error) {
        connection.send(JSON.stringify({
          type: 'error',
          message: 'Invalid message format'
        }));
      }
    });

    connection.socket.on('close', () => {
      connections.delete(connectionId);
    });

    // Send welcome message
    connection.send(JSON.stringify({
      type: 'connected',
      message: 'Connected to FORGE WebSocket'
    }));
  });

  // Broadcast message to all connections for a tenant
  fastify.decorate('broadcastToTenant', (tenantId: string, message: WebSocketMessage) => {
    const tenantConnections = Array.from(connections.values()).filter(
      conn => conn.user?.tenantId === tenantId
    );

    tenantConnections.forEach(connection => {
      if (connection.socket.readyState === 1) { // WebSocket.OPEN
        connection.send(JSON.stringify(message));
      }
    });
  });

  // Broadcast message to specific user
  fastify.decorate('broadcastToUser', (userId: string, message: WebSocketMessage) => {
    const userConnections = Array.from(connections.values()).filter(
      conn => conn.user?.id === userId
    );

    userConnections.forEach(connection => {
      if (connection.socket.readyState === 1) { // WebSocket.OPEN
        connection.send(JSON.stringify(message));
      }
    });
  });

  // Broadcast message to all connections
  fastify.decorate('broadcast', (message: WebSocketMessage) => {
    connections.forEach(connection => {
      if (connection.socket.readyState === 1) { // WebSocket.OPEN
        connection.send(JSON.stringify(message));
      }
    });
  });

  // Event emitter for job/run events
  fastify.decorate('emitEvent', (event: WebSocketMessage) => {
    // Broadcast to tenant
    fastify.broadcastToTenant(event.tenant_id, event);

    // Log event for audit
    fastify.log.info(`Event emitted: ${event.type}`, { event });
  });

  // Start heartbeat
  setInterval(() => {
    const heartbeatMessage = {
      type: 'heartbeat',
      timestamp: new Date().toISOString()
    };

    connections.forEach(connection => {
      if (connection.socket.readyState === 1) { // WebSocket.OPEN
        connection.send(JSON.stringify(heartbeatMessage));
      }
    });
  }, FORGE_CONSTANTS.WS_HEARTBEAT_INTERVAL);
}

declare module 'fastify' {
  interface FastifyInstance {
    broadcastToTenant: (tenantId: string, message: WebSocketMessage) => void;
    broadcastToUser: (userId: string, message: WebSocketMessage) => void;
    broadcast: (message: WebSocketMessage) => void;
    emitEvent: (event: WebSocketMessage) => void;
  }
}
