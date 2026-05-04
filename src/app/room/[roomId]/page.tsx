"use client"
import { useUsername } from '@/hooks/use-username';
import { client } from '@/lib/client';
import { useRealtime } from '@/lib/realtime-client';
import { useMutation, useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

const formatTimeLeft = (seconds: number) => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
}

const Page = () => {
  const params = useParams()
  const roomId = params.roomId as string;
  const router = useRouter()
  if (!roomId) throw new Error("Missing roomId");

  const { username } = useUsername()

  const [input, setInput] = useState("");
  const inputRef = useRef<HTMLInputElement | null>(null)

  const [copyStatus, setCopyStatus] = useState("Copy");
  const { data: ttlData } = useQuery({
    queryKey: ["ttl", roomId],
    queryFn: async () => {
      const res = await client.room.ttl.get({ query: { roomId } })
      return res.data
    },
  })
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  useEffect(() => {
    if (ttlData?.ttl !== undefined) {
      setTimeLeft(ttlData.ttl)
    }
  }, [ttlData])

  useEffect(() => {
    if (timeLeft === null) return

    if (timeLeft <= 0) {
      router.push("/?room_destroyed=true")
      return
    }

    const interval = setInterval(() => {
      setTimeLeft(prev => (prev !== null ? prev - 1 : null))
    }, 1000)

    return () => clearInterval(interval)
  }, [timeLeft, router])
  

  const { data: messages, refetch } = useQuery({
    queryKey: ["messages", roomId],
    queryFn: async () => {
      const res = await client.messages.get({
        query: { roomId }
      })
      return res.data
    },
  })
  const { mutate: sendMessage, isPending } = useMutation({
    mutationFn: async ({ text }: { text: string }) => {
      await client.messages.post({
        sender: username, text
      }, { query: { roomId } })
      setInput("")
    },
  })

  useRealtime({
    channels: [roomId],
    events: ["chat.message", "chat.destroy"],
    onData: ({ event }) => {
      if (event === "chat.message") {
        refetch()
      }
      if (event === "chat.destroy") {
        alert("This room has been destroyed.")
        router.push("/?room_destroyed=true")
      }
    }
  })

  const {mutate: deleteRoom} = useMutation({
    mutationFn: async () => {
       await client.room.delete(null,{query:{roomId}})
  } })
  const copyLink = () => {
    const url = window.location.href;
    navigator.clipboard.writeText(url)
    setCopyStatus("Copied!")
    setTimeout(() => setCopyStatus("Copy"), 2000);
  }

  return (
    <main className="flex flex-col h-screen max-h-screen overflow-hidden">
      <header className="border-b border-zinc-800 p-4 flex items-center justify-between bg-zinc-900/30">
        <div className="flex items-center gap-4">
          <div className="flex flex-col">
            <span className="text-xs text-zinc-500 uppercase">Room ID</span>
            <div className="flex items-center gap-2">
              <span className="font-bold text-green-500 truncate">{roomId.slice(0, 10) + "..."}</span>
              <button
                onClick={copyLink}
                className="text-[10px] bg-zinc-800 hover:bg-zinc-700 px-2 py-0.5 rounded text-zinc-400 hover:text-zinc-200 transition-colors"
              >
                {copyStatus}
              </button>
            </div>
          </div>
          <div className="h-8 w-px bg-zinc-800" />
          <div className="flex flex-col">
            <span className="text-xs text-slate-300 uppercase">
              Self-Destruct
            </span>
            <span className={`text-sm font-bold flex items-center gap-2 ${timeLeft !== null && timeLeft < 60 ?
              "text-red-500" : "text-emerald-500"}`}>
              {timeLeft !== null ? formatTimeLeft(timeLeft) : "--:--"}
            </span>
          </div>
        </div>
        <button 
        onClick={()=>deleteRoom()}
        className="text-xs bg-zinc-800 hover:bg-red-600 px-3 py-1.5 rounded text-zinc-400 hover:text-white font-bold transition-all group flex items-center gap-2 disabled:opacity-50">
          <span className="gorup-hover:animate-pulse">
            🪦
          </span>
          Delete Room
        </button>
      </header>
      {/* messages part */}
      <div className="flex-1 overflow-auto p-4 space-y-4 scrollbar-thin">
        {messages?.messages.length === 0 && (
          <div className="flex items-center justify-center h-full">
            <p className="text-zinc-500 text-5xl text-shadow-lg/30 text-shadow-emerald-500/70  font-mono">Keep Going</p>
          </div>
        )}
        {messages?.messages.map((msg) => (
          <div className="flex flex-col items-start" key={msg.id}>
            <div className="max-w-[80%] group">
              <div className="flex items-baseline gap-4 mb-1">
                <span className={`text-xs font-bold ${msg.sender === username ? 'text-emerald-500' : 'text-cyan-700'}`}>
                  {msg.sender === username ? "~> YOU" : msg.sender}
                </span>

                <span className="text-[10px] text-zinc-600">{format(msg.timestamp, "HH:mm")}</span>
              </div>
              <p className="text-sm text-zinc-300 leading-relaxed break-all">{msg.text}</p>
            </div>
          </div>
        ))}
      </div>
      <div className="p-4 border-t border-zinc-800 bg-zinc-900/30">
        <div className="flex gap-4">
          <div className="flex-1 relative group">
            <span className="absolute left-2 top-1/2 transform -translate-y-1/2 text-emerald-500 font-black animate-pulse">{"-}"}</span>
            <input type="text" autoFocus placeholder="Type your message..."
              value={input} onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                //send message
                if (e.key === "Enter" && input.trim()) {
                  sendMessage({ text: input })
                  inputRef.current?.focus();
                }
              }}
              className={`w-full bg-black text-zinc-100 placeholder:text-zinc-700 
              placeholder:p-6 border border-zinc-800 
              focus:outline-none py-4 
              transition-colors pl-8 focus:border-zinc-700
              pr-8 text-sm`} />
          </div>
          <button
            onClick={() => {
              sendMessage({ text: input })
              inputRef.current?.focus()
            }}
            disabled={!input.trim() || isPending}
            className="bg-stone-700/20 hover:bg-stone-900/60 text-emerald-700 border border-zinc-400 hover:text-slate-400/50 px-6 text-sm font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor pointer">SEND</button>
        </div>
      </div>
    </main>
  )
}
export default Page
