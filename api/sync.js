import crypto from "node:crypto";

const CODE_REGEX = /^PP-[A-Z2-9]{4}-[A-Z2-9]{4}$/;
const TTL_SECONDS = 60 * 60 * 24 * 180; // 180 ngày (tự gia hạn mỗi lần đồng bộ)
const MAX_PAYLOAD_BYTES = 64 * 1024;

function getRedisConfig() {
  let url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || "";
  let token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || "";

  if (!url || !token) {
    for (const [k, v] of Object.entries(process.env)) {
      if (!v) continue;
      if (k.endsWith("_REST_URL") || k.endsWith("_REST_API_URL")) {
        const prefix = k.replace(/_REST(_API)?_URL$/, "");
        const matchingToken =
          process.env[`${prefix}_REST_TOKEN`] ||
          process.env[`${prefix}_REST_API_TOKEN`] ||
          "";
        if (matchingToken) {
          url = v;
          token = matchingToken;
          break;
        }
      }
    }
  }

  return { url: url.replace(/\/+$/, ""), token };
}

function normalizeCode(raw) {
  if (typeof raw !== "string") return "";
  const clean = raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const body = clean.startsWith("PP") ? clean.slice(2) : clean;
  if (body.length !== 8) return "";
  const formatted = `PP-${body.slice(0, 4)}-${body.slice(4, 8)}`;
  return CODE_REGEX.test(formatted) ? formatted : "";
}

function toRedisKey(code) {
  const hash = crypto.createHash("sha256").update(`petit-planet:${code}`).digest("hex").slice(0, 32);
  return `pp_sync:${hash}`;
}

async function redisCommand(config, args) {
  const res = await fetch(config.url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(args),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Redis error ${res.status}: ${errText}`);
  }
  return res.json();
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  const config = getRedisConfig();
  if (!config.url || !config.token) {
    return res.status(503).json({
      configured: false,
      error: "Chưa nối Upstash Redis trong Vercel Storage.",
    });
  }

  try {
    if (req.method === "GET") {
      const code = normalizeCode(req.query?.code || "");
      if (!code) {
        return res.status(400).json({ configured: true, error: "Mã đồng bộ không hợp lệ." });
      }
      const key = toRedisKey(code);
      const data = await redisCommand(config, ["GET", key]);
      if (!data.result) {
        return res.status(200).json({ configured: true, exists: false, state: null });
      }
      const parsed = JSON.parse(data.result);
      return res.status(200).json({ configured: true, exists: true, state: parsed });
    }

    if (req.method === "POST") {
      const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body || {};
      const code = normalizeCode(body.code || "");
      if (!code) {
        return res.status(400).json({ configured: true, error: "Mã đồng bộ không hợp lệ." });
      }
      if (!body.state || typeof body.state !== "object") {
        return res.status(400).json({ configured: true, error: "Thiếu dữ liệu cần lưu." });
      }
      const serialized = JSON.stringify(body.state);
      if (Buffer.byteLength(serialized, "utf8") > MAX_PAYLOAD_BYTES) {
        return res.status(413).json({ configured: true, error: "Dữ liệu vượt quá giới hạn 64KB." });
      }
      const key = toRedisKey(code);
      await redisCommand(config, ["SET", key, serialized, "EX", String(TTL_SECONDS)]);
      return res.status(200).json({ configured: true, ok: true, saved_at: Date.now() });
    }

    return res.status(405).json({ error: "Method not allowed" });
  } catch (err) {
    return res.status(500).json({ configured: true, error: err?.message || "Lỗi đồng bộ dữ liệu." });
  }
}
