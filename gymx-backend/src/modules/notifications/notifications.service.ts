import { Injectable, Logger } from "@nestjs/common";

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  async sendEmail(to: string, subject: string, body: string) {
    this.logger.log(`Email stub -> ${to}: ${subject}\n${body}`);
  }

  async sendSms(to: string, body: string) {
    this.logger.log(`SMS stub -> ${to}: ${body}`);
  }
}
