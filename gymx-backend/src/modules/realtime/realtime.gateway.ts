import { Logger } from "@nestjs/common";
import { SubscribeMessage, WebSocketGateway, WebSocketServer } from "@nestjs/websockets";
import type { Server } from "socket.io";

@WebSocketGateway({ cors: { origin: true, credentials: true }, namespace: "/realtime" })
export class RealtimeGateway {
  private readonly logger = new Logger(RealtimeGateway.name);

  @WebSocketServer()
  server!: Server;

  emitFacility(channel: "frontdesk" | "coach" | "cafe", facilityId: string, event: string, payload: unknown) {
    const room = `${channel}:${facilityId}`;
    this.server?.to(room).emit(event, payload);
    this.logger.debug(`emit ${event} -> ${room}`);
  }

  @SubscribeMessage("join")
  handleJoin(client: { join: (room: string) => void }, data: { room: string }) {
    if (data?.room) client.join(data.room);
    return { joined: data?.room };
  }
}
