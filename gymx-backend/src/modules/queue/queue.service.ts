import { Injectable, Logger, OnModuleDestroy } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Queue } from "bullmq";

export type GymxJobName = "BookingCreated" | "ApplicationSubmitted" | "CafeOrderPaid" | "SendNotification" | "WodPublished";

@Injectable()
export class QueueService implements OnModuleDestroy {
  private readonly logger = new Logger(QueueService.name);
  private queue: Queue | null = null;

  constructor(config: ConfigService) {
    const url = config.get<string>("REDIS_URL");
    if (url) {
      this.queue = new Queue("gymx-events", { connection: { url } });
      this.logger.log("BullMQ connected via REDIS_URL");
    } else {
      this.logger.warn("REDIS_URL not set — jobs will log locally until Redis is configured");
    }
  }

  async enqueue(name: GymxJobName | string, payload: Record<string, unknown>) {
    if (!this.queue) {
      this.logger.log(`Job ${name} (stub): ${JSON.stringify(payload)}`);
      return;
    }
    await this.queue.add(name, payload, { removeOnComplete: 100 });
  }

  async onModuleDestroy() {
    await this.queue?.close();
  }
}
