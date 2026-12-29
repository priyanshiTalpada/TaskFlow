import { motion } from "framer-motion";

export default function GlassCard({ children, className = "", hover = true, delay = 0 }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay, ease: "easeOut" }}
      className={`glass-panel rounded-2xl p-5 ${hover ? "glass-panel-hover" : ""} ${className}`}
    >
      {children}
    </motion.div>
  );
}
