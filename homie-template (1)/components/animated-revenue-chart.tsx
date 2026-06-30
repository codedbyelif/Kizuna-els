"use client"

import { useEffect, useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts"
import { TrendingUp, MessageSquare, Hash, Mic, FileText } from "lucide-react"

const revenueCategories = [
  { name: "Text messages", icon: MessageSquare, color: "#22c55e" },
  { name: "Channels", icon: Hash, color: "#3b82f6" },
  { name: "Voice minutes", icon: Mic, color: "#8b5cf6" },
  { name: "Files shared", icon: FileText, color: "#f59e0b" },
]

function generateRandomData() {
  return revenueCategories.map((cat) => ({
    ...cat,
    value: Math.floor(Math.random() * 30000) + 10000,
  }))
}

// Fixed initial values so server and client render identically (no hydration mismatch).
const initialData = revenueCategories.map((cat, i) => ({
  ...cat,
  value: [24180, 18640, 21320, 15890][i],
}))

export function AnimatedRevenueChart() {
  const [data, setData] = useState(initialData)
  const [totalRevenue, setTotalRevenue] = useState(0)
  const [growth, setGrowth] = useState(12.5)
  const [activeIndex, setActiveIndex] = useState(0)

  useEffect(() => {
    const total = data.reduce((sum, item) => sum + item.value, 0)
    setTotalRevenue(total)
  }, [data])

  // Animate data changes
  useEffect(() => {
    const interval = setInterval(() => {
      setData(generateRandomData())
      setGrowth(Math.round((Math.random() * 20 + 5) * 10) / 10)
    }, 4000)
    return () => clearInterval(interval)
  }, [])

  // Cycle through active segments
  useEffect(() => {
    const interval = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % revenueCategories.length)
    }, 2000)
    return () => clearInterval(interval)
  }, [])

  return (
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8 }}
      viewport={{ once: true }}
      className="mx-auto w-full max-w-md rounded-3xl border border-border bg-card p-8 shadow-2xl shadow-black/30"
    >
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-foreground">Server Activity</h3>
          <p className="text-sm text-muted-foreground">This Week</p>
        </div>
        <div className="text-right">
          <motion.p
            key={totalRevenue}
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-2xl font-bold text-foreground"
          >
            {totalRevenue.toLocaleString("en-US")}
          </motion.p>
          <motion.div
            key={growth}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex items-center justify-end gap-1"
          >
            <TrendingUp className="w-3 h-3 text-emerald-600" />
            <p className="text-sm font-medium text-emerald-600">+{growth}%</p>
          </motion.div>
        </div>
      </div>

      <div className="h-56 relative">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={55}
              outerRadius={85}
              paddingAngle={3}
              dataKey="value"
              animationDuration={1000}
            >
              {data.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={entry.color}
                  opacity={index === activeIndex ? 1 : 0.6}
                  style={{
                    filter: index === activeIndex ? "drop-shadow(0 0 8px " + entry.color + ")" : "none",
                    transition: "all 0.5s ease",
                  }}
                />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>

        {/* Center content */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeIndex}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              transition={{ duration: 0.3 }}
              className="text-center"
            >
              {(() => {
                const Icon = data[activeIndex].icon
                return <Icon className="w-6 h-6 mx-auto mb-1" style={{ color: data[activeIndex].color }} />
              })()}
              <p className="text-xs text-muted-foreground">{data[activeIndex].name}</p>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      <div className="mt-6 space-y-3">
        {data.map((item, index) => {
          const Icon = item.icon
          const percentage = ((item.value / totalRevenue) * 100).toFixed(0)
          return (
            <motion.div
              key={item.name}
              initial={{ opacity: 0, x: -20 }}
              animate={{
                opacity: 1,
                x: 0,
                scale: index === activeIndex ? 1.02 : 1,
              }}
              transition={{ delay: index * 0.1, duration: 0.3 }}
              className={`flex items-center gap-3 p-2 rounded-xl transition-colors ${
                index === activeIndex ? "bg-white/5" : ""
              }`}
            >
              <div
                className="w-8 h-8 rounded-lg flex items-center justify-center"
                style={{ backgroundColor: item.color + "20" }}
              >
                <Icon className="w-4 h-4" style={{ color: item.color }} />
              </div>
              <span className="text-sm text-foreground/70 flex-1">{item.name}</span>
              <div className="text-right">
                <motion.span
                  key={item.value}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-sm font-semibold text-foreground block"
                >
                  {item.value.toLocaleString("en-US")}
                </motion.span>
                <span className="text-xs text-muted-foreground">{percentage}%</span>
              </div>
            </motion.div>
          )
        })}
      </div>
    </motion.div>
  )
}
