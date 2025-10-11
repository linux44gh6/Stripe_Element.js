"use client"

import { useState, useEffect, useRef, ChangeEvent } from "react"
import { io, type Socket } from "socket.io-client"
import { Send, User, Paperclip } from "lucide-react"

let socket: Socket

export default function ChatPage() {
  const USER_ID = "c744637a-b793-4764-b5ef-ae2a3957c57f" // sender
  const RECIPIENT_ID = "e8e914af-1436-4d2a-8fb8-993466c2b835" // receiver

  const [chatMessage, setChatMessage] = useState("")
  const [chatLog, setChatLog] = useState<
    { senderId: string; content?: string; file?: string; read: boolean; timestamp: string }[]
  >([])
  const [loading, setLoading] = useState(true)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)

  const chatInputRef = useRef<HTMLInputElement>(null)
  const chatEndRef = useRef<HTMLDivElement>(null)

  // Format timestamp
  const formatTime = (dateInput: string | number | Date) => {
    return new Date(dateInput).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
  }

  // ----------------------------
  // Fetch chat history
  // ----------------------------
  useEffect(() => {
    const fetchMessages = async () => {
      setLoading(true)
      try {
        const res = await fetch(`http://localhost:5000/chat/history/${USER_ID}/${RECIPIENT_ID}`)
        if (!res.ok) throw new Error(`HTTP error ${res.status}`)
        const data = await res.json()

        const messagesArray = Array.isArray(data) ? data : data?.data || []

        const formatted = messagesArray.map((msg: any) => ({
          senderId: msg.senderId,
          content: msg.message,
          file: msg.file,
          read: msg.senderId === USER_ID,
          timestamp: formatTime(msg.createdAt || Date.now()),
        }))
        setChatLog(formatted)
      } catch (err) {
        console.error("❌ Error loading messages:", err)
        setChatLog([])
      } finally {
        setLoading(false)
      }
    }

    fetchMessages()
  }, [])

  // ----------------------------
  // Setup Socket.IO for real-time messages
  // ----------------------------
  useEffect(() => {
    socket = io("http://localhost:5000", { query: { userId: USER_ID } })

    socket.on("connect", () => console.log("✅ Connected:", socket.id))
    socket.on("disconnect", () => console.log("⚠️ Disconnected"))

    socket.on("receive_message", (msg: any) => {
      setChatLog((prev) => [
        ...prev,
        {
          senderId: msg.senderId,
          content: msg.message || msg.content,
          file: msg.file,
          read: msg.senderId === USER_ID,
          timestamp: formatTime(msg.createdAt || Date.now()),
        },
      ])
    })

    return () => {
      socket.disconnect()
    }
  }, [])

  // ----------------------------
  // Upload file to backend via Multer
  // ----------------------------
  const uploadFile = async (file: File): Promise<string | undefined> => {
    if (!file) return undefined
    const formData = new FormData()
    formData.append("file", file)

    try {
      const res = await fetch("http://localhost:5000/chat/upload", { method: "POST", body: formData })
      const data = await res.json()
      return data.url || data.data?.url // Adjust based on your backend response
    } catch (err) {
      console.error("❌ File upload failed:", err)
      return undefined
    }
  }

  // ----------------------------
  // Send message
  // ----------------------------
  const sendMessage = async () => {
    if (!chatMessage.trim() && !selectedFile) return

    let fileUrl: string | undefined
    if (selectedFile) {
      fileUrl = await uploadFile(selectedFile)
      if (!fileUrl) return // stop if file upload fails
    }

    const messageData = {
      senderId: USER_ID,
      reciverId: RECIPIENT_ID,
      message: chatMessage || undefined,
      file: fileUrl,
    }

    socket.emit("send_message", messageData)

    setChatMessage("")
    setSelectedFile(null)
    chatInputRef.current?.focus()
  }

  // ----------------------------
  // Auto-scroll to bottom
  // ----------------------------
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [chatLog])

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-blue-200 via-purple-200 to-pink-200 w-full">
      <div className="w-full h-[90vh] flex flex-col bg-white/90 backdrop-blur-sm rounded-3xl shadow-2xl overflow-hidden">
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
              <div key={idx} className={`flex ${msg.senderId === USER_ID ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[75%] rounded-2xl px-4 py-3 ${
                  msg.senderId === USER_ID
                    ? "bg-gradient-to-br from-purple-500 to-purple-600 text-white rounded-br-md"
                    : "bg-gray-100 text-gray-800 rounded-bl-md"
                }`}>
                  {msg.content && <p className="text-sm break-words">{msg.content}</p>}
                  {msg.file && (
                    <img src={msg.file} alt="file" className="mt-2 max-h-60 rounded-lg object-cover" />
                  )}
                  <span className={`text-xs ${msg.senderId === USER_ID ? "text-purple-200" : "text-gray-500"}`}>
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
            <label className="p-2 cursor-pointer">
              <Paperclip className="w-5 h-5 text-gray-500" />
              <input
                type="file"
                className="hidden"
                accept="image/*"
                onChange={(e: ChangeEvent<HTMLInputElement>) =>
                  setSelectedFile(e.target.files?.[0] || null)
                }
              />
            </label>
            <input
              ref={chatInputRef}
              type="text"
              placeholder="Enter Message"
              value={chatMessage}
              onChange={(e) => setChatMessage(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); sendMessage() } }}
              className="flex-1 bg-gray-100 border-0 text-black rounded-full px-5 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400"
            />
            <button
              onClick={sendMessage}
              disabled={!chatMessage.trim() && !selectedFile}
              className="bg-gradient-to-br from-purple-500 to-purple-600 text-white p-3 rounded-full hover:from-purple-600 hover:to-purple-700 transition-all"
            >
              <Send className="w-5 h-5" />
            </button>
          </div>
          {selectedFile && (
            <div className="mt-2">
              <p className="text-sm text-gray-500">Selected file: {selectedFile.name}</p>
              <img src={URL.createObjectURL(selectedFile)} alt="preview" className="mt-1 max-h-32 rounded-lg object-cover" />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
