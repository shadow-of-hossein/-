export class OnlineEngineServer {
  constructor({ supabaseUrl, projectId, secretKey, fetchImpl = fetch }) {
    if (!supabaseUrl || !projectId || !secretKey?.startsWith("he_sec_")) {
      throw new Error("آدرس سرور، شناسه پروژه و کلید خصوصی الزامی است.");
    }
    this.endpoint = `${supabaseUrl.replace(/\/$/, "")}/functions/v1/engine-server`;
    this.projectId = projectId;
    this.secretKey = secretKey;
    this.fetch = fetchImpl;
  }

  async request(action, namespace, key, value) {
    const response = await this.fetch(this.endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${this.secretKey}`,
        "X-Engine-Project": this.projectId,
      },
      body: JSON.stringify({ action, namespace, key, ...(action === "set" ? { value } : {}) }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || `Online Engine request failed (${response.status})`);
    return data;
  }

  get(namespace, key) { return this.request("get", namespace, key); }
  set(namespace, key, value) { return this.request("set", namespace, key, value); }
  delete(namespace, key) { return this.request("delete", namespace, key); }
}
