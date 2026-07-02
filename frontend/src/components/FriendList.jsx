import { motion, AnimatePresence } from "framer-motion";

export default function FriendList({ friends, activeFriendId, onSelect }) {
  if (friends.length === 0) {
    return (
      <p className="p-4 text-sm text-zinc-400">
        No friends yet. Add someone using their friend ID above.
      </p>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto scrollbar-thin">
      <AnimatePresence>
        {friends.map((f, i) => (
          <motion.button
            key={f._id}
            layout
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ delay: i * 0.04, type: "spring", stiffness: 250, damping: 25 }}
            whileHover={{ x: 4 }}
            onClick={() => onSelect(f)}
            className={`w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-zinc-50 dark:hover:bg-zinc-800 transition ${
              activeFriendId === f.friendId ? "bg-zinc-100 dark:bg-zinc-800" : ""
            }`}
          >
            <div className="relative">
              <div
                className="w-9 h-9 rounded-full flex items-center justify-center text-white text-sm font-medium shadow-md"
                style={{ backgroundColor: f.avatarColor }}
              >
                {f.username[0].toUpperCase()}
              </div>
              {f.online && (
                <motion.span
                  animate={{ scale: [1, 1.3, 1] }}
                  transition={{ duration: 1.6, repeat: Infinity }}
                  className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-400 border-2 border-white dark:border-zinc-900 rounded-full"
                />
              )}
            </div>
            <div>
              <p className="text-sm font-medium text-ink dark:text-white">{f.username}</p>
              <p className="text-xs text-zinc-400">{f.online ? "Online" : "Offline"}</p>
            </div>
          </motion.button>
        ))}
      </AnimatePresence>
    </div>
  );
}
