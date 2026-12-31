import { createClient } from "https://esm.sh/@supabase/supabase-js@2.121.0";
import { assertSafeEvent, buildRoomTopic, createRoomCode } from "../core.mjs";

export class OnlineEngine {
  constructor({ supabaseUrl, publishableKey, projectId, publicKey, displayName = "بازیکن" }) {
    if (!supabaseUrl || !publishableKey || !projectId || !publicKey) {
      throw new Error("آدرس سرور، کلید عمومی Supabase و مشخصات پروژه الزامی است.");
    }
    this.projectId = projectId;
    this.publicKey = publicKey;
    this.displayName = String(displayName).slice(0, 32);
    this.client = createClient(supabaseUrl, publishableKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
    });
    this.user = null;
    this.channel = null;
    this.roomCode = null;
    this.eventHandlers = new Set();
    this.chatHandlers = new Set();
    this.presenceHandlers = new Set();
  }

  async connect() {
    const { data: sessionData, error: sessionError } = await this.client.auth.getSession();
    if (sessionError) throw sessionError;
    let session = sessionData.session;
    if (!session) {
      const { data, error } = await this.client.auth.signInAnonymously({
        options: { data: { engine_project: this.projectId } },
      });
      if (error) throw new Error(`ورود خودکار مهمان انجام نشد: ${error.message}`);
      session = data.session;
    }
    this.user = session.user;

    const { data: validation, error: validationError } = await this.client.functions.invoke("engine-client", {
      body: { action: "validate_project", projectId: this.projectId, publicKey: this.publicKey },
    });
    if (validationError || !validation?.ok) {
      throw new Error(validationError?.message || validation?.error || "پروژه آنلاین معتبر نیست.");
    }
    return { userId: this.user.id };
  }

  async createRoom() {
    if (!this.user) await this.connect();
    const code = createRoomCode();
    await this.joinRoom(code);
    return code;
  }

  async joinRoom(roomCode) {
    if (!this.user) await this.connect();
    const code = String(roomCode ?? "").toUpperCase();
    const topic = buildRoomTopic(this.projectId, code);
    if (this.channel) await this.disconnect();

    const channel = this.client.channel(topic, {
      config: {
        broadcast: { ack: true },
        presence: { key: this.user.id },
      },
    });

    channel
      .on("broadcast", { event: "engine-event" }, ({ payload }) => {
        for (const handler of this.eventHandlers) handler(payload);
      })
      .on("broadcast", { event: "engine-chat" }, ({ payload }) => {
        for (const handler of this.chatHandlers) handler(payload);
      })
      .on("presence", { event: "sync" }, () => {
        const state = channel.presenceState();
        for (const handler of this.presenceHandlers) handler(state);
      });

    await new Promise((resolve, reject) => {
      channel.subscribe((status, error) => {
        if (status === "SUBSCRIBED") resolve();
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          reject(error || new Error("اتصال به اتاق برقرار نشد."));
        }
      });
    });

    this.channel = channel;
    this.roomCode = code;
    await channel.track({
      userId: this.user.id,
      displayName: this.displayName,
      joinedAt: new Date().toISOString(),
    });
    return { roomCode: code };
  }

  async send(eventName, payload) {
    if (!this.channel) throw new Error("ابتدا باید به یک اتاق متصل شوید.");
    assertSafeEvent(eventName, payload);
    return this.channel.send({
      type: "broadcast",
      event: "engine-event",
      payload: {
        event: eventName,
        data: payload ?? null,
        from: this.user.id,
        sentAt: new Date().toISOString(),
      },
    });
  }

  async sendChat(message) {
    if (!this.channel) throw new Error("ابتدا باید به یک اتاق متصل شوید.");
    const text = String(message ?? "").trim();
    if (!text || text.length > 1000) throw new Error("پیام باید بین ۱ تا ۱۰۰۰ نویسه باشد.");
    return this.channel.send({
      type: "broadcast",
      event: "engine-chat",
      payload: {
        text,
        from: this.user.id,
        displayName: this.displayName,
        sentAt: new Date().toISOString(),
      },
    });
  }

  async setPresence(status = "online") {
    if (!this.channel) throw new Error("ابتدا باید به یک اتاق متصل شوید.");
    return this.channel.track({
      userId: this.user.id,
      displayName: this.displayName,
      status: String(status).slice(0, 24),
      updatedAt: new Date().toISOString(),
    });
  }

  onEvent(handler) { this.eventHandlers.add(handler); return () => this.eventHandlers.delete(handler); }
  onChat(handler) { this.chatHandlers.add(handler); return () => this.chatHandlers.delete(handler); }
  onPresence(handler) { this.presenceHandlers.add(handler); return () => this.presenceHandlers.delete(handler); }

  async disconnect() {
    if (!this.channel) return;
    const channel = this.channel;
    this.channel = null;
    this.roomCode = null;
    await channel.untrack().catch(() => {});
    await this.client.removeChannel(channel);
  }
}
