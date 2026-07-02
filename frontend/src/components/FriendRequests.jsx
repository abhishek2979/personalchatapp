import { Check, X, Clock } from "lucide-react";
import api from "../api/axios";

export default function FriendRequests({ incoming, outgoing, onChange }) {
  async function respond(id, action) {
    await api.post(`/friends/requests/${id}/${action}`);
    onChange?.();
  }

  if (incoming.length === 0 && outgoing.length === 0) return null;

  return (
    <div className="p-4 border-b border-zinc-100 dark:border-zinc-800 space-y-3">
      {incoming.map((req) => (
        <div key={req._id} className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-medium"
              style={{ backgroundColor: req.from.avatarColor }}
            >
              {req.from.username[0].toUpperCase()}
            </div>
            <div>
              <p className="text-sm font-medium text-ink dark:text-white">{req.from.username}</p>
              <p className="text-xs text-zinc-400">wants to be friends</p>
            </div>
          </div>
          <div className="flex gap-1">
            <button
              onClick={() => respond(req._id, "accept")}
              className="p-1.5 bg-green-100 text-green-600 rounded-lg"
            >
              <Check size={14} />
            </button>
            <button
              onClick={() => respond(req._id, "reject")}
              className="p-1.5 bg-red-100 text-red-500 rounded-lg"
            >
              <X size={14} />
            </button>
          </div>
        </div>
      ))}

      {outgoing.map((req) => (
        <div key={req._id} className="flex items-center gap-2 text-zinc-400">
          <Clock size={14} />
          <p className="text-xs">Waiting for {req.to.username} to accept</p>
        </div>
      ))}
    </div>
  );
}
