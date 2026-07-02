import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Send, MessageCircle, Search, Check, CheckCheck, Smile, UserMinus } from "lucide-react";
import api from "../api/axios";
import { useSocket } from "../context/SocketContext";
import { useAuth } from "../context/AuthContext";
import { playNotificationSound } from "../utils/sound";

const REACTION_EMOJIS = ["❤️", "😂", "😮", "😢", "👍", "🔥"];

export default function ChatWindow({ friend, onUnfriend }) {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [friendTyping, setFriendTyping] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [pickerFor, setPickerFor] = useState(null);
  const [friendRead, setFriendRead] = useState(false);
  const bottomRef = useRef(null);
  const typingTimeout = useRef(null);

  useEffect(() => {
    if (!friend) return;
    setMessages([]);
    setQuery("");
    setSearchOpen(false);
    api.get(`/messages/${friend.friendId}`).then((res) => setMessages(res.data.messages));
    socket?.emit("mark_read", { friendId: friend.friendId });
  }, [friend, socket]);

  useEffect(() => {
    if (!searchOpen) bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, friendTyping, searchOpen]);

  useEffect(() => {
    if (!socket) return;

    function handleReceive(msg) {
      if (msg.sender === friend?._id || msg.receiver === friend?._id) {
        setMessages((prev) => [...prev, msg]);
        if (msg.sender === friend?._id) {
          playNotificationSound();
          socket.emit("mark_read", { friendId: friend.friendId });
        }
      }
    }

    function handleTyping({ from }) {
      if (from === friend?._id) {
        setFriendTyping(true);
        clearTimeout(typingTimeout.current);
        typingTimeout.current = setTimeout(() => setFriendTyping(false), 2000);
      }
    }

    function handleRead({ by }) {
      if (by === friend?._id) setFriendRead(true);
    }

    function handleReaction({ messageId, reactions }) {
      setMessages((prev) => prev.map((m) => (m._id === messageId ? { ...m, reactions } : m)));
    }

    socket.on("receive_message", handleReceive);
    socket.on("typing", handleTyping);
    socket.on("messages_read", handleRead);
    socket.on("reaction_updated", handleReaction);
    return () => {
      socket.off("receive_message", handleReceive);
      socket.off("typing", handleTyping);
      socket.off("messages_read", handleRead);
      socket.off("reaction_updated", handleReaction);
    };
  }, [socket, friend]);

  function handleChange(e) {
    setText(e.target.value);
    socket?.emit("typing", { toFriendId: friend.friendId });
  }

  function handleSend(e) {
    e.preventDefault();
    if (!text.trim() || !socket) return;
    setFriendRead(false);

    socket.emit("send_message", { toFriendId: friend.friendId, text }, (res) => {
      if (res?.message) setMessages((prev) => [...prev, res.message]);
    });
    setText("");
  }

  function react(messageId, emoji) {
    socket?.emit("react_message", { messageId, emoji });
    setPickerFor(null);
  }

  function unfriend() {
    if (!confirm(`Remove ${friend.username} as a friend?`)) return;
    api.delete(`/friends/${friend.friendId}`).then(() => onUnfriend?.(friend));
  }

  const visibleMessages = useMemo(() => {
    if (!query.trim()) return messages;
    return messages.filter((m) => m.text.toLowerCase().includes(query.toLowerCase()));
  }, [messages, query]);

  if (!friend) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-zinc-300 dark:text-zinc-600">
        <motion.div
          animate={{ y: [0, -10, 0] }}
          transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
        >
          <MessageCircle size={48} />
        </motion.div>
        <p className="mt-2 text-sm">Pick a friend to start chatting</p>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col">
      <div className="px-5 py-3 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <motion.div
            whileHover={{ scale: 1.1, rotate: 5 }}
            className="w-9 h-9 rounded-full flex items-center justify-center text-white text-sm font-medium shadow-lg"
            style={{ backgroundColor: friend.avatarColor }}
          >
            {friend.username[0].toUpperCase()}
          </motion.div>
          <div>
            <p className="text-sm font-medium text-ink dark:text-white">{friend.username}</p>
            <AnimatePresence mode="wait">
              <motion.p
                key={friendTyping ? "typing" : "id"}
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 4 }}
                className="text-xs text-zinc-400"
              >
                {friendTyping ? "typing..." : friend.friendId}
              </motion.p>
            </AnimatePresence>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={() => setSearchOpen((s) => !s)}
            className="p-2 text-zinc-400 hover:text-ink dark:hover:text-white rounded-lg"
          >
            <Search size={16} />
          </button>
          <button
            onClick={unfriend}
            className="p-2 text-zinc-400 hover:text-red-500 rounded-lg"
            title="Remove friend"
          >
            <UserMinus size={16} />
          </button>
        </div>
      </div>

      <AnimatePresence>
        {searchOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-b border-zinc-100 dark:border-zinc-800"
          >
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search this conversation"
              className="w-full px-5 py-2 text-sm bg-zinc-50 dark:bg-zinc-800 dark:text-white focus:outline-none"
            />
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex-1 overflow-y-auto scrollbar-thin px-5 py-4 space-y-1">
        <AnimatePresence initial={false}>
          {visibleMessages.map((m) => {
            const mine = m.sender === user.id;
            return (
              <motion.div
                key={m._id}
                layout
                initial={{ opacity: 0, y: 12, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ type: "spring", stiffness: 300, damping: 25 }}
                className={`flex ${mine ? "justify-end" : "justify-start"} group relative`}
                onMouseEnter={() => {}}
              >
                <div className="relative max-w-xs">
                  <div
                    onDoubleClick={() => setPickerFor(pickerFor === m._id ? null : m._id)}
                    className={`px-3 py-2 rounded-2xl text-sm shadow-sm ${
                      mine
                        ? "bg-gradient-to-br from-indigo-500 to-purple-500 text-white rounded-br-sm"
                        : "bg-zinc-100 dark:bg-zinc-800 text-ink dark:text-white rounded-bl-sm"
                    }`}
                  >
                    {m.text}
                  </div>

                  {m.reactions?.length > 0 && (
                    <div
                      className={`absolute -bottom-3 ${
                        mine ? "right-1" : "left-1"
                      } bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-full px-1.5 py-0.5 text-xs shadow`}
                    >
                      {[...new Set(m.reactions.map((r) => r.emoji))].join(" ")}
                    </div>
                  )}

                  <button
                    onClick={() => setPickerFor(pickerFor === m._id ? null : m._id)}
                    className={`absolute top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition ${
                      mine ? "-left-7" : "-right-7"
                    } text-zinc-300 hover:text-zinc-500`}
                  >
                    <Smile size={16} />
                  </button>

                  <AnimatePresence>
                    {pickerFor === m._id && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.8, y: 5 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.8 }}
                        className={`absolute -top-10 ${
                          mine ? "right-0" : "left-0"
                        } bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-full px-2 py-1 flex gap-1 shadow-lg z-10`}
                      >
                        {REACTION_EMOJIS.map((e) => (
                          <button
                            key={e}
                            onClick={() => react(m._id, e)}
                            className="hover:scale-125 transition text-sm"
                          >
                            {e}
                          </button>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {mine && (
                    <div className="flex justify-end mt-0.5 pr-1">
                      {m.read || friendRead ? (
                        <CheckCheck size={12} className="text-indigo-400" />
                      ) : (
                        <Check size={12} className="text-zinc-300" />
                      )}
                    </div>
                  )}
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
        <div ref={bottomRef} />
      </div>

      <form onSubmit={handleSend} className="p-4 border-t border-zinc-100 dark:border-zinc-800 flex gap-2">
        <input
          type="text"
          value={text}
          onChange={handleChange}
          placeholder="Type a message"
          className="flex-1 rounded-full border border-zinc-200 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400/40"
        />
        <motion.button
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.9 }}
          type="submit"
          className="bg-gradient-to-br from-indigo-500 to-purple-500 text-white rounded-full p-2.5 shadow-lg shadow-indigo-500/30"
        >
          <Send size={16} />
        </motion.button>
      </form>
    </div>
  );
}
