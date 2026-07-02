import { useState } from "react";
import { Search, UserPlus } from "lucide-react";
import api from "../api/axios";

export default function AddFriend({ onRequestSent }) {
  const [friendId, setFriendId] = useState("");
  const [found, setFound] = useState(null);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSearch(e) {
    e.preventDefault();
    if (!friendId.trim()) return;
    setStatus("");
    setFound(null);
    setBusy(true);
    try {
      const res = await api.get(`/friends/lookup/${friendId.trim()}`);
      setFound(res.data.user);
    } catch (err) {
      setStatus(err.response?.data?.message || "User not found");
    } finally {
      setBusy(false);
    }
  }

  async function sendRequest() {
    setBusy(true);
    try {
      await api.post("/friends/request", { friendId: found.friendId });
      setStatus("Friend request sent");
      setFound(null);
      setFriendId("");
      onRequestSent?.();
    } catch (err) {
      setStatus(err.response?.data?.message || "Could not send request");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="p-4 border-b border-zinc-100 dark:border-zinc-800">
      <form onSubmit={handleSearch} className="flex gap-2">
        <input
          type="text"
          value={friendId}
          onChange={(e) => setFriendId(e.target.value.toUpperCase())}
          placeholder="Enter friend ID e.g. AB3K9F2Q"
          className="flex-1 rounded-lg border border-zinc-200 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400/40"
        />
        <button
          type="submit"
          disabled={busy}
          className="bg-gradient-to-br from-indigo-500 to-purple-500 text-white rounded-lg px-3 disabled:opacity-50 shadow-md shadow-indigo-500/20"
        >
          <Search size={16} />
        </button>
      </form>

      {found && (
        <div className="mt-3 flex items-center justify-between bg-zinc-50 dark:bg-zinc-800 rounded-lg p-3">
          <div className="flex items-center gap-2">
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-medium"
              style={{ backgroundColor: found.avatarColor }}
            >
              {found.username[0].toUpperCase()}
            </div>
            <div>
              <p className="text-sm font-medium text-ink dark:text-white">{found.username}</p>
              <p className="text-xs text-zinc-400">{found.friendId}</p>
            </div>
          </div>
          <button
            onClick={sendRequest}
            disabled={busy}
            className="flex items-center gap-1 text-xs bg-gradient-to-br from-indigo-500 to-purple-500 text-white rounded-lg px-3 py-1.5"
          >
            <UserPlus size={14} /> Add
          </button>
        </div>
      )}

      {status && <p className="mt-2 text-xs text-zinc-500">{status}</p>}
    </div>
  );
}
