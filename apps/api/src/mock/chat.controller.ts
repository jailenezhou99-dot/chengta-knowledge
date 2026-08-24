import type { ChatRequest } from "@chengta/shared";
import { Body, Controller, Post } from "@nestjs/common";
// biome-ignore lint/style/useImportType: NestJS needs the class at runtime for dependency injection metadata.
import { MockChatService } from "./chat.service.js";

@Controller("api/chat")
export class MockChatController {
  constructor(private readonly chatService: MockChatService) {}

  @Post("messages")
  answer(@Body() request: ChatRequest) {
    return this.chatService.answer(request);
  }
}
