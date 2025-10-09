import { FastifyInstance } from 'fastify';
import { ForgeEvent, EVENT_TYPES } from '@forge/shared';
import { EventEmitter } from 'events';

class WebSocketManager extends EventEmitter {
  private connections = new Map<string, Set<any>>();

  addConnection(tenantId: string, connection: any) {
    if (!this.connections.has(tenantId)) {
      this.connections.set(tenantId, new Set());
    }
    this.connections.get(tenantId)!.add(connection);
  }

  removeConnection(tenantId: string, connection: any) {
    const tenantConnections = this.connections.get(tenantId);
    if (tenantConnections) {
      tenantConnections.delete(connection);
      if (tenantConnections.size === 0) {
        this.connections.delete(tenantId);
      }
    }
  }

  broadcast(tenantId: string, event: ForgeEvent) {
    const tenantConnections = this.connections.get(tenantId);
    if (tenantConnections) {
      const message = JSON.stringify(event);
      tenantConnections.forEach((connection) => {
        try {
          if (connection.readyState === 1) { // WebSocket.OPEN
            connection.send(message);
          } else {
            this.removeConnection(tenantId, connection);
          }
        } catch (error) {
          console.error('Error sending WebSocket message:', error);
          this.removeConnection(tenantId, connection);
        }
      });
    }
  }

  broadcastToAll(event: ForgeEvent) {
    this.connections.forEach((_, tenantId) => {
      this.broadcast(tenantId, event);
    });
  }
}

export const wsManager = new WebSocketManager();

export async function websocketPlugin(fastify: FastifyInstance) {
  fastify.register(async function (fastify) {
    fastify.get('/events', { websocket: true }, (connection, req) => {
      // Extract tenant from JWT token
      const token = req.headers.authorization?.replace('Bearer ', '');
      if (!token) {
        connection.socket.close(1008, 'No authorization token');
        return;
      }

      try {
        const decoded = fastify.jwt.verify(token);
        const tenantId = decoded.tenantId;

        // Add connection to manager
        wsManager.addConnection(tenantId, connection.socket);

        connection.socket.on('close', () => {
          wsManager.removeConnection(tenantId, connection.socket);
        });

        connection.socket.on('error', (error) => {
          console.error('WebSocket error:', error);
          wsManager.removeConnection(tenantId, connection.socket);
        });

        // Send welcome message
        connection.socket.send(JSON.stringify({
          type: 'connected',
          payload: { message: 'Connected to FORGE events' },
          timestamp: new Date(),
        }));
      } catch (error) {
        connection.socket.close(1008, 'Invalid token');
      }
    });
  }, { prefix: '/api/v1' });
}
