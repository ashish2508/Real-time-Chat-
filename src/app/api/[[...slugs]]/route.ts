import { Message, realtime } from "@/lib/realtime";
import { redis } from "@/lib/redis";
import { Elysia } from "elysia";
import { nanoid } from "nanoid";
import z from "zod";
import { authMiddleware } from "./auth";
const ROOM_TTL_SECONDS = 60 * 10

const rooms = new Elysia({ prefix: "/room" })
  .post("/create", async () => {
    const roomId = nanoid()

    await redis.hset(`meta:${roomId}`, {
      connected: [],
      createdAt: Date.now(),
    })

    await redis.expire(`meta:${roomId}`, ROOM_TTL_SECONDS)

    return { roomId }
  })
  .use(authMiddleware)
  .get(
    "/ttl",
    async ({ auth }) => {
      const ttl = await redis.ttl(`meta:${auth.roomId}`)
      return { ttl: ttl > 0 ? ttl : 0 }
    },
    { query: z.object({ roomId: z.string() }) }
  )
  .delete(
    "/",
    async ({ auth }) => {
      const roomId = auth.roomId
      if (!roomId) throw new Error("Missing roomId")

      await realtime
        .channel(roomId)
        .emit("chat.destroy", { isDestroyed: true })

      await redis.del(
        roomId,
        `meta:${roomId}`,
        `messages:${roomId}`
      )

      return { success: true }
    },
    {
      query: z.object({ roomId: z.string() })
    }
  )

const messages = new Elysia({ prefix: "/messages" })
  .use(authMiddleware)

  .post("/", async ({ auth, body }) => {
    const { sender, text } = body
    const { roomId } = auth
    const roomExists = await redis.exists(`meta:${roomId}`)
    if (!roomExists) {
      throw new Error("Room not found");
    }

    const message: Message = {
      id: nanoid(),
      sender,
      text,
      timestamp: Date.now(),
      roomId,
    }
    await redis.rpush(`messages:${roomId}`, { ...message, token: auth.token })
    await realtime.channel(roomId).emit("chat.message", message)

    const remaining = await redis.ttl(`meta:${roomId}`)

    await Promise.all([
      redis.expire(`messages:${roomId}`, remaining),
      redis.expire(`history:${roomId}`, remaining),
      redis.expire(roomId, remaining),
    ])

  },
    {
      query: z.object({ roomId: z.string() }),
      body: z.object({
        sender: z.string().max(50),
        text: z.string().max(1000),
      })
    }
  )
  .get(
    "/",
    async ({ auth }) => {
      const messages = await redis.lrange<Message>(`messages:${auth.roomId}`, 0, -1)

      return {
        messages: messages.map((m) => ({
          ...m,
          token: m.token === auth.token ? auth.token : undefined,
        })),
      }
    },
    { query: z.object({ roomId: z.string() }) }
  )


const app = new Elysia({ prefix: "/api" })
  .onError(({ error, set }) => {
    if (error instanceof TypeError && error.message === "fetch failed") {
      console.error("API request failed", error)
      set.status = 503
      return { error: "The room service is temporarily unavailable" }
    }
  })
  .use(rooms)
  .use(messages)

export const GET = app.fetch;
export const POST = app.fetch;
export const DELETE = app.fetch;

export type App = typeof app
