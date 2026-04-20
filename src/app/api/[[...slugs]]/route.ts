import { redis } from "@/lib/redis";
import { Elysia } from "elysia";
import { nanoid } from "nanoid";
const ROOM_TTL_SECONDS = 60 * 10

const rooms = new Elysia({ prefix: "/room" }).post("/create", async ({ request }) => {
  const ip = request.headers.get("x-forwarded-for") ?? "unknown";

  const lockKey = `lock:create:${ip}`;
  const isLocked = await redis.get(lockKey);

  if (isLocked) {
    return { error: "Too many requests" };
  }

  await redis.set(lockKey, "1", { ex: 2 });
  const roomid = nanoid();

  await redis.hset(`meta:${roomid}`, {
    connected: [],
    createdAt: Date.now(),
  });

  await redis.expire(`meta:${roomid}`, ROOM_TTL_SECONDS);

  return { roomid };
});
const app = new Elysia({ prefix: "/api" }).use(rooms)

export type App = typeof app
export const GET = app.fetch;
export const POST = app.fetch; 
