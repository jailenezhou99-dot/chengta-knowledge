import type { UserContext } from "@chengta/auth";
import type { ChatRequest } from "@chengta/shared";
import { Body, Controller, HttpCode, Inject, Post, UseGuards } from "@nestjs/common";
import { CurrentUser } from "../auth/current-user.decorator.js";
import { SessionGuard } from "../auth/session.guard.js";
import { ChatService } from "./chat.service.js";

@UseGuards(SessionGuard)
@Controller("api/chat")
export class ChatController {
  constructor(@Inject(ChatService) private readonly chatService: ChatService) {}

  @Post("messages")
  @HttpCode(200)
  answer(@CurrentUser() user: UserContext, @Body() request: ChatRequest) {
    return this.chatService.answer(user, request);
  }
}
