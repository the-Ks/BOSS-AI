(function initBossProviderCatalog(root, factory) {
  const exported = factory();
  if (typeof module === "object" && module.exports) module.exports = exported;
  root.BossProviderCatalog = exported;
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  const SCHEMA_VERSION = "ai_provider_catalog.v1";
  const CUSTOM_PROVIDER_ID = "custom-openai-compatible";
  const PROVIDER_PRESETS = Object.freeze([
    Object.freeze({
      provider_id: "deepseek",
      provider_name: "DeepSeek",
      provider_kind: "deepseek",
      endpoint: "https://api.deepseek.com/v1/chat/completions",
      model: "deepseek-v4-flash",
      supports_json_object: true,
      required_host: true,
    }),
    Object.freeze({
      provider_id: "openai",
      provider_name: "OpenAI",
      provider_kind: "openai_compatible",
      endpoint: "https://api.openai.com/v1/chat/completions",
      model: "gpt-4o-mini",
      supports_json_object: true,
      required_host: true,
    }),
    Object.freeze({
      provider_id: "moonshot",
      provider_name: "Moonshot / Kimi",
      provider_kind: "openai_compatible",
      endpoint: "https://api.moonshot.cn/v1/chat/completions",
      model: "moonshot-v1-8k",
      supports_json_object: true,
      required_host: true,
    }),
    Object.freeze({
      provider_id: "zhipu",
      provider_name: "智谱 GLM",
      provider_kind: "openai_compatible",
      endpoint: "https://open.bigmodel.cn/api/paas/v4/chat/completions",
      model: "glm-4-flash",
      supports_json_object: false,
      required_host: true,
    }),
    Object.freeze({
      provider_id: "qwen",
      provider_name: "通义千问",
      provider_kind: "openai_compatible",
      endpoint: "https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions",
      model: "qwen-plus",
      supports_json_object: true,
      required_host: true,
    }),
    Object.freeze({
      provider_id: CUSTOM_PROVIDER_ID,
      provider_name: "自定义 OpenAI 兼容服务",
      provider_kind: "openai_compatible",
      endpoint: "",
      model: "",
      supports_json_object: true,
      required_host: false,
    }),
  ]);
  const PRESET_BY_ID = new Map(PROVIDER_PRESETS.map((item) => [item.provider_id, item]));
  const LOOPBACK_HOSTS = new Set(["localhost", "localhost.localdomain", "0.0.0.0", "::1", "[::1]"]);

  function text(value, limit = 240) {
    return String(value || "").replace(/\s+/g, " " ).trim().slice(0, limit);
  }

  function providerPreset(providerId) {
    return PRESET_BY_ID.get(String(providerId || "").trim()) || PRESET_BY_ID.get(CUSTOM_PROVIDER_ID);
  }

  function providerOptions() {
    return PROVIDER_PRESETS.map((item) => ({ ...item }));
  }

  function isPrivateIpv4(hostname) {
    const parts = hostname.split(".");
    if (parts.length !== 4 || parts.some((part) => !/^\d+$/.test(part))) return false;
    const numbers = parts.map(Number);
    if (numbers.some((part) => part < 0 || part > 255)) return true;
    return numbers[0] === 0
      || numbers[0] === 10
      || numbers[0] === 127
      || (numbers[0] === 100 && numbers[1] >= 64 && numbers[1] <= 127)
      || (numbers[0] === 192 && numbers[1] === 168)
      || (numbers[0] === 192 && numbers[1] === 0 && numbers[2] === 0)
      || (numbers[0] === 192 && numbers[1] === 0 && numbers[2] === 2)
      || (numbers[0] === 192 && numbers[1] === 88 && numbers[2] === 99)
      || (numbers[0] === 172 && numbers[1] >= 16 && numbers[1] <= 31)
      || (numbers[0] === 169 && numbers[1] === 254)
      || (numbers[0] === 198 && (numbers[1] === 18 || numbers[1] === 19))
      || (numbers[0] === 198 && numbers[1] === 51 && numbers[2] === 100)
      || (numbers[0] === 203 && numbers[1] === 0 && numbers[2] === 113)
      || numbers[0] >= 224;
  }

  function isUnsafeHostname(hostname) {
    const host = String(hostname || "").toLowerCase().replace(/\.+$/, "");
    const bareIpv6 = host.replace(/^\[/, "").replace(/\]$/, "");
    return LOOPBACK_HOSTS.has(host)
      || !host.includes(".")
      || host.endsWith(".local")
      || host.endsWith(".localhost")
      || host.endsWith(".internal")
      || host.endsWith(".lan")
      || host.endsWith(".home")
      || isPrivateIpv4(host)
      || bareIpv6.includes(":");
  }

  function isSafeEndpointUrl(value) {
    try {
      const raw = String(value || "").trim();
      if (!raw || /\s/.test(raw)) return false;
      const url = new URL(raw);
      const hostname = String(url.hostname || "").toLowerCase();
      if (url.protocol !== "https:" || !hostname) return false;
      if (url.username || url.password || url.search || url.hash) return false;
      if (isUnsafeHostname(hostname)) return false;
      return true;
    } catch (_error) {
      return false;
    }
  }

  function normalizeEndpoint(raw, fallback = "") {
    const candidate = text(raw || fallback, 500);
    if (!candidate) return "";
    if (!isSafeEndpointUrl(candidate)) return "";
    const url = new URL(candidate);
    let pathname = url.pathname.replace(/\/+$/, "");
    if (!pathname) pathname = "/v1/chat/completions";
    else if (/\/v1$/i.test(pathname)) pathname += "/chat/completions";
    else if (!/\/chat\/completions$/i.test(pathname)) pathname += "/chat/completions";
    url.pathname = pathname;
    return url.toString();
  }

  function originPattern(endpoint) {
    if (!isSafeEndpointUrl(endpoint)) return "";
    const url = new URL(endpoint);
    return `${url.origin}/*`;
  }

  function normalizeProviderId(raw) {
    const id = text(raw, 80);
    return PRESET_BY_ID.has(id) ? id : CUSTOM_PROVIDER_ID;
  }

  function normalizeProviderConfig(raw = {}) {
    const source = raw && typeof raw === "object" ? raw : {};
    const providerId = normalizeProviderId(source.provider_id || source.provider || "deepseek");
    const preset = providerPreset(providerId);
    const endpoint = normalizeEndpoint(source.endpoint, preset.endpoint);
    const model = text(source.model || preset.model, 160);
    return {
      schema_version: SCHEMA_VERSION,
      provider_id: providerId,
      provider_name: preset.provider_name,
      provider_kind: preset.provider_kind,
      endpoint,
      model,
      supports_json_object: source.supports_json_object === false ? false : preset.supports_json_object !== false,
      origin_pattern: originPattern(endpoint),
    };
  }

  function validateProviderConfig(raw = {}) {
    const source = raw && typeof raw === "object" ? raw : {};
    const providerId = normalizeProviderId(source.provider_id || source.provider || "deepseek");
    const preset = providerPreset(providerId);
    const endpointInput = text(source.endpoint, 500);
    const endpoint = normalizeEndpoint(endpointInput, preset.endpoint);
    if (!endpoint) return { ok: false, error_code: "AI_PROVIDER_ENDPOINT_INVALID", config: normalizeProviderConfig({ ...source, provider_id: providerId, endpoint: "" }) };
    const model = text(source.model || preset.model, 160);
    if (!model) return { ok: false, error_code: "AI_PROVIDER_MODEL_MISSING", config: normalizeProviderConfig({ ...source, provider_id: providerId, endpoint, model }) };
    return { ok: true, error_code: "", config: normalizeProviderConfig({ ...source, provider_id: providerId, endpoint, model }) };
  }

  return {
    SCHEMA_VERSION,
    CUSTOM_PROVIDER_ID,
    PROVIDER_PRESETS,
    providerOptions,
    providerPreset,
    normalizeProviderId,
    normalizeProviderConfig,
    validateProviderConfig,
    normalizeEndpoint,
    isSafeEndpointUrl,
    originPattern,
  };
});
