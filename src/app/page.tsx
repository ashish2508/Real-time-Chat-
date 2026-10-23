"use client";
import { useUsername } from "@/hooks/use-username";
import { useMutation } from "@tanstack/react-query";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { client } from "../lib/client";

export default function Page() {
  return (
    <Suspense>
      <Lobby />
    </Suspense>
  )
}

function Lobby() {
  const { username } = useUsername()
  const router = useRouter();

  const searchParams = useSearchParams();
  const wasRoomDestroyed = searchParams.get("room_destroyed") === "true";
  const error = searchParams.get("error")

  const { mutate: createRoom, isPending, isError } = useMutation({
    mutationFn: async () => {
      const res = await client.room.create.post();

      if (res.status === 200) {
        router.push(`/room/${res.data?.roomId}`);
        return;
      }

      throw new Error("The room service is temporarily unavailable");
    },
  });

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4 ">
      <div className="w-full max-w-md space-y-8">
        {wasRoomDestroyed && (
          <div className="bg-red-950/60 border border-red-900 p-4 rounded-md text-center">
            <p className="text-red-500 text-sm font-bold">ROOM DESTROYED.</p>
            <p className="text-zinc-500 text-xs mt-1">All messages has been perma deleted.</p>
          </div>
        )}
        {error === "room_not_found" && (
          <div className="bg-red-950/60 border border-red-900 p-4 rounded-md text-center">
            <p className="text-red-500 text-sm font-bold">ROOM NOT FOUND.</p>
            <p className="text-zinc-500 text-xs mt-1">The room you are looking for does not exist.</p>
          </div>
        )}
        {error === "room_full" && (
          <div className="bg-red-950/60 border border-red-900 p-4 rounded-md text-center">
            <p className="text-red-500 text-sm font-bold">ROOM FULL.</p>
            <p className="text-zinc-500 text-xs mt-1">Room Already At Maximum Capacity.</p>
          </div>
        )}
        <div className="text-center space-y-2 ">
          <h1 className="font-extrabold text-2xl tracking-tight text-emerald-500">{"(: NO zucky :]"}</h1>
          <p className="text-zinc-500 text-sm"> A non-decrypted, non-everlasting chat room</p>
        </div>
        <div className="border border-zinc-800 bg-zinc-900/50 p-6 backdrop-blur-md">
          <div className="space-y-5">
            {isError && (
              <p className="text-center text-sm text-red-500">
                Room service is unavailable. Check the Redis connection.
              </p>
            )}
            <div className="space-y-2">
              <label className="flex items-center text-zinc-500"> Your UserName
              </label>
              <div className="flex items-center gap-3">
                <div className="flex-1 bg-zinc-950 border border-zinc-800 rounded-md p-3 text-sm text-zinc-400 font-mono">{
                  username}
                </div>
              </div>
            </div>
            <button
              onClick={() => createRoom()}
              disabled={isPending}
              className="w-full bg-zinc-100 text-black p-3 text-sm font-bold hover:bg-zinc-50 transition-colors mt-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isPending ? "Creating..." : "CREATE SECURE ROOM"}
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
