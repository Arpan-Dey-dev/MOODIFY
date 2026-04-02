import React from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, TrendingUp, Users, Award, AlertCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, 
  BarElement, Title, Tooltip, Legend, ArcElement, RadialLinearScale, Filler
} from 'chart.js';
import { Line, Doughnut } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale, LinearScale, PointElement, LineElement, BarElement, 
  ArcElement, RadialLinearScale, Title, Tooltip, Legend, Filler
);

// Chart configurations
const lineChartData = {
  labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  datasets: [
    {
      label: 'Positive Sentiment',
      data: [65, 59, 80, 81, 56, 95, 85],
      borderColor: '#16a34a',
      backgroundColor: 'rgba(22, 163, 74, 0.2)',
      tension: 0.4,
      fill: true,
    },
    {
      label: 'Negative Sentiment',
      data: [28, 48, 40, 19, 36, 10, 15],
      borderColor: '#dc2626',
      backgroundColor: 'rgba(220, 38, 38, 0.2)',
      tension: 0.4,
      fill: true,
    }
  ],
};

const doughnutData = {
  labels: ['Joy 😊', 'Sadness 😢', 'Anger 😡', 'Neutral 😐'],
  datasets: [
    {
      data: [45, 15, 10, 30],
      backgroundColor: ['#16a34a', '#3b82f6', '#dc2626', '#64748b'],
      borderWidth: 0,
      hoverOffset: 4
    },
  ],
};

const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { labels: { color: '#e2e8f0' } } },
  scales: {
    x: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#94a3b8' } },
    y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#94a3b8' } }
  }
};

const pieOptions = {
  responsive: true, maintainAspectRatio: false,
  plugins: { legend: { position: 'right', labels: { color: '#e2e8f0' } } }
};

export default function MoodAnalytics() {
  const navigate = useNavigate();

  return (
    <div className="flex flex-col h-screen overflow-y-auto w-full p-4 md:p-8 relative z-10 scrollbar-hide">
      <div className="flex items-center gap-4 mb-8 sticky top-0 bg-dark-200/80 backdrop-blur-md pt-2 pb-4 z-20">
        <button onClick={() => navigate('/chat')} className="p-2 rounded-full glass-card hover:bg-white/10 transition-colors">
          <ArrowLeft className="w-5 h-5 text-neutral" />
        </button>
        <div>
          <h1 className="text-2xl md:text-3xl font-bold flex items-center gap-2">
            AI Mood Analytics <TrendingUp className="text-primary w-6 h-6 animate-pulse" />
          </h1>
          <p className="text-neutral text-sm mt-1">Real-time emotional insights across all active chats</p>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 mb-8">
        {[
          { title: "Overall Positivity", value: "78%", icon: TrendingUp, color: "text-positive", bg: "bg-positive/20" },
          { title: "Most Active User", value: "@alex_j", icon: Users, color: "text-accent", bg: "bg-accent/20" },
          { title: "Most Positive User", value: "@sarah.w", icon: Award, color: "text-primary", bg: "bg-primary/20" },
          { title: "Toxicity Alerts", value: "3", icon: AlertCircle, color: "text-negative", bg: "bg-negative/20" },
        ].map((stat, i) => (
          <motion.div 
            key={i}
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: i * 0.1 }}
            className="glass-card p-6 flex flex-col justify-center gap-2 relative overflow-hidden group"
          >
            <div className={`absolute -right-4 -top-4 w-24 h-24 rounded-full ${stat.bg} blur-2xl group-hover:blur-xl transition-all`}></div>
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${stat.bg} relative z-10`}>
              <stat.icon className={`w-6 h-6 ${stat.color}`} />
            </div>
            <div className="mt-2 relative z-10">
              <p className="text-sm text-neutral">{stat.title}</p>
              <h3 className="text-2xl font-bold tracking-tight">{stat.value}</h3>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Charts Area */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8 min-h-[400px]">
        {/* Timeline */}
        <motion.div 
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="glass-card p-6 lg:col-span-2 flex flex-col h-[400px]"
        >
          <h3 className="text-lg font-semibold mb-2 text-slate-100 flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-accent animate-pulse"></div> Mood Timeline
          </h3>
          <p className="text-xs text-neutral mb-4">Tracking sentiment trajectory over the last 7 days</p>
          <div className="flex-1 relative w-full overflow-hidden">
            <Line data={lineChartData} options={chartOptions} />
          </div>
        </motion.div>

        {/* Emotion Distribution */}
        <motion.div 
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="glass-card p-6 flex flex-col h-[400px]"
        >
          <h3 className="text-lg font-semibold mb-2 text-slate-100 flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-primary animate-pulse"></div> Emotion Distribution
          </h3>
          <p className="text-xs text-neutral mb-4">Breakdown of primary detected emotions</p>
          <div className="flex-1 relative w-full flex items-center justify-center pb-4">
            <div className="h-[250px] w-full">
              <Doughnut data={doughnutData} options={pieOptions} />
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
