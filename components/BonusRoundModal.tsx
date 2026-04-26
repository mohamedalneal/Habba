"use client";
import { motion, AnimatePresence } from "framer-motion";

interface Props {
  milestone: number | null;
  onClose: () => void;
  onClaim: () => void;
}

export function BonusRoundModal({ milestone, onClose, onClaim }: Props) {
  return (
    <AnimatePresence>
      {milestone && (
        <motion.div
          className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className="bg-gray-900 border border-yellow-500 rounded-3xl p-8 max-w-sm w-full text-center space-y-4"
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.8, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="text-6xl">🎊</div>
            <h2 className="text-2xl font-bold text-yellow-400">BONUS ROUND!</h2>
            <p className="text-gray-300">
              You hit a <span className="font-bold text-white">{milestone}-day streak!</span>
              <br />You earned a free spin!
            </p>
            <button
              onClick={onClaim}
              className="w-full py-3 rounded-2xl bg-yellow-500 text-black font-bold text-lg hover:bg-yellow-400 transition-colors"
            >
              🎰 Claim Free Spin
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
