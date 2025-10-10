"use client"

import { useState, useEffect, useRef } from "react"
import { io, type Socket } from "socket.io-client"
import { Send, User } from "lucide-react"

let socket: Socket

export default function ChatPage() {
  const USER_ID = "2d8c8ce2-81b3-4ab6-835a-a31ec4dd33c2" // sender
  const RECIPIENT_ID = "7dc11b02-dc41-4d9e-be23-0401348678ec" // receiver

  const [chatMessage, setChatMessage] = useState("")
  const [chatLog, setChatLog] = useState<
    { senderId: string; content: string; read: boolean; timestamp?: string }[]
  >([])
  const [loading, setLoading] = useState(true)
  const chatInputRef = useRef<HTMLInputElement>(null)
  const chatEndRef = useRef<HTMLDivElement>(null)

  // ----------------------------
  // Fetch chat history from backend
  // ----------------------------
  useEffect(() => {
    const fetchMessages = async () => {
      setLoading(true)
      try {
        const url = `http://localhost:5000/chat/history/${USER_ID}/${RECIPIENT_ID}`
        console.log("Fetching messages from:", url)

        const res = await fetch(url)
        if (!res.ok) throw new Error(`HTTP error ${res.status}`)

        const raw = await res.json()
        const data = Array.isArray(raw) ? raw : Array.isArray(raw.data) ? raw.data : []

        if (!data.length) {
          console.log("ℹ️ No previous messages found.")
          setChatLog([])
          return
        }

        const formatted = data.map((msg: any) => ({
          senderId: msg.senderId,
          content: msg.message || msg.content || "",
          read: msg.senderId === USER_ID,
          timestamp: new Date(msg.createdAt || Date.now()).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
        }))

        setChatLog(formatted)
        console.log("✅ Loaded chat history:", formatted)
      } catch (err) {
        console.error("❌ Error loading messages:", err)
        setChatLog([]) // avoid crash
      } finally {
        setLoading(false)
      }
    }

    fetchMessages()
  }, [])

  // ----------------------------
  // Setup socket connection
  // ----------------------------
  useEffect(() => {
    socket = io("http://localhost:5000", {
      query: { userId: USER_ID },
    })

    socket.on("connect", () => console.log("✅ Connected:", socket.id))
    socket.on("disconnect", () => console.log("⚠️ Disconnected"))

    socket.on("receive_message", (msg: any) => {
      const normalizedMessage = {
        senderId: msg.senderId,
        content: msg.content || msg.message || "",
        read: false,
        timestamp:
          msg.timestamp ||
          new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      }
      setChatLog((prev) => [...prev, normalizedMessage])
    })

    return () => {
      socket.disconnect()
    }
  }, [])

  // ----------------------------
  // Send message
  // ----------------------------
  const sendMessage = () => {
    if (!chatMessage.trim()) return

    const messageData = {
      senderId: USER_ID,
      reciverId: RECIPIENT_ID, // backend field name
      message: chatMessage,
    }

    try {
      socket.emit("send_message", messageData)
    } catch (err) {
      console.error("❌ Failed to emit message:", err)
    }

    // Optimistic UI update
    setChatLog((prev) => [
      ...prev,
      {
        senderId: USER_ID,
        content: chatMessage,
        read: true,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      },
    ])

    setChatMessage("")
    chatInputRef.current?.focus()
  }

  // ----------------------------
  // Auto-scroll to bottom
  // ----------------------------
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [chatLog])

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-blue-200 via-purple-200 to-pink-200">
      <div className="w-full max-w-2xl h-[90vh] flex flex-col bg-white/90 backdrop-blur-sm rounded-3xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="bg-white/80 backdrop-blur-md border-b border-gray-200/50 px-6 py-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-400 to-pink-400 flex items-center justify-center">
            <User className="w-5 h-5 text-white" />
          </div>
          <div>
            <h2 className="font-semibold text-gray-800">Creative Director</h2>
            <p className="text-xs text-muted-foreground">Online</p>
          </div>
        </div>

        {/* Chat messages */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {loading ? (
            <p className="text-center text-gray-500">Loading messages...</p>
          ) : chatLog.length === 0 ? (
            <p className="text-center text-gray-400">No messages yet.</p>
          ) : (
            chatLog.map((msg, idx) => (
              <div
                key={idx}
                className={`flex ${msg.senderId === USER_ID ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[75%] rounded-2xl px-4 py-3 ${
                    msg.senderId === USER_ID
                      ? "bg-gradient-to-br from-purple-500 to-purple-600 text-white rounded-br-md"
                      : "bg-gray-100 text-gray-800 rounded-bl-md"
                  }`}
                >
                  <p className="text-sm break-words">{msg.content}</p>
                  <span
                    className={`text-xs ${
                      msg.senderId === USER_ID ? "text-purple-200" : "text-gray-500"
                    }`}
                  >
                    {msg.timestamp}
                  </span>
                </div>
              </div>
            ))
          )}
          <div ref={chatEndRef} />
        </div>

        {/* Input */}
        <div className="bg-white/80 backdrop-blur-md border-t border-gray-200/50 p-4">
          <div className="flex items-center gap-3">
            <input
              ref={chatInputRef}
              type="text"
              placeholder="Enter Message"
              value={chatMessage}
              onChange={(e) => setChatMessage(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault()
                  sendMessage()
                }
              }}
              className="flex-1 bg-gray-100 border-0 text-black rounded-full px-5 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400"
            />
            <button
              onClick={sendMessage}
              disabled={!chatMessage.trim()}
              className="bg-gradient-to-br from-purple-500 to-purple-600 text-white p-3 rounded-full hover:from-purple-600 hover:to-purple-700 transition-all"
            >
              <Send className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
