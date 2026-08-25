import type { UserContext } from "@chengta/auth";
import { Body, Controller, Get, HttpCode, Inject, Post, Query, UseGuards } from "@nestjs/common";
import { CurrentUser } from "../auth/current-user.decorator.js";
import { SessionGuard } from "../auth/session.guard.js";
import { AnalyticsService } from "./analytics.service.js";
import type {
  AnalyticsSummaryFilter,
  CreateAnalyticsEventInput,
  CreateFeedbackInput,
} from "./analytics.types.js";

@UseGuards(SessionGuard)
@Controller("api")
export class AnalyticsController {
  constructor(@Inject(AnalyticsService) private readonly service: AnalyticsService) {}

  @Post("events")
  @HttpCode(204)
  async recordEvent(@CurrentUser() user: UserContext, @Body() input: CreateAnalyticsEventInput) {
    await this.service.recordEvent(user, input);
  }

  @Post("feedback")
  @HttpCode(204)
  async recordFeedback(@CurrentUser() user: UserContext, @Body() input: CreateFeedbackInput) {
    await this.service.recordFeedback(user, input);
  }

  @Get("analytics/summary")
  summary(@CurrentUser() user: UserContext, @Query() filter: AnalyticsSummaryFilter) {
    return this.service.summary(user, filter);
  }
}
