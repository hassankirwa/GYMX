import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { AppController } from "./app.controller";
import { AppService } from "./app.service";
import { DrizzleModule } from "./database/drizzle.module";
import { AuthModule } from "./modules/auth/auth.module";
import { BookingsModule } from "./modules/bookings/bookings.module";
import { CatalogModule } from "./modules/catalog/catalog.module";
import { ClassesModule } from "./modules/classes/classes.module";
import { DashboardModule } from "./modules/dashboard/dashboard.module";
import { FacilitiesModule } from "./modules/facilities/facilities.module";
import { MembersModule } from "./modules/members/members.module";
import { NotificationsModule } from "./modules/notifications/notifications.module";
import { QueueModule } from "./modules/queue/queue.module";
import { RealtimeModule } from "./modules/realtime/realtime.module";
import { SessionsModule } from "./modules/sessions/sessions.module";
import { TrainersModule } from "./modules/trainers/trainers.module";
import { WorkflowsModule } from "./modules/workflows/workflows.module";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    DrizzleModule,
    QueueModule,
    RealtimeModule,
    NotificationsModule,
    AuthModule,
    FacilitiesModule,
    TrainersModule,
    ClassesModule,
    SessionsModule,
    MembersModule,
    BookingsModule,
    CatalogModule,
    DashboardModule,
    WorkflowsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
