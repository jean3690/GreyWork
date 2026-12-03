import { hasHostCommands, invoke, listen, type UnlistenFn } from "@greywork/host-ipc";
import type { LlmAgentParams, LlmChatParams, LlmClient, LlmConnection, LlmEventEnvelope } from "./transports";

const EVENT_NAME = "llm://event";

/** 宿主传输：经 @greywork/host-ipc 门面调用 Rust LLM 宿主（密钥宿主侧解析）。类名是 Tauri 壳时代的沿袭。 */
export class HostLlmTransport implements LlmClient {
  readonly available = true;

  isAvailable(): boolean {
    return hasHostCommands();
  }

  async chat(params: LlmChatParams): Promise<number> {
    return invoke<number>("llm_chat_start", {
      baseUrl: params.baseUrl,
      model: params.model,
      apiKeyEnv: params.apiKeyEnv ?? "",
      messages: params.messages,
      reasoningEffort: params.reasoningEffort ?? "",
      headers: params.headers ?? {},
      temperature: params.temperature ?? null,
      maxTokens: params.maxTokens ?? null,
      ...(params.stream !== undefined ? { stream: params.stream } : {}),
      ...(params.extraBody !== undefined ? { extraBody: params.extraBody } : {}),
      clientToken: params.clientToken ?? "",
    });
  }

  async stop(requestId: number): Promise<void> {
    await invoke("llm_chat_stop", { requestId });
  }

  async agentRun(params: LlmAgentParams): Promise<number> {
    return invoke<number>("llm_agent_start", {
      baseUrl: params.baseUrl,
      model: params.model,
      apiKeyEnv: params.apiKeyEnv ?? "",
      messages: params.messages,
      reasoningEffort: params.reasoningEffort ?? "",
      headers: params.headers ?? {},
      temperature: params.temperature ?? null,
      maxTokens: params.maxTokens ?? null,
      maxRounds: params.maxRounds ?? null,
      ...(params.stream !== undefined ? { stream: params.stream } : {}),
      ...(params.extraBody !== undefined ? { extraBody: params.extraBody } : {}),
      clientToken: params.clientToken ?? "",
      cwd: params.cwd ?? null,
      permissionTier: params.permissionTier ?? null,
      mcpServers: params.mcpServers ?? null,
      providers: params.providers ?? null,
      contextTokens: params.contextTokens ?? null,
    });
  }

  async stopAgent(requestId: number): Promise<void> {
    await invoke("llm_agent_stop", { requestId });
  }

  async onEvent(listener: (event: LlmEventEnvelope) => void): Promise<() => void> {
    const unlisten: UnlistenFn = await listen<LlmEventEnvelope>(EVENT_NAME, (event) => {
      listener(event.payload);
    });
    return () => unlisten();
  }

  async listModels(connection: LlmConnection): Promise<string[]> {
    return invoke<string[]>("llm_list_models", {
      baseUrl: connection.baseUrl,
      apiKeyEnv: connection.apiKeyEnv ?? "",
      headers: connection.headers ?? {},
    });
  }
}
