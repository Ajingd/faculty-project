import { useState, useEffect } from 'react';
import { analyticsAPI } from '../services/api';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from 'recharts';
import { TrendingUp, Award, Users, FileText } from 'lucide-react';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16'];

export default function Analytics() {
  const [data, setData] = useState(null);
  const [deptData, setDeptData] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [trends, setTrends] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [dashRes, deptRes, leaderRes, trendsRes] = await Promise.all([
        analyticsAPI.getDashboard(),
        analyticsAPI.getDepartmentWise(),
        analyticsAPI.getLeaderboard(10),
        analyticsAPI.getYearlyTrends(),
      ]);
      setData(dashRes.data.data);
      setDeptData(deptRes.data.data);
      setLeaderboard(leaderRes.data.data);
      setTrends(trendsRes.data.data);
    } catch (error) {
      console.error('Failed to fetch analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="flex flex-col items-center gap-4 animate-fadeIn">
          <div className="relative">
            <div className="w-14 h-14 rounded-full border-4 border-slate-200"></div>
            <div className="absolute inset-0 w-14 h-14 rounded-full border-4 border-transparent border-t-primary-500 animate-spin"></div>
          </div>
          <p className="text-fluid-sm text-slate-500 font-medium">Loading analytics...</p>
        </div>
      </div>
    );
  }

  const summaryCards = [
    { label: 'Total Staff', value: data?.total_staff || 0, icon: Users, gradient: 'from-blue-500 to-blue-600', bgLight: 'bg-blue-50', iconColor: 'text-blue-600' },
    { label: 'Appraisals', value: data?.total_appraisals || 0, icon: FileText, gradient: 'from-emerald-500 to-emerald-600', bgLight: 'bg-emerald-50', iconColor: 'text-emerald-600' },
    { label: 'Avg Score', value: data?.average_score || 0, icon: TrendingUp, gradient: 'from-amber-500 to-amber-600', bgLight: 'bg-amber-50', iconColor: 'text-amber-600' },
    { label: 'Approved', value: data?.approved || 0, icon: Award, gradient: 'from-purple-500 to-purple-600', bgLight: 'bg-purple-50', iconColor: 'text-purple-600' },
  ];

  return (
    <div className="w-full space-y-fluid-lg">
      {/* Page Header */}
      <div className="page-header animate-fadeInUp">
        <h1 className="page-title">Analytics Dashboard</h1>
        <p className="page-subtitle">Insights and performance metrics</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-fluid-md">
        {summaryCards.map((card, i) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className={`card hover-lift animate-fadeInUp stagger-${i + 1}`}>
              <div className="flex items-center gap-fluid-md">
                <div className={`w-12 h-12 ${card.bgLight} rounded-fluid-lg flex items-center justify-center flex-shrink-0`}>
                  <Icon size={22} className={card.iconColor} />
                </div>
                <div>
                  <p className="text-fluid-xs text-slate-500 font-medium">{card.label}</p>
                  <p className="text-fluid-2xl font-bold text-slate-900">{card.value}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-fluid-lg">
        {/* Status Distribution Pie Chart */}
        <div className="card animate-fadeInUp stagger-3">
          <h3 className="text-fluid-lg font-semibold text-slate-900 mb-fluid-md">Status Distribution</h3>
          {data?.status_distribution?.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={data.status_distribution}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={3}
                  dataKey="count"
                  nameKey="status"
                  label={({ status, count }) => `${status}: ${count}`}
                  labelLine={false}
                >
                  {data.status_distribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          ) : <p className="text-slate-400 text-center py-fluid-xl text-fluid-sm">No data</p>}
        </div>

        {/* Department Performance */}
        <div className="card animate-fadeInUp stagger-4">
          <h3 className="text-fluid-lg font-semibold text-slate-900 mb-fluid-md">Department Performance</h3>
          {deptData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={deptData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="department" tick={{ fontSize: 10 }} angle={-20} textAnchor="end" height={60} />
                <YAxis />
                <Tooltip />
                <Bar dataKey="avg_score" fill="#3b82f6" name="Avg Score" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : <p className="text-slate-400 text-center py-fluid-xl text-fluid-sm">No data</p>}
        </div>

        {/* Yearly Trends */}
        <div className="card animate-fadeInUp stagger-5">
          <h3 className="text-fluid-lg font-semibold text-slate-900 mb-fluid-md">Yearly Trends</h3>
          {trends.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={trends}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="year_name" tick={{ fontSize: 12 }} />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="avg_score" stroke="#3b82f6" strokeWidth={2} name="Avg Score" dot={{ r: 4 }} activeDot={{ r: 6 }} />
                <Line type="monotone" dataKey="approved_count" stroke="#10b981" strokeWidth={2} name="Approved" dot={{ r: 4 }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          ) : <p className="text-slate-400 text-center py-fluid-xl text-fluid-sm">No data</p>}
        </div>
      </div>

      {/* Leaderboard */}
      <div className="card animate-fadeInUp stagger-6">
        <h3 className="text-fluid-lg font-semibold text-slate-900 mb-fluid-md flex items-center gap-2">
          <div className="w-8 h-8 bg-amber-100 rounded-full flex items-center justify-center">
            <Award size={16} className="text-amber-600" />
          </div>
          Faculty Leaderboard
        </h3>
        {leaderboard.length > 0 ? (
          <div className="table-container overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100">
                  <th className="text-left py-3 px-4 text-fluid-xs font-semibold text-slate-500 uppercase tracking-wider">Rank</th>
                  <th className="text-left py-3 px-4 text-fluid-xs font-semibold text-slate-500 uppercase tracking-wider">Faculty</th>
                  <th className="text-left py-3 px-4 text-fluid-xs font-semibold text-slate-500 uppercase tracking-wider hidden sm:table-cell">Department</th>
                  <th className="text-left py-3 px-4 text-fluid-xs font-semibold text-slate-500 uppercase tracking-wider">Score</th>
                  <th className="text-left py-3 px-4 text-fluid-xs font-semibold text-slate-500 uppercase tracking-wider hidden md:table-cell">Normalized</th>
                </tr>
              </thead>
              <tbody>
                {leaderboard.map((item, idx) => (
                  <tr key={item.id} className="border-t border-slate-100 hover:bg-slate-50 transition-colors">
                    <td className="py-3 px-4">
                      <span className={`inline-flex items-center justify-center w-9 h-9 rounded-full font-bold text-fluid-xs
                        ${idx === 0 ? 'bg-gradient-to-br from-amber-300 to-amber-500 text-white shadow-sm' : idx === 1 ? 'bg-gradient-to-br from-slate-300 to-slate-400 text-white shadow-sm' : idx === 2 ? 'bg-gradient-to-br from-orange-300 to-orange-500 text-white shadow-sm' : 'bg-slate-100 text-slate-600'}`}>
                        {idx + 1}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <p className="text-fluid-sm font-semibold text-slate-800">{item.full_name}</p>
                      <p className="text-fluid-xs text-slate-500">{item.employee_id}</p>
                    </td>
                    <td className="py-3 px-4 text-fluid-sm text-slate-600 hidden sm:table-cell">{item.department}</td>
                    <td className="py-3 px-4 text-fluid-lg font-bold text-slate-900">{item.total_score}</td>
                    <td className="py-3 px-4 text-fluid-sm font-medium text-primary-600 hidden md:table-cell">{item.normalized_score}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-fluid-xl">
            <p className="text-slate-400 text-fluid-sm">No approved appraisals yet</p>
          </div>
        )}
      </div>
    </div>
  );
}
