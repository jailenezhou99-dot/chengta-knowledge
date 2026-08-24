import type { ChatRequest } from "@chengta/shared";
import { Body, Controller, Inject, Post } from "@nestjs/common";
import { MockChatService } from "./chat.service.js";

@Controller("api/chat")
export class MockChatController {
  constructor(@Inject(MockChatService) private readonly chatService: MockChatService) {}

  @Post("messages")
  answer(@Body() request: ChatRequest) {
    return this.chatService.answer(request);
  }
}
