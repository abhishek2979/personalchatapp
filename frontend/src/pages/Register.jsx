import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { MessageCircle, UserPlus2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import Background3D from "../components/Background3D";
import TiltCard from "../components/TiltCard";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await register(form.username, form.email, form.password);
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="relative min-h-screen bg-[#0B0B14] flex items-center justify-center px-4 overflow-hidden">
      <Background3D dark={false} />
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#0B0B14]/40 to-[#0B0B14] -z-10" />

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="w-full max-w-sm"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1, type: "spring", stiffness: 200 }}
          className="flex items-center gap-2 justify-center mb-8"
        >
          <MessageCircle className="text-white" size={28} />
          <span className="text-2xl font-semibold text-white">Chatly</span>
        </motion.div>

        <TiltCard className="rounded-3xl">
          <form
            onSubmit={handleSubmit}
            className="bg-white/10 backdrop-blur-xl border border-white/15 rounded-3xl shadow-2xl p-6 space-y-4"
            style={{ transformStyle: "preserve-3d" }}
          >
            <h1 className="text-lg font-medium text-white" style={{ transform: "translateZ(30px)" }}>
              Create your account
            </h1>

            {error && (
              <motion.p
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                className="text-sm text-red-300 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2"
              >
                {error}
              </motion.p>
            )}

            <div style={{ transform: "translateZ(20px)" }}>
              <label className="text-sm text-white/50">Username</label>
              <input
                type="text"
                required
                minLength={3}
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                className="mt-1 w-full rounded-xl bg-white/5 border border-white/10 px-3 py-2 text-sm text-white placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-indigo-400/50"
                placeholder="yourname"
              />
            </div>

            <div style={{ transform: "translateZ(20px)" }}>
              <label className="text-sm text-white/50">Email</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="mt-1 w-full rounded-xl bg-white/5 border border-white/10 px-3 py-2 text-sm text-white placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-indigo-400/50"
                placeholder="you@example.com"
              />
            </div>

            <div style={{ transform: "translateZ(20px)" }}>
              <label className="text-sm text-white/50">Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="mt-1 w-full rounded-xl bg-white/5 border border-white/10 px-3 py-2 text-sm text-white placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-indigo-400/50"
                placeholder="At least 6 characters"
              />
            </div>

            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              type="submit"
              disabled={busy}
              style={{ transform: "translateZ(30px)" }}
              className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-indigo-500 to-purple-500 text-white rounded-xl py-2.5 text-sm font-medium disabled:opacity-50 shadow-lg shadow-indigo-500/30"
            >
              <UserPlus2 size={16} />
              {busy ? "Creating account..." : "Sign up"}
            </motion.button>

            <p className="text-sm text-white/40 text-center" style={{ transform: "translateZ(15px)" }}>
              Already have an account?{" "}
              <Link to="/login" className="text-white font-medium">
                Log in
              </Link>
            </p>
          </form>
        </TiltCard>
      </motion.div>
    </div>
  );
}
