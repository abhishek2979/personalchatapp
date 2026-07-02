import { useEffect, useState, useCallback } from "react";
import { motion } from "framer-motion";
import { Copy, LogOut, Check, Sun, Moon } from "lucide-react";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import { useTheme } from "../context/ThemeContext";
import AddFriend from "../components/AddFriend";
import FriendRequests from "../components/FriendRequests";
import FriendList from "../components/FriendList";
import ChatWindow from "../components/ChatWindow";

export default function Dashboard() {
  const { user, logout } = useAuth();
  const { socket } = useSocket();
  const { dark, toggle } = useTheme();
  const [friends, setFriends] = useState([]);
  const [incoming, setIncoming] = useState([]);
  const [outgoing, setOutgoing] = useState([]);
  const [activeFriend, setActiveFriend] = useState(null);
  const [copied, setCopied] = useState(false);

  const loadFriends = useCallback(() => {
    api.get("/friends").then((res) => setFriends(res.data.friends));
  }, []);

  const loadRequests = useCallback(() => {
    api.get("/friends/requests").then((res) => {
      setIncoming(res.data.incoming);
      setOutgoing(res.data.outgoing);
    });
  }, []);

  useEffect(() => {
    loadFriends();
    loadRequests();
  }, [loadFriends, loadRequests]);

  useEffect(() => {
    if (!socket) return;
    socket.on("friend_request_received", loadRequests);
    socket.on("friend_request_accepted", loadFriends);
    socket.on("presence_update", loadFriends);
    socket.on("friend_removed", () => {
      loadFriends();
      setActiveFriend((current) => (current ? null : current));
    });
    return () => {
      socket.off("friend_request_received", loadRequests);
      socket.off("friend_request_accepted", loadFriends);
      socket.off("presence_update", loadFriends);
      socket.off("friend_removed");
    };
  }, [socket, loadFriends, loadRequests]);

  function copyFriendId() {
    navigator.clipboard.writeText(user.friendId);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  function handleUnfriend(friend) {
    setFriends((prev) => prev.filter((f) => f.friendId !== friend.friendId));
    if (activeFriend?.friendId === friend.friendId) setActiveFriend(null);
  }

  return (
    <div className="h-screen flex bg-paper dark:bg-zinc-950">
      <aside className="w-80 flex flex-col border-r border-zinc-100 dark:border-zinc-800 bg-white dark:bg-zinc-900">
        <div className="p-4 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <motion.div
              whileHover={{ scale: 1.1 }}
              className="w-9 h-9 rounded-full flex items-center justify-center text-white text-sm font-medium shadow-lg"
              style={{ backgroundColor: user.avatarColor }}
            >
              {user.username[0].toUpperCase()}
            </motion.div>
            <div>
              <p className="text-sm font-medium text-ink dark:text-white">{user.username}</p>
              <button
                onClick={copyFriendId}
                className="flex items-center gap-1 text-xs text-zinc-400 hover:text-ink dark:hover:text-white"
              >
                {user.friendId} {copied ? <Check size={12} /> : <Copy size={12} />}
              </button>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={toggle}
              className="text-zinc-400 hover:text-ink dark:hover:text-white p-1.5"
            >
              {dark ? <Sun size={16} /> : <Moon size={16} />}
            </button>
            <button onClick={logout} className="text-zinc-400 hover:text-red-500 p-1.5">
              <LogOut size={18} />
            </button>
          </div>
        </div>

        <AddFriend onRequestSent={loadRequests} />
        <FriendRequests
          incoming={incoming}
          outgoing={outgoing}
          onChange={() => {
            loadRequests();
            loadFriends();
          }}
        />
        <FriendList
          friends={friends}
          activeFriendId={activeFriend?.friendId}
          onSelect={setActiveFriend}
        />
      </aside>

      <main className="flex-1 flex bg-white dark:bg-zinc-900">
        <ChatWindow friend={activeFriend} onUnfriend={handleUnfriend} />
      </main>
    </div>
  );
}
